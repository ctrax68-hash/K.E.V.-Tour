"""Draw course shapes over the September 2025 aerial photo, for review.
Run from the repo root:  python3 pipeline/v2/overlay.py [all|course|N ...]
  course  -> pipeline/cache/overlay_course.jpg (whole property, 1 m per pixel)
  N       -> docs/holes/hole-NN.jpg (one hole, 0.3 m per pixel)
Colours: green outline = green, light green = fairway, white = bunker, blue = water, cyan line = stream,
yellow = tee, red = hole line and pin, orange = bridge. Shapes come from pipeline/cache/osm_course.geojson,
with course/overrides.geojson applied when it exists."""
import json, pathlib, sys
import cv2, numpy as np, rasterio
from rasterio.merge import merge
from shapely.geometry import shape, mapping
from shapely.ops import transform

root = pathlib.Path(__file__).resolve().parents[2]; cache = root / 'pipeline/cache'
sys.path.insert(0, str(root / 'pipeline/v2')); from fetch import BOX

COL = {'green': (60, 220, 60), 'fairway': (150, 255, 150), 'bunker': (255, 255, 255), 'tee': (0, 230, 255), 'water': (255, 120, 0), 'stream': (255, 255, 0), 'hole': (60, 60, 255), 'bridge': (0, 140, 255)}

def photo(res):
    tifs = sorted(cache.glob('naip_*.tif'))
    srcs = [rasterio.open(t) for t in tifs]
    a, tr = merge(srcs, bounds=BOX, res=res, indexes=[1, 2, 3])
    img = np.ascontiguousarray(a.transpose(1, 2, 0)[..., ::-1])  # BGR
    return img, tr

def kind(p):
    g = p.get('golf')
    if g in ('green', 'fairway', 'bunker', 'tee', 'hole'): return g
    if g in ('water_hazard', 'lateral_water_hazard') or p.get('natural') == 'water': return 'water'
    if p.get('waterway'): return 'stream'
    if p.get('man_made') == 'bridge': return 'bridge'
    return None

def features():
    F = json.load(open(cache / 'osm_course.geojson'))['features']
    ov = root / 'course/overrides.geojson'
    if ov.exists():
        from bake import to_utm
        O = json.load(open(ov))['features']
        for o in O:   # overrides are in game metres unless they say EPSG:26917; the photo is in UTM
            if o['properties'].get('crs') != 'EPSG:26917': o['geometry'] = mapping(transform(lambda x, z, *_: to_utm(np.asarray(x), np.asarray(z)), shape(o['geometry'])))
        F = [f for f in F if f['properties'].get('osm_id') not in {o['properties'].get('replaces') for o in O}] + O
    return F

def draw(img, tr, F, width):
    inv = ~tr
    def px(coords): return np.array([inv * c[:2] for c in coords], np.float64).round().astype(np.int32)
    for k in ('fairway', 'green', 'bunker', 'tee', 'water', 'stream', 'bridge', 'hole'):
        for f in F:
            if kind(f['properties']) != k: continue
            g = shape(f['geometry']); parts = getattr(g, 'geoms', [g])
            for q in parts:
                if q.geom_type == 'Polygon': cv2.polylines(img, [px(q.exterior.coords)], True, COL[k], width, cv2.LINE_AA)
                elif q.geom_type == 'LineString': cv2.polylines(img, [px(q.coords)], False, COL[k], width + (1 if k == 'stream' else 0), cv2.LINE_AA)
                elif q.geom_type == 'Point': cv2.circle(img, tuple(px([q.coords[0]])[0]), 3 * width, COL['hole'], -1, cv2.LINE_AA)
    return img

def course():
    img, tr = photo(1.0); F = [f for f in features() if f['properties'].get('inside', True) or kind(f['properties']) in ('stream', 'water', 'bridge')]
    cv2.imwrite(str(cache / 'overlay_course.jpg'), draw(img, tr, F, 2), [cv2.IMWRITE_JPEG_QUALITY, 88]); print('wrote overlay_course.jpg')

def hole(n, img=None, tr=None):
    """One hole at 0.3 m per pixel, with the game's tee marker (yellow ring) and its four pins, Thursday to Sunday, numbered 1 to 4 (red rings), from public/course/course.json."""
    from bake import to_utm
    from pyproj import Transformer
    c = json.load(open(root / 'public/course/course.json')); h = c['holes'][n - 1]
    pts = np.array([to_utm(x, z) for x, z in h['p']]); lo, hi = pts.min(0) - 70, pts.max(0) + 70
    if img is None: img, tr = photo(.3)
    draw(img, tr, [f for f in features() if kind(f['properties']) != 'hole'], 2)
    inv = ~tr; (c0, r1), (c1, r0) = [tuple(int(v) for v in inv * tuple(q)) for q in (lo, hi)]
    crop = img[max(r0, 0):r1, max(c0, 0):c1].copy(); off = np.array([max(c0, 0), max(r0, 0)])
    P = np.array([inv * tuple(q) for q in pts]) - off
    cv2.polylines(crop, [P.round().astype(np.int32)], False, (60, 60, 255), 2, cv2.LINE_AA)
    cv2.circle(crop, tuple(P[0].round().astype(int)), 9, (0, 255, 255), 3, cv2.LINE_AA)
    for d, (x, z) in enumerate(h.get('pins', [h['p'][-1]])):   # Thursday to Sunday, numbered 1 to 4
        q = (np.array(inv * tuple(to_utm(x, z))) - off).round().astype(int); cv2.circle(crop, tuple(q), 7, (0, 0, 255), 2, cv2.LINE_AA)
        cv2.putText(crop, str(d + 1), tuple(q + (9, -6)), 0, .7, (0, 0, 0), 4, cv2.LINE_AA); cv2.putText(crop, str(d + 1), tuple(q + (9, -6)), 0, .7, (255, 255, 255), 2, cv2.LINE_AA)
    k = 1400 / max(crop.shape[:2]); crop = cv2.resize(crop, None, fx=min(1, k), fy=min(1, k), interpolation=cv2.INTER_AREA)
    cv2.putText(crop, f"{n}  {h['name']}  par {h['par']}  {h['yd']} yd", (14, 40), 0, 1.1, (0, 0, 0), 5, cv2.LINE_AA); cv2.putText(crop, f"{n}  {h['name']}  par {h['par']}  {h['yd']} yd", (14, 40), 0, 1.1, (255, 255, 255), 2, cv2.LINE_AA)
    d = root / 'docs/holes'; d.mkdir(parents=True, exist_ok=True); cv2.imwrite(str(d / f'hole-{n:02}.jpg'), crop, [cv2.IMWRITE_JPEG_QUALITY, 74]); print('wrote', f'hole-{n:02}.jpg')

if __name__ == '__main__':
    args = sys.argv[1:] or ['course']
    if args == ['all']: args = ['course'] + [str(n) for n in range(1, 19)]
    base = None
    for a in args:
        if a == 'course': course()
        else:
            if base is None: base = photo(.3)
            hole(int(a), base[0].copy(), base[1])
