"""Phase 2: build the game's course files from source data instead of screenshots.
Run from the repo root, after fetch.py, osm.py, lidar.py and trees.py:  python3 pipeline/v2/bake.py
Writes public/course/{height.png, surf.png, surf2.png, shade.webp, shade_am.webp, shade_pm.webp, course.json} and pipeline/cache/bake_report.json.

Inputs
- Ground: USGS 1 m DEM from the 2018-19 lidar survey (pipeline/cache/dem_1m.tif).
- Surfaces, holes, bridges, clubhouse: OpenStreetMap (pipeline/cache/osm_course.geojson), © OpenStreetMap contributors, ODbL.
- Corrections: course/overrides.geojson (game frame metres or UTM 17N, see that file), applied on top of OpenStreetMap.
- Card yardages and names: course/facts.json. Pin areas per day: course/pins.json.
- Trees: pipeline/cache/trees_2025.json (lidar treetops still standing in the 25 Sep 2025 photo, from trees.py).
- Scoreboards and the clubhouse oak: OpenStreetMap nodes (pipeline/cache/osm.xml).

Frame: metres on the ground, x east, z south, true north, origin 33.4996, -82.0224. That is UTM 17N turned by the
grid convergence at the origin and divided by the UTM scale factor there. v1 used the same frame to within about 2 m.

Greens and their surrounds come from the lidar ground points themselves: a local plane fitted at every 0.5 m with a
Gaussian weight of 1.5 m, so slopes are as surveyed, not limited. course.json `greens` gives the game what it needs to
apply the "Softer greens" switch (today's limit: the steepest 15% of each green at 3.2%) at load time. Bunkers are
fitted the same way with a 0.75 m weight, so their depth and lips are as surveyed (bake_report.json `bunkers`).

Estimated, not measured (PLAN.md section 2, part C): green contours where the greens were rebuilt after the survey
(1, 8, 15 and 16 before 2025), tree kinds (pine or hardwood, and the species within each), azalea beds, the height of the tee pads built since the
2018-19 survey (11, 13, 15; see the overrides), the collar width, and each pin's spot within its area."""
import json, math, pathlib, sys
import cv2, numpy as np, rasterio, shapely
from scipy import ndimage as nd
from scipy.ndimage import map_coordinates
from pyproj import Proj
from shapely.geometry import shape, LineString, Point, Polygon
from shapely.affinity import affine_transform
from shapely.ops import unary_union

root = pathlib.Path(__file__).resolve().parents[2]; cache = root / 'pipeline/cache'; out = root / 'public/course'
sys.path.insert(0, str(root / 'pipeline/v2')); from fetch import OX, OY, ORIGIN
rs = np.random.RandomState(12)
H0, R, N = 704., .5, 2816                      # half width, grid step, grid size (the game resamples to 1024 and 2048)
YD = .9144

# ---------- frame
_f = Proj('EPSG:26917').get_factors(ORIGIN[1], ORIGIN[0]); TH = math.radians(-_f.meridian_convergence); K = _f.meridional_scale
cT, sT = math.cos(TH), math.sin(TH)
def to_game(E, Nn):
    """UTM 17N -> game x, z."""
    bx, bz = (np.asarray(E) - OX) / K, -(np.asarray(Nn) - OY) / K
    return cT * bx - sT * bz, sT * bx + cT * bz
def to_utm(x, z):
    bx, bz = cT * x + sT * z, -sT * x + cT * z
    return OX + bx * K, OY - bz * K
# shapely affine for UTM -> game: x' = a x + b y + xoff, z' = d x + e y + yoff
_a, _b = cT / K, sT / K; _d, _e = sT / K, -cT / K
AFF = [_a, _b, _d, _e, -(_a * OX + _b * OY), -(_d * OX + _e * OY)]
def gshape(geom): return affine_transform(shape(geom), AFF)

g = (np.arange(N) + .5) * R - H0; X, Z = np.meshgrid(g, g)

# ---------- ground from the 1 m DEM
def ground():
    with rasterio.open(cache / 'dem_1m.tif') as s:
        a = s.read(1).astype(np.float64); inv = ~s.transform; nod = s.nodata
    E, Nn = to_utm(X, Z); col, row = inv * (E, Nn)
    if nod is not None: a[a == nod] = np.nan
    assert not np.isnan(a).any(), 'holes in the DEM window'
    return map_coordinates(a, [row - .5, col - .5], order=1, mode='nearest')


# ---------- greens from the lidar ground points (2.3)
GSIG = 1.5   # metres: Gaussian weight of the local plane fit
def green_fit(near, sig=None):
    sig = sig or GSIG
    """Local weighted plane fit of the lidar ground points at every grid cell where near is set. Returns heights (nan elsewhere)."""
    P = np.load(cache / 'ground_pts.npz'); gx, gz = to_game(P['x'], P['y']); z = P['z']
    ci, cj = np.floor((gx + H0) / R).astype(int), np.floor((gz + H0) / R).astype(int)
    ok = (ci >= 0) & (ci < N) & (cj >= 0) & (cj < N); ok[ok] = near[cj[ok], ci[ok]]
    k = cj[ok] * N + ci[ok]; z0 = float(np.median(z[ok]))
    n = np.bincount(k, minlength=N * N).reshape(N, N).astype(np.float32)
    sz = np.bincount(k, z[ok] - z0, minlength=N * N).reshape(N, N).astype(np.float32)
    r = int(3 * sig / R); u = np.arange(-r, r + 1) * R; g0 = np.exp(-u ** 2 / (2 * sig ** 2)).astype(np.float32); g1 = (u * g0).astype(np.float32); g2 = (u * u * g0).astype(np.float32)
    C = lambda a, kx, kz: cv2.sepFilter2D(a, -1, kx[::-1].copy(), kz[::-1].copy(), borderType=cv2.BORDER_CONSTANT)
    s0, sx, sy, sxx, syy, sxy = C(n, g0, g0), C(n, g1, g0), C(n, g0, g1), C(n, g2, g0), C(n, g0, g2), C(n, g1, g1)
    t0, tx, ty = C(sz, g0, g0), C(sz, g1, g0), C(sz, g0, g1)
    A = np.stack([np.stack([s0, sx, sy], -1), np.stack([sx, sxx, sxy], -1), np.stack([sy, sxy, syy], -1)], -2)[near] + np.eye(3, dtype=np.float32) * 1e-3
    out = np.full((N, N), np.nan); out[near] = np.linalg.solve(A, np.stack([t0, tx, ty], -1)[near][..., None])[:, 0, 0] + z0
    out[near & (s0 < 2)] = np.nan            # under about 2 weighted points: leave the 1 m DEM there
    return out, (gx[ok], gz[ok], z[ok])

# ---------- shapes
def features():
    F = json.load(open(cache / 'osm_course.geojson'))['features']
    ov = root / 'course/overrides.geojson'; O = json.load(open(ov))['features'] if ov.exists() else []
    gone = {o['properties'].get('replaces') for o in O} | {r for o in O for r in o['properties'].get('removes', [])}
    F = [f for f in F if f['properties']['osm_id'] not in gone]
    for f in F: f['g'] = gshape(f['geometry'])
    for o in O:  # overrides are in game metres unless they say crs EPSG:26917
        o['g'] = gshape(o['geometry']) if o['properties'].get('crs') == 'EPSG:26917' else shape(o['geometry'])
        if o['geometry']['type'] != 'Null': F.append(o)
    return F, O

def kind(p):
    gk = p.get('golf')
    if gk in ('green', 'fairway', 'bunker', 'tee', 'hole', 'clubhouse'): return gk
    if gk in ('water_hazard', 'lateral_water_hazard') or p.get('natural') == 'water': return 'water'
    if p.get('waterway') in ('stream', 'river', 'ditch', 'drain', 'canal'): return 'stream'
    if p.get('man_made') == 'bridge': return 'bridge'
    if p.get('natural') == 'wood': return 'wood'
    if p.get('natural') == 'tree': return 'tree'
    return None

def raster(geoms, width=0):
    """Fill polygons (and lines buffered by width) on the grid, sub-pixel accurate."""
    m = np.zeros((N, N), np.uint8); S = 16
    def pix(c): return np.array([[(x + H0) / R * S - S / 2, (z + H0) / R * S - S / 2] for x, z in c[:, :2]], np.int64) if len(c) else None
    for gm in geoms:
        gm = gm.buffer(width) if width else gm
        for p in getattr(gm, 'geoms', [gm]):
            if p.geom_type != 'Polygon' or p.is_empty: continue
            cv2.fillPoly(m, [pix(np.asarray(p.exterior.coords))], 1, cv2.LINE_8, 4)
            for h in p.interiors: cv2.fillPoly(m, [pix(np.asarray(h.coords))], 0, cv2.LINE_8, 4)
    return m.astype(bool)

def sdf(m):
    """Signed distance to the edge in metres, positive inside, clipped to the 8 m range the game stores."""
    i = cv2.distanceTransform(m.astype(np.uint8), cv2.DIST_L2, 5); o = cv2.distanceTransform((~m).astype(np.uint8), cv2.DIST_L2, 5)
    return np.clip(np.where(m, i - .5, -(o - .5)) * R, -8, 8).astype(np.float32)

def seg_dist(P, A):
    """Distance from points P (n,2) to polyline A."""
    d = np.full(len(P), 1e9)
    for a, b in zip(A[:-1], A[1:]):
        ab = b - a; t = np.clip(((P - a) @ ab) / max(ab @ ab, 1e-9), 0, 1); d = np.minimum(d, np.hypot(*(P - (a + t[:, None] * ab)).T))
    return d

# ---------- what the game sees on each green, and the Softer greens numbers
GN, GC = 1024, 2 * H0 / 1024
def h_at(A, x, z):
    """world.js hAt: the triangle split of the 1024 grid."""
    u = np.clip((x + H0) / GC - .5, 0, GN - 1.001); w = np.clip((z + H0) / GC - .5, 0, GN - 1.001); i, j = u.astype(int), w.astype(int); f, g = u - i, w - j
    a, b, c, d = A[j, i], A[j, i + 1], A[j + 1, i], A[j + 1, i + 1]
    return np.where(f + g < 1, a + (b - a) * f + (c - a) * g, d + (c - d) * (1 - f) + (b - d) * (1 - g))
def greens_for_game(A, gp, GP, Hf, rep):
    """Per hole: [x, z, r, mean, k]. The game scales each green's height about mean by k (at most 1) when Softer greens is on."""
    px, pz, pzv = GP; gy, gx = np.gradient(A, GC); sl = np.hypot(gx, gy); out = []; g = (np.arange(GN) + .5) * GC - H0; GX_, GZ_ = np.meshgrid(g, g)
    for n, poly in enumerate(gp, 1):
        inside = shapely.contains_xy(poly, GX_, GZ_); on = shapely.contains_xy(poly, px, pz)
        s = sl[inside]; mean = float(A[inside].mean()); k = min(1., .032 / float(np.percentile(s, 85)))
        c = poly.centroid; r = max(math.dist((c.x, c.y), q) for q in poly.exterior.coords); e = pzv[on] - h_at(A, px[on], pz[on]); a = poly.area
        rep.setdefault('greens', []).append(dict(n=n, area_m2=round(a), lidar_pts_per_m2=round(on.sum() / a, 1), game_vs_lidar_rms_cm=round(float(np.sqrt((e ** 2).mean())) * 100, 1),
            game_vs_lidar_p95_cm=round(float(np.percentile(np.abs(e), 95)) * 100, 1), slope_median_pct=round(float(np.median(s)) * 100, 1), slope_p85_pct=round(float(np.percentile(s, 85)) * 100, 1),
            over_7pct_share=round(float((s > .071).mean()), 2), softer_k=round(k, 2)))
        out.append([round(c.x, 1), round(c.y, 1), round(r, 1), round(mean, 3), round(k, 3)])
    return out

def bunker_report(A, bk, Hb, rep):
    """Floor depth below the rim (0 to 1.5 m outside) and lip height above the ground 3 to 6 m out, as surveyed and as the game draws it."""
    rows = []
    for b in bk:
        if b.area < 20: continue
        ring = lambda a, c: b.buffer(c).difference(b.buffer(a))
        def pts(gm, step=.5):
            x0, z0, x1, z1 = gm.bounds; xs, zs = np.meshgrid(np.arange(x0, x1, step), np.arange(z0, z1, step)); k = shapely.contains_xy(gm, xs, zs); return xs[k], zs[k]
        core = b.buffer(-.8); core = core if not core.is_empty else b
        P = {k: pts(g) for k, g in (('rim', ring(0, 1.5)), ('floor', core), ('out', ring(3, 6)))}
        sv = lambda k: Hb[np.clip(((P[k][1] + H0) / R).astype(int), 0, N - 1), np.clip(((P[k][0] + H0) / R).astype(int), 0, N - 1)]
        gv = lambda k: h_at(A, *P[k])
        if any(len(P[k][0]) == 0 for k in P): continue
        s_ = {k: sv(k) for k in P}; g_ = {k: gv(k) for k in P}
        rows.append(dict(x=round(b.centroid.x, 1), z=round(b.centroid.y, 1), area_m2=round(b.area), depth_survey_m=round(float(np.nanmedian(s_['rim']) - np.nanpercentile(s_['floor'], 20)), 2),
                         depth_game_m=round(float(np.median(g_['rim']) - np.percentile(g_['floor'], 20)), 2), lip_survey_m=round(float(np.nanmedian(s_['rim']) - np.nanmedian(s_['out'])), 2),
                         lip_game_m=round(float(np.median(g_['rim']) - np.median(g_['out'])), 2)))
    rep['bunkers'] = rows

def place_pins(spec, gpoly, frm, S, slope):
    """Each pin in its area of the green: at least 3.5 m in from the edge, at most 3% slope, 8 m from the others. Where no
    such spot exists the limits ease to 3.2 m and 3.4%, a margin inside the audit's 3 m and 3.5%, which reads the 16-bit
    images the game ships rather than this 0.5 m grid."""
    x0, z0, x1, z1 = gpoly.bounds; i0, i1 = int((z0 + H0) / R), int((z1 + H0) / R) + 1; j0, j1 = int((x0 + H0) / R), int((x1 + H0) / R) + 1
    xs, zs = X[i0:i1, j0:j1], Z[i0:i1, j0:j1]; inside = shapely.contains_xy(gpoly, xs, zs)
    ok = inside & (S['green'][i0:i1, j0:j1] > 3.5) & (slope[i0:i1, j0:j1] <= .03)
    c = np.array(gpoly.centroid.coords[0]); u = c - np.asarray(frm, float); u /= np.linalg.norm(u); v = np.array([u[1], -u[0]])   # v points left
    al, ac = (xs - c[0]) * u[0] + (zs - c[1]) * u[1], (xs - c[0]) * v[0] + (zs - c[1]) * v[1]
    A, Cc = al[inside], ac[inside]; amin, amax, cmin, cmax = A.min(), A.max(), Cc.min(), Cc.max()
    out, src = [None] * len(spec), [None] * len(spec)
    for ix in sorted(range(len(spec)), key=lambda i: spec[i][1] == 'estimated'):   # pins with a source first
        area, why = spec[ix]
        fb, lr = area.split('-'); fa = {'front': .27, 'middle': .5, 'back': .73}[fb]; fc = {'left': .73, 'centre': .5, 'right': .27}[lr]
        ta, tc = amin + (amax - amin) * fa, cmin + (cmax - cmin) * fc
        d = np.hypot(al - ta, ac - tc); sep = np.ones_like(ok)
        for q in out:
            if q: sep &= np.hypot(xs - q[0], zs - q[1]) >= 8
        eased = inside & (S['green'][i0:i1, j0:j1] > 3.2) & (slope[i0:i1, j0:j1] <= .034); note = ''
        tiers = [(ok & sep, '', 8), (eased & sep, ' (eased to 3.2 m from the edge and 3.4%)', 8), (eased & sep, ' (eased, and the nearest such spot)', 1e9), (eased, ' (eased, under 8 m from another pin)', 1e9), (inside, ' (no spot under 3.4%)', 1e9)]
        cand, note = next((c_, n_) for c_, n_, lim in tiers if c_.any() and np.where(c_, d, 1e9).min() <= lim)
        k = np.unravel_index(np.where(cand, d, 1e9).argmin(), d.shape); out[ix] = [round(float(xs[k]), 2), round(float(zs[k]), 2)]
        src[ix] = (f"{area}: {'estimated' if why == 'estimated' else 'area from ' + why + ', spot estimated'}; {d[k]:.1f} m from the area's centre, slope {slope[i0:i1, j0:j1][k] * 100:.1f}%{note}")
    return out, src

def osm_nodes():
    """Scoreboards (board_type=sport) and the clubhouse oak ("The Tree") straight from the OpenStreetMap extract."""
    import xml.etree.ElementTree as ET
    from pyproj import Transformer
    t = Transformer.from_crs('EPSG:4326', 'EPSG:26917', always_xy=True); boards, oak = [], None
    for n in ET.parse(cache / 'osm.xml').getroot().iter('node'):
        tg = {x.get('k'): x.get('v') for x in n.iter('tag')}
        if tg.get('board_type') != 'sport' and tg.get('name') != 'The Tree': continue
        x, z = to_game(*t.transform(float(n.get('lon')), float(n.get('lat')))); x, z = round(float(x), 1), round(float(z), 1)
        if tg.get('name') == 'The Tree': oak = [x, z]
        else: boards.append([x, z, float(tg.get('direction', '0').split(';')[0]), 1 if tg.get('name') == 'Main Leader Board' else 0])
    return boards, oak

def species():
    """(pine, crown base, crown radius) per tree kind, read from src/species.js so the baked shadows match the drawn trees."""
    import re
    src = (root / 'src/species.js').read_text(); out = []
    for m in re.finditer(r"pine: (\d), base: ([.\d]+), r: ([.\d]+)", src): out.append((int(m[1]), float(m[2]), float(m[3])))
    assert len(out) == 11, out
    return out

def magnolia_lane():
    """Magnolia Lane, the entrance drive, from the OpenStreetMap extract, as a line in game metres (or None)."""
    import xml.etree.ElementTree as ET
    from pyproj import Transformer
    t = Transformer.from_crs('EPSG:4326', 'EPSG:26917', always_xy=True); r = ET.parse(cache / 'osm.xml').getroot()
    nodes = {n.get('id'): (float(n.get('lon')), float(n.get('lat'))) for n in r.iter('node')}
    for w in r.iter('way'):
        if any(x.get('k') == 'name' and x.get('v') == 'Magnolia Lane' for x in w.iter('tag')):
            E, N = t.transform(*zip(*[nodes[x.get('ref')] for x in w.iter('nd') if x.get('ref') in nodes])); X, Z = to_game(np.array(E), np.array(N))
            return LineString(list(zip(X, Z)))

def main():
    facts = json.load(open(root / 'course/facts.json')); F, O = features(); rep = {'holes': [], 'notes': []}
    # holes: OpenStreetMap hole lines, tee first, pin last. Main course holes have names; the par 3 course's do not.
    HL, P3 = {}, []
    for f in F:
        p = f['properties']
        if kind(p) == 'hole' and p.get('inside', True):
            (HL.__setitem__(int(p['ref']), f) if p.get('name') else P3.append(np.asarray(f['g'].coords)))
    assert sorted(HL) == list(range(1, 19)), sorted(HL)
    lines = {n: np.asarray(HL[n]['g'].coords) for n in HL}

    # which features belong to the main course: nearer a main hole line than a par 3 course hole, and within 120 m
    def owner(gm):
        c = np.asarray(gm.representative_point().coords)
        dm = min(seg_dist(c, L)[0] for L in lines.values()); dp = min([seg_dist(c, L)[0] for L in P3] or [1e9])
        return dm < 120 and dm < dp
    pick = lambda k: [f['g'] for f in F if kind(f['properties']) == k and (f['properties'].get('inside', True) or k in ('water', 'stream', 'wood', 'bridge')) and (k in ('water', 'stream', 'wood', 'bridge') or owner(f['g']))]
    S = {}
    S['green'] = sdf(raster(pick('green')))
    # The game stores surfaces at about 0.69 m per texel, so neighbouring bunkers mapped under 1.6 m apart would fuse into one.
    # Trim each back from its neighbour (at most 0.45 m, inside the 1 m edge tolerance) to keep a strip of turf between them.
    bk = pick('bunker'); bk = [b.difference(unary_union([o.buffer((1.6 + o.distance(b)) / 2) for o in bk if o is not b and o.distance(b) < 1.6])) for b in bk]
    S['bunk'] = sdf(raster(bk))
    S['fair'] = sdf(raster(pick('fairway') + pick('tee')))
    S['water'] = sdf(raster(pick('water')) | raster(pick('stream'), 1.6))
    # woods: OpenStreetMap woods plus the lidar canopy (over 4 m tall in 2018-19 and green in the 2025 photo)
    with rasterio.open(cache / 'canopy_1m.tif') as cs:
        cm = cs.read(1).astype(np.float32); E, Nn = to_utm(X, Z); cc, rr = ~cs.transform * (E, Nn)
        can = map_coordinates(cm, [rr - .5, cc - .5], order=1, mode='constant') > .5
    S['wood'] = sdf(raster(pick('wood')) | can)
    for k, v in S.items(): rep['notes'].append(f'{k}: {int((v > 0).sum() * R * R)} m2')

    H = ground(); rep['notes'].append(f'ground {H.min():.1f} to {H.max():.1f} m')
    # corridors, as v1: keep play areas, push far ground to deep woods
    cor = np.full((N, N), 255, np.uint8)
    for L in lines.values(): cv2.polylines(cor, [np.array([[(x + H0) / R, (z + H0) / R] for x, z in L], np.int32)], False, 0, 1)
    dc = cv2.distanceTransform(cor, cv2.DIST_L2, 5) * R
    keep = dc <= 105; cl = None
    club = [f['g'] for f in F if kind(f['properties']) == 'clubhouse']
    if club: c = club[0].centroid; cl = (np.hypot(X - c.x, Z - c.y) < 120); keep |= cl
    wood = np.where(keep, S['wood'], np.minimum(40, np.abs(dc - 105) + .5))
    if cl is not None: wood = np.where(cl & (S['wood'] < 0), S['wood'], wood)
    S['wood'] = cv2.GaussianBlur(wood.astype(np.float32), (0, 0), 1.5)
    far = dc > 115
    for k in ('fair', 'green', 'bunk'): S[k] = np.where(far, np.minimum(S[k], -8), S[k])

    # greens and surrounds: the lidar fit, full strength to 4 m outside the edge, fading into the 1 m DEM by 8 m
    near = cv2.dilate((S['green'] > -8).astype(np.uint8), np.ones((9, 9))) > 0
    Hf, GP = green_fit(near); Hf[np.abs(Hf - H) > 1.5] = np.nan   # points on a bridge or over water, not ground
    t = np.clip((S['green'] + 8) / 4, 0, 1); t = np.where(np.isnan(Hf), 0, t * t * (3 - 2 * t))
    H = np.where(t > 0, H * (1 - t) + np.nan_to_num(Hf) * t, H)
    # water: ponds level, creeks follow their bed (as v1)
    wm = S['water'] > 0; lab, n = nd.label(wm)
    for i in range(1, n + 1):
        m = lab == i; a = m.sum() * R * R
        ys, xs = np.where(m); y0, y1, x0, x1 = max(ys.min() - 60, 0), ys.max() + 60, max(xs.min() - 60, 0), xs.max() + 60
        mm = m[y0:y1, x0:x1]; hh = H[y0:y1, x0:x1]
        long_ = (max(np.ptp(xs), np.ptp(ys)) * R > 130) and a / (max(np.ptp(xs), np.ptp(ys)) * R) < 25
        if long_ or a < 300:
            w = mm.astype(np.float32); base = cv2.erode(np.where(mm, hh, 999).astype(np.float32), np.ones((25, 25)))
            base = np.where(mm, base, 0); L = cv2.GaussianBlur(base.astype(np.float32), (0, 0), 22) / np.maximum(cv2.GaussianBlur(w, (0, 0), 22), 1e-4) + .15
        else: L = np.full(hh.shape, np.percentile(hh[mm], 20))
        sd = S['water'][y0:y1, x0:x1]; t = np.clip((sd + 2.2) / 2.2, 0, 1); t = t * t * (3 - 2 * t)
        near = cv2.dilate(mm.astype(np.uint8), np.ones((13, 13))) > 0
        H[y0:y1, x0:x1] = np.where(near, hh * (1 - t) + L * t, hh)
    # bunkers: as surveyed. The ground points fitted with a tighter 0.75 m weight keep each floor and lip; full strength inside
    # and to 1.5 m outside the edge, fading out by 3 m. (Before Phase 2.3 a standard 0.75 m bowl was cut on top of the survey.)
    nb_ = cv2.dilate((S['bunk'] > -3.5).astype(np.uint8), np.ones((5, 5))) > 0
    Hb, _ = green_fit(nb_, .75); Hb[np.abs(Hb - H) > 2.5] = np.nan
    t = np.clip((S['bunk'] + 3) / 1.5, 0, 1); t = np.where(np.isnan(Hb), 0, t * t * (3 - 2 * t)); H = np.where(t > 0, H * (1 - t) + np.nan_to_num(Hb) * t, H)
    H = cv2.GaussianBlur(H.astype(np.float32), (0, 0), 1.0).astype(np.float64)
    # slope as the game sees it (the 1024 grid), for choosing pins
    A1 = cv2.resize(H.astype(np.float32), (1024, 1024), interpolation=cv2.INTER_AREA); gy, gx = np.gradient(A1, 2 * H0 / 1024)
    slope = cv2.resize(np.hypot(gx, gy), (N, N), interpolation=cv2.INTER_LINEAR)
    hat = lambda x, z: H[min(N - 1, max(0, int((z + H0) / R))), min(N - 1, max(0, int((x + H0) / R)))]

    # holes: card length from the tee marker to the middle of the green, along the corners
    greens = [f['g'] for f in F if kind(f['properties']) == 'green']
    tees = [f['g'] for f in F if kind(f['properties']) == 'tee']
    holes, gp = [], []; PINS = json.load(open(root / 'course/pins.json'))
    for n in range(1, 19):
        f = facts['holes'][n - 1]; L = lines[n].copy(); pin = L[-1]
        gpoly = min(greens, key=lambda q: q.distance(Point(*pin))); gp.append(gpoly); mid = np.array(gpoly.centroid.coords[0])
        corners = L[1:-1]; run = sum(math.dist(a, b) for a, b in zip(corners[:-1], corners[1:])) + math.dist(corners[-1], mid) if len(corners) else 0.
        first = corners[0] if len(corners) else mid; u = (L[0] - first) / np.linalg.norm(L[0] - first)
        want = f['yards'] * YD - run; tee = first + u * want      # slide the tee marker along the opening line to the card length
        moved = math.dist(tee, L[0]); pad = min(tees, key=lambda q: q.distance(Point(*tee))); off = pad.distance(Point(*tee))
        # pins: four per green from course/pins.json (Thursday to Sunday); the game's default is Thursday's
        pins, pin_src = place_pins(PINS['holes'][str(n)], gpoly, corners[-1] if len(corners) else tee, S, slope)
        pn = tuple(pins[0])
        P = [[round(float(tee[0]), 2), round(float(tee[1]), 2)]] + [[round(float(x), 2), round(float(z), 2)] for x, z in corners] + [[round(pn[0], 2), round(pn[1], 2)]]
        holes.append(dict(n=n, par=f['par'], yd=f['yards'], name=f['name'], p=P, pins=pins, pin_src=pin_src))
        rep['holes'].append(dict(n=n, map_yd=round((sum(math.dist(a, b) for a, b in zip(L[:-1], L[1:-1])) + math.dist(L[-2], mid)) / YD, 1), tee_moved_m=round(moved, 1), tee_off_pad_m=round(off, 1), drop_ft=round((hat(*pn) - hat(*tee)) * 3.281)))
    # tees: level a small pad at each marker as surveyed; tees built since the survey are levelled pads from the overrides file
    built = {o['properties']['hole']: o for o in O if o['properties'].get('kind') == 'tee' and 'hole' in o['properties']}
    for h in holes:
        x, z = h['p'][0]
        if h['n'] in built:
            pg = built[h['n']]['g']; m = raster([pg]); lv = built[h['n']]['properties'].get('level'); y = float(np.percentile(H[m], 95)) if lv == 'top' else float(H[m].mean()) if lv == 'mean' else float(built[h['n']]['properties']['y'])
            d = sdf(m); t = np.clip((d + 2.5) / 2.5, 0, 1); t = t * t * (3 - 2 * t); H = H * (1 - t) + y * t
            rep['notes'].append(f"tee {h['n']}: pad built since the survey, levelled at {y:.2f} m (estimated)")
        else:
            y = hat(x, z); r = np.hypot(X - x, Z - z); t = np.clip((10.5 - r) / 4, 0, 1); t = t * t * (3 - 2 * t); H = H * (1 - t) + y * t
    clear = np.full((N, N), 255, np.uint8)
    for h in holes:
        (x, z), (x2, z2) = h['p'][0], h['p'][1]; L = math.hypot(x2 - x, z2 - z); ux, uz = (x2 - x) / L, (z2 - z) / L; a = (X - x) * ux + (Z - z) * uz + 4; b = -(X - x) * uz + (Z - z) * ux
        qx, qz = np.abs(a) - 6.5, np.abs(b) - 2.6; box = 2.2 - (np.hypot(np.maximum(qx, 0), np.maximum(qz, 0)) + np.minimum(np.maximum(qx, qz), 0)); S['fair'] = np.maximum(S['fair'], box); S['wood'] = np.minimum(S['wood'], -box - 4)
        cv2.line(clear, (int((x - ux * 14 + H0) / R), int((z - uz * 14 + H0) / R)), (int((x + H0) / R), int((z + H0) / R)), 0, 1)
        cv2.polylines(clear, [np.array([((px + H0) / R, (pz + H0) / R) for px, pz in h['p']], np.int32)], False, 0, 1)
    dcl = cv2.distanceTransform(clear, cv2.DIST_L2, 5) * R

    # ---------- trees
    def poisson(mask, sp, seed):
        r = np.random.RandomState(seed); ys, xs = np.where(mask[::4, ::4]); k = r.permutation(len(xs)); pts = np.c_[xs * 4 * R - H0, ys * 4 * R - H0] + r.rand(len(xs), 2) * 2; pts = pts[k]
        cell = {}; o = []
        for x, z in pts:
            a, b = int(x // sp), int(z // sp)
            if any((x - u) ** 2 + (z - v) ** 2 < sp * sp for i in (-1, 0, 1) for j in (-1, 0, 1) for u, v in cell.get((a + i, b + j), ())): continue
            cell.setdefault((a, b), []).append((x, z)); o.append((x, z))
        return o
    sw = S['wood']; ban = (S['water'] > -3) | (S['green'] > -7.5) | (S['bunk'] > -4) | (S['fair'] > -3) | (dcl < 12)
    e1 = (sw > 1.5) & (sw < 26) & ~ban & (dc < 190); e2 = (sw >= 26) & ~ban & (dc < 190); e3 = (dc >= 190) & (dc < 330) & (sw > 2)
    # trees: lidar treetops with their measured height (2018-19), kept only where the 25 Sep 2025 photo still shows canopy
    # (pipeline/v2/trees.py). Pine or hardwood comes from near-infrared and crown shape, an estimate; the art variant within
    # each kind is random.
    boards, oak = osm_nodes(); TT = [t for t in json.load(open(cache / 'trees_2025.json'))['trees'] if t['standing']]; tx, tz = to_game(np.array([t['E'] for t in TT]), np.array([t['N'] for t in TT]))
    trees = []; nb = 0; kinds = {'pine': 0, 'hardwood': 0}; ml = magnolia_lane()   # magnolias line the lane (kind estimated)
    for x, z, t in zip(tx, tz, TT):
        h = t['h']
        if abs(x) > H0 - 1 or abs(z) > H0 - 1: continue
        i, j = int((z + H0) / R), int((x + H0) / R)
        if dc[i, j] > 330 and not (oak and math.dist((x, z), oak) < 12): continue
        if ban[i, j] and not (oak and math.dist((x, z), oak) < 12): nb += 1; continue   # on a fairway, green, bunker or water today, or in a tee shot
        # species (src/species.js): 0-5 tall pines, 6 young pine, 7 spreading hardwood, 8 upright hardwood, 9 magnolia,
        # 10 dogwood. Pine or hardwood is the photo/lidar estimate; the rest is estimated from height and place.
        if oak and math.dist((x, z), oak) < 12: trees.append((round(float(x), 1), round(float(z), 1), 7, round(min(h, 40), 1))); kinds['hardwood'] += 1; continue
        if t['kind'] == 'pine': ty = int(rs.randint(0, 6)) if h >= 11 else 6; kinds['pine'] += 1
        elif ml is not None and ml.distance(Point(x, z)) < 15: ty = 9; kinds['magnolia'] = kinds.get('magnolia', 0) + 1
        elif h < 9: ty = 10 if rs.rand() < .5 else 9 if rs.rand() < .15 else 7; kinds['hardwood'] += 1
        else: ty = 7 if rs.rand() < .6 else 8; kinds['hardwood'] += 1
        trees.append((round(float(x), 1), round(float(z), 1), ty, round(min(h, 40), 1)))
    rep['notes'].append(f"tree kinds {kinds}; oak trees kept: {sum(1 for t in trees if oak and math.dist(t[:2], oak) < 12)}")
    rep['notes'].append(f'trees {len(trees)} from lidar treetops, {nb} dropped on play areas')
    # azaleas by zone (estimated)
    hp = lambda n, k=-1: holes[n - 1]['p'][k]
    Pz = {'12': (hp(12), 40, 130), '13g': (hp(13), 55, 150), '13': (hp(13, 2) if len(holes[12]['p']) > 3 else hp(13, 1), 60, 90), '6': (hp(6, 0), 50, 60), '16': (hp(16), 50, 100), '10': (hp(10), 60, 70), '11': (hp(11), 45, 40), '2': (hp(2), 60, 40), '7': (hp(7), 50, 40), '15': (hp(15), 60, 60), '5': (hp(5), 50, 40), '4': (hp(4), 45, 40), '3': (hp(3), 45, 30), '9': (hp(9), 45, 30), '14': (hp(14), 45, 30), '17': (hp(17), 45, 30), '18': (hp(18), 45, 30), '1': (hp(1), 45, 25), '8': (hp(8), 45, 25)}
    az = []; band = (sw > -1.5) & (sw < 5) & (S['water'] < -2) & (S['green'] < -6) & (S['bunk'] < -2.5) & (S['fair'] < -2) & (dcl > 10)
    for k, ((x, z), r, n) in Pz.items():
        ys, xs = np.where(band & (np.hypot(X - x, Z - z) < r))
        if len(xs) == 0: rep['notes'].append('no azalea band at ' + k); continue
        for q in rs.choice(len(xs), min(n, len(xs)), False): az.append((round(float(xs[q] * R - H0), 1), round(float(ys[q] * R - H0), 1), int(rs.randint(0, 4)), round(rs.uniform(1.6, 3.2), 1)))

    # ---------- landmarks for the game: bridges, clubhouse, one water reflection point per hole with water by the green
    bridges = []
    for f in F:
        if kind(f['properties']) != 'bridge' or not f['properties'].get('name'): continue
        gm = f['g']; rr = gm.minimum_rotated_rectangle if gm.geom_type == 'Polygon' else gm.buffer(1.1, cap_style=2).minimum_rotated_rectangle
        c = np.asarray(rr.exterior.coords)[:4]; e1v, e2v = c[1] - c[0], c[2] - c[1]; lv, wv = (e1v, e2v) if np.linalg.norm(e1v) > np.linalg.norm(e2v) else (e2v, e1v)
        ce = rr.centroid; bridges.append(dict(name=f['properties']['name'], x=round(ce.x, 1), z=round(ce.y, 1), dx=round(float(lv[0]), 2), dz=round(float(lv[1]), 2), len=round(float(np.linalg.norm(lv)) + 3, 1), w=round(max(2.0, min(3.0, float(np.linalg.norm(wv)))), 1)))
    house = None
    if club:
        rr = club[0].minimum_rotated_rectangle; c = np.asarray(rr.exterior.coords)[:4]; e1v, e2v = c[1] - c[0], c[2] - c[1]; lv = e1v if np.linalg.norm(e1v) > np.linalg.norm(e2v) else e2v
        house = dict(x=round(club[0].centroid.x, 1), z=round(club[0].centroid.y, 1), rot=round(-math.atan2(lv[1], lv[0]), 3))
    reflect = {}
    wl, wn = nd.label(S['water'] > 0)
    for h in holes:
        x, z = h['p'][-1]; i, j = int((z + H0) / R), int((x + H0) / R); win = (slice(max(0, i - 160), i + 160), slice(max(0, j - 160), j + 160))
        ww = (S['water'][win] > .8)
        if ww.sum() * R * R < 60: continue
        ys, xs = np.where(ww); d = np.hypot(xs - (j - win[1].start), ys - (i - win[0].start)); q = d.argmin()
        body = wl == wl[ys[q] + win[0].start, xs[q] + win[1].start]   # that water body, and its point furthest from any bank
        k = np.unravel_index(np.where(body, S['water'] - np.hypot(X - x, Z - z) * .02, -99).argmax(), body.shape)
        reflect[h['n'] - 1] = [round(float(X[k]), 1), round(float(Z[k]), 1)]

    # ---------- shadows, one map per light the game offers: afternoon (sun from the west-south-west at 40 degrees, as v1,
    # about 4 pm), morning and late Sunday (the sun's position at 8:45 am and 6:30 pm EDT on the Sunday of Masters week)
    SN = 2048; q = SN / (2 * H0); SP = species(); SUNS = {}
    def shadow_map(ang, el):
      dx, dz = math.cos(ang) / math.tan(el), math.sin(ang) / math.tan(el); lay = np.zeros((SN, SN), np.uint8)
      def E(c, ax, a, v): cv2.ellipse(lay, (int(c[0] * 16), int(c[1] * 16)), (int(ax[0] * 16), int(ax[1] * 16)), a, 0, 360, v, -1, cv2.LINE_AA, 4)
      for x, z, ty, h in trees:
          bx, bz = (x + H0) * q, (z + H0) * q; pine, cb, cr = SP[ty]
          cv2.line(lay, (int(bx * 16), int(bz * 16)), (int((bx + dx * h * cb * q) * 16), int((bz + dz * h * cb * q) * 16)), 255, 1, cv2.LINE_AA, 4)
          r = np.random.RandomState(int(abs(x * 7 + z * 13)) % 99991)
          for _ in range(9 if pine else 7):   # crown clumps between the crown base and the top, as src/species.js draws them
              t = r.uniform(cb + (1 - cb) * .1, .98); w = h * cr
              ox, oz = r.normal(0, w * .5), r.normal(0, w * .5); s = w * r.uniform(.45, .7) * q
              E((bx + (dx * h * t + ox) * q, bz + (dz * h * t + oz) * q), (s * 1.5, s), math.degrees(ang), 255)
      for x, z, ty, h in az: E(((x + H0) * q + dx * h * .4 * q, (z + H0) * q + dz * h * .4 * q), (h * .6 * q, h * .45 * q), math.degrees(ang), 230)
      return cv2.GaussianBlur(lay, (0, 0), .8).astype(np.float32) / 255
    def sun_at(hh, mm, y=2026, mo=4, d=12, tz=-4, lat=33.4996, lon=-82.0224):   # NOAA solar position, fractional-year method
      import datetime; doy = datetime.date(y, mo, d).timetuple().tm_yday; g = 2 * math.pi / 365 * (doy - 1 + (hh - 12) / 24)
      eq = 229.18 * (.000075 + .001868 * math.cos(g) - .032077 * math.sin(g) - .014615 * math.cos(2 * g) - .040849 * math.sin(2 * g))
      de = .006918 - .399912 * math.cos(g) + .070257 * math.sin(g) - .006758 * math.cos(2 * g) + .000907 * math.sin(2 * g) - .002697 * math.cos(3 * g) + .00148 * math.sin(3 * g)
      ha = math.radians((hh * 60 + mm + eq + 4 * lon - 60 * tz) / 4 - 180); la = math.radians(lat)
      el = math.pi / 2 - math.acos(math.sin(la) * math.sin(de) + math.cos(la) * math.cos(de) * math.cos(ha))
      az = math.atan2(math.sin(ha), math.cos(ha) * math.sin(la) - math.tan(de) * math.cos(la)) + math.pi
      return math.atan2(math.cos(az), -math.sin(az)), el   # as (ang, el): ang is the direction shadows fall, x east, z south
    for name, (ang, el) in {'day': (math.radians(-28), math.radians(40)), 'am': sun_at(8, 45), 'pm': sun_at(18, 30)}.items():
      SUNS[name] = [round(-math.cos(ang) * math.cos(el), 4), round(math.sin(el), 4), round(-math.sin(ang) * math.cos(el), 4)]; rep['notes'].append(f'sun {name}: {math.degrees(el):.1f} degrees up')
      sh = shadow_map(ang, el)
      cv2.imwrite(str(out / ('shade.webp' if name == 'day' else f'shade_{name}.webp')), (sh * 255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 80])

    # ---------- write
    def rs2(a, n): return cv2.resize(a.astype(np.float32), (n, n), interpolation=cv2.INTER_AREA)
    def enc(a): return np.clip(rs2(a, SN) / 8 * 127.5 + 127.5, 0, 255).round().astype(np.uint8)
    cv2.imwrite(str(out / 'surf.png'), np.dstack([enc(S['bunk']), enc(S['green']), enc(S['fair'])]), [cv2.IMWRITE_PNG_COMPRESSION, 9])
    # surf2 blue: azalea beds (pine straw under and round each bush, 0 to 255), so the ground and the lie match the flowers
    bed = np.zeros((SN, SN), np.uint8)
    for x, z, ty, h in az: cv2.circle(bed, (int(((x + H0) * q) * 16), int(((z + H0) * q) * 16)), int((h * .55 + 1.4) * q * 16), 255, -1, cv2.LINE_AA, 4)
    bed = cv2.GaussianBlur(bed, (0, 0), 1.2)
    cv2.imwrite(str(out / 'surf2.png'), np.dstack([bed, enc(S['wood']), enc(S['water'])]), [cv2.IMWRITE_PNG_COMPRESSION, 9])
    # shade*.webp (written above): tree and azalea shadow only. The game darkens the woods itself from surf2's woods distance, and swaps these for live shadows near the player.
    HN = 1024; h1 = rs2(H, HN); lo, hi = math.floor(float(h1.min())) - 1., math.ceil(float(h1.max())) + 1.
    v = np.clip((h1 - lo) / (hi - lo) * 65535, 0, 65535).round().astype(np.uint32)
    Ag = v.astype(np.float64) / 65535 * (hi - lo) + lo; gr = greens_for_game(Ag, gp, GP, Hf, rep); bunker_report(Ag, bk, Hb, rep)
    cv2.imwrite(str(out / 'height.png'), np.dstack([np.zeros_like(v), v & 255, v >> 8]).astype(np.uint8), [cv2.IMWRITE_PNG_COMPRESSION, 9])
    json.dump(dict(half=H0, lo=lo, hi=hi, sun=SUNS['day'], suns=SUNS, holes=holes, greens=gr, bridges=bridges, house=house, boards=boards, oak=oak, reflect=reflect,
                   trees=[v for t in trees for v in t], az=[v for t in az for v in t], src='pipeline/v2'), open(out / 'course.json', 'w'), separators=(',', ':'))
    json.dump(rep, open(cache / 'bake_report.json', 'w'), indent=1)
    for h in rep['holes']: print(h)
    print('\n'.join(rep['notes'])); print('bridges', [(b['name'], b['len']) for b in bridges]); print('reflect', reflect); print('height', lo, hi)

if __name__ == '__main__': main()
