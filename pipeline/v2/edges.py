"""Phase 2.4 and 2.8: measure how far each mapped edge is from the edge seen in the September 2025 aerial photo.
Run from the repo root, after fetch.py and osm.py:  python3 pipeline/v2/edges.py [--fix]
Writes course/edges.json (committed; the audit reads it). With --fix, the shapes marked 'trace' in
course/edge_review.json (each checked by eye) are traced from the photo into course/overrides.geojson, replacing the
OpenStreetMap shape, with the measured error as the reason. Entries made by hand are never touched. Run it without
--fix afterwards to record the corrected edges.

How an edge is found: each surface has a photo index (sand: bright and not green; water: dark in near-infrared;
green: greener than the brown, scalped fairways of September). Around each shape the threshold is set halfway between
the inside and a ring 2 to 6 m outside, and the photo region is the part over that threshold that touches the shape.
The offset at each point of the mapped edge is its distance to the photo edge, positive where the map is too big."""
import json, pathlib, sys, hashlib
import cv2, numpy as np, rasterio
from rasterio.merge import merge
from rasterio.features import rasterize
from shapely.geometry import shape, mapping, Polygon
from shapely.ops import unary_union

root = pathlib.Path(__file__).resolve().parents[2]; cache = root / 'pipeline/cache'
sys.path.insert(0, str(root / 'pipeline/v2')); from fetch import BOX
import bake
RES = .3

def photo():
    srcs = [rasterio.open(t) for t in sorted(cache.glob('naip_*.tif'))]
    a, tr = merge(srcs, bounds=BOX, res=RES, indexes=[1, 2, 3, 4], method='max'); a = a.astype(np.float32)
    r, g, b, n = a; ndvi = (n - r) / np.maximum(n + r, 1); br = (r + g + b) / 3
    idx = {'bunker': br - 300 * ndvi, 'water': -n, 'green': ndvi}
    return {k: cv2.GaussianBlur(v, (0, 0), 1.0) for k, v in idx.items()}, tr

def measure(I, tr, poly):
    """Returns (signed offsets in m along the mapped edge, photo polygon in UTM, contrast) or None."""
    pad = 8; x0, y0, x1, y1 = poly.bounds; inv = ~tr
    c0, r0 = inv * (x0 - pad, y1 + pad); c1, r1 = inv * (x1 + pad, y0 - pad); c0, r0, c1, r1 = int(c0), int(r0), int(c1) + 1, int(r1) + 1
    if c0 < 0 or r0 < 0 or c1 > I.shape[1] or r1 > I.shape[0]: return None
    W = I[r0:r1, c0:c1]; wt = tr * rasterio.Affine.translation(c0, r0)
    m = rasterize([(poly, 1)], out_shape=W.shape, transform=wt).astype(np.uint8)
    if m.sum() < 30: return None
    din = cv2.distanceTransform(m, cv2.DIST_L2, 5) * RES; dout = cv2.distanceTransform(1 - m, cv2.DIST_L2, 5) * RES
    ins = W[din > min(1.2, din.max() * .5)]; ring = W[(dout > 2) & (dout < 6)]
    if len(ins) < 20 or len(ring) < 20: return None
    mi, mo = np.median(ins), np.median(ring); spread = np.percentile(np.r_[ins, ring], 90) - np.percentile(np.r_[ins, ring], 10)
    contrast = (mi - mo) / max(spread, 1e-6)
    if contrast < .45: return dict(contrast=float(contrast))
    pm = (W > (mi + mo) / 2).astype(np.uint8)
    pm = cv2.morphologyEx(pm, cv2.MORPH_OPEN, np.ones((3, 3))); n, lab = cv2.connectedComponents(pm)
    keep = np.isin(lab, np.unique(lab[(m > 0) & (pm > 0) & (din > .6)])) & (lab > 0)
    keep &= dout < 3.5                                 # do not run off along a path or into a neighbour
    # fill holes, then the edge
    ff = keep.astype(np.uint8); cnts, _ = cv2.findContours(ff, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); ff = np.zeros_like(ff); cv2.drawContours(ff, cnts, -1, 1, -1)
    if ff.sum() < 20: return None
    pin = cv2.distanceTransform(ff, cv2.DIST_L2, 5) * RES; pout = cv2.distanceTransform(1 - ff, cv2.DIST_L2, 5) * RES
    sd = np.where(ff > 0, -pin, pout)                  # >0 outside the photo region
    L = poly.exterior.length; pts = [poly.exterior.interpolate(t) for t in np.arange(0, L, .5)]
    off = []
    for p in pts:
        c, r = inv * (p.x, p.y); c, r = c - c0, r - r0
        if 0 <= int(r) < sd.shape[0] and 0 <= int(c) < sd.shape[1]: off.append(float(sd[int(r), int(c)]))
    big = max(cnts, key=cv2.contourArea); P = [wt * (float(q[0][0]) + .5, float(q[0][1]) + .5) for q in big]
    ph = Polygon(P).buffer(0).simplify(.25) if len(P) > 3 else None
    if ph is not None and ph.geom_type == 'MultiPolygon': ph = max(ph.geoms, key=lambda q: q.area)
    return dict(off=np.array(off), photo=ph, contrast=float(contrast))

def main():
    rev = json.load(open(root / 'course/edge_review.json')); fix = [k for k, v in rev.items() if isinstance(v, dict) and v['do'] == 'trace']
    I, tr = photo(); F = json.load(open(cache / 'osm_course.geojson'))['features']
    holes = json.load(open(root / 'public/course/course.json'))['holes']
    def on_course(g):   # near one of the 18 holes as the game plays them
        x, z = bake.to_game(*g.centroid.coords[0]); P = np.array([q for h in holes for q in h['p']])
        return min(bake.seg_dist(np.array([[x, z]]), np.array(h['p']))[0] for h in holes) < 70
    ovp = root / 'course/overrides.geojson'; ov = json.load(open(ovp)); hand = [o for o in ov['features'] if o['properties'].get('by') != 'pipeline/v2/edges.py']
    replaced = {o['properties'].get('replaces') for o in hand}; auto = {o['properties']['replaces']: o for o in ov['features'] if o['properties'].get('by') == 'pipeline/v2/edges.py'}
    out, fixes = [], []
    for f in F:
        p = f['properties']; k = bake.kind(p); k = 'water' if k == 'water' else k
        if k not in ('bunker', 'water', 'green') or not p.get('inside', True) and k != 'water' or p['osm_id'] in replaced: continue
        g = shape(f['geometry']); traced = p['osm_id'] in auto and '--fix' not in sys.argv
        if traced: g = shape(auto[p['osm_id']]['geometry'])
        if g.geom_type != 'Polygon' or not on_course(g): continue
        if k == 'water' and g.area > 20000: continue  # outside the club's ponds
        r = measure(I[k], tr, g)
        if r is None: continue
        if 'off' not in r: out.append(dict(id=p['osm_id'], kind=k, contrast=round(r['contrast'], 2), checked=False)); continue
        o = r['off']; e = dict(id=p['osm_id'], kind=k, contrast=round(r['contrast'], 2), checked=True, n=len(o), median=round(float(np.median(o)), 2), mean_abs=round(float(np.abs(o).mean()), 2), p90=round(float(np.percentile(np.abs(o), 90)), 2),
                                area_map=round(g.area, 1), area_photo=round(r['photo'].area, 1) if r['photo'] else None)
        if traced: e['shape'] = 'traced from the photo'
        if p['osm_id'] in rev and isinstance(rev[p['osm_id']], dict): e['review'] = rev[p['osm_id']]['do'] + ': ' + rev[p['osm_id']]['why']
        out.append(e)
        if p['osm_id'] in fix and r['photo'] is not None and r['photo'].area > .5 * g.area and r['photo'].geom_type == 'Polygon':
            fixes.append(dict(type='Feature', geometry=mapping(r['photo']), properties=dict(kind=k, golf=p.get('golf') or 'water_hazard', crs='EPSG:26917', replaces=p['osm_id'], inside=True,
                by='pipeline/v2/edges.py', reason=f"traced from the 25 Sep 2025 aerial photo and checked by eye: the OpenStreetMap edge was {e['mean_abs']} m out on average, {e['p90']} m at the 90th percentile")))
    if '--fix' in sys.argv:
        ov['features'] = hand + fixes; json.dump(ov, open(ovp, 'w'), indent=1); print(len(fixes), 'shapes traced into overrides')
    json.dump(dict(note='Distance from each mapped edge to the edge in the 25 Sep 2025 aerial photo, metres, positive where the map is too big. Written by pipeline/v2/edges.py; read by tools/audit.py.',
                   features=out), open(root / 'course/edges.json', 'w'), indent=0)
    for k in ('bunker', 'water', 'green'):
        c = [e for e in out if e['kind'] == k and e['checked']]; u = [e for e in out if e['kind'] == k and not e['checked']]
        if c: print(f"{k}: {len(c)} checked, {len(u)} too faint. median of medians {np.median([e['median'] for e in c]):+.2f} m; mean distance over 1 m: {sum(e['mean_abs'] > 1 for e in c)}")

if __name__ == '__main__': main()
