"""Phase 2.1: download the public source data for the course into pipeline/cache/ (git-ignored).
Run from the repo root:  python3 pipeline/v2/fetch.py
Needs: pip install -r pipeline/v2/requirements.txt

Sources (see PLAN.md section 6):
- USGS 1 m DEM, GA_Statewide_2018_B18_DRRA, tile x40y371. Public domain. Only a window around the course is read.
- USGS lidar points, same survey, 8 LAZ tiles. Public domain.
- NAIP aerial photos, 25 September 2025, 30 cm, RGB + near infrared, via Microsoft Planetary Computer. Public domain (USDA).
- OpenStreetMap, through the main API (Overpass refuses connections from here). ODbL: credit "© OpenStreetMap contributors".
Everything is cropped to the working box in UTM 17N (EPSG:26917) around the game origin."""
import json, pathlib, sys, time, urllib.parse, urllib.request
import numpy as np, rasterio
from rasterio.warp import transform_bounds
from rasterio.windows import from_bounds
from pyproj import Transformer

root = pathlib.Path(__file__).resolve().parents[2]; cache = root / 'pipeline/cache'; cache.mkdir(exist_ok=True)
ORIGIN = (33.4996, -82.0224)                      # game origin, lat lon; x east, z south
HALF = 1004                                       # metres: the game's 704 m half-width plus 300 m
to_utm = Transformer.from_crs('EPSG:4326', 'EPSG:26917', always_xy=True)
OX, OY = to_utm.transform(ORIGIN[1], ORIGIN[0])
BOX = (OX - HALF, OY - HALF, OX + HALF, OY + HALF)  # UTM 17N
LL = transform_bounds('EPSG:26917', 'EPSG:4326', *BOX)
UA = {'User-Agent': 'kev-tour-course-pipeline/2'}

def get(url, dest=None, data=None, tries=4):
    for k in range(tries):
        try:
            req = urllib.request.Request(url, data=data, headers=UA)
            with urllib.request.urlopen(req, timeout=300) as r:
                if dest is None: return r.read()
                tmp = dest.with_suffix(dest.suffix + '.part')
                with open(tmp, 'wb') as f:
                    while True:
                        b = r.read(1 << 20)
                        if not b: break
                        f.write(b)
                tmp.rename(dest); return dest
        except Exception as e:
            if k == tries - 1: raise
            print('  retry', url, e); time.sleep(5 * (k + 1))

def window(src_url, dest, bounds_crs='EPSG:26917', band_desc=None):
    """Read only the working box out of a remote GeoTIFF and save it as a compressed local GeoTIFF."""
    if dest.exists(): print('  have', dest.name); return
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_RETRY_DELAY='3'):
        with rasterio.open('/vsicurl/' + src_url) as s:
            b = transform_bounds(bounds_crs, s.crs, *BOX) if str(s.crs) != bounds_crs else BOX
            w = from_bounds(*b, transform=s.transform).round_offsets().round_lengths()
            a = s.read(window=w, boundless=True, fill_value=s.nodata or 0)
            prof = s.profile | dict(driver='GTiff', width=a.shape[2], height=a.shape[1], transform=s.window_transform(w), compress='deflate', tiled=True, blockxsize=256, blockysize=256, predictor=2 if a.dtype.kind in 'iu' else 3)
            prof.pop('photometric', None)
            with rasterio.open(dest, 'w', **prof) as d: d.write(a)
    print('  wrote', dest.name, a.shape, a.dtype)

def dem():
    print('USGS 1 m DEM')
    window('https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/GA_Statewide_2018_B18_DRRA/TIFF/USGS_1M_17_x40y371_GA_Statewide_2018_B18_DRRA.tif', cache / 'dem_1m.tif')

def lidar():
    print('USGS lidar tiles')
    q = 'https://tnmaccess.nationalmap.gov/api/v1/products?' + urllib.parse.urlencode({'bbox': ','.join(f'{v:.5f}' for v in LL), 'datasets': 'Lidar Point Cloud (LPC)', 'max': 100})
    items = [i for i in json.loads(get(q))['items'] if 'GA_Statewide_2018' in i['downloadURL']]
    (cache / 'lidar').mkdir(exist_ok=True); json.dump(items, open(cache / 'lidar/index.json', 'w'), indent=1)
    for i in items:
        d = cache / 'lidar' / i['downloadURL'].rsplit('/', 1)[1]
        if d.exists(): print('  have', d.name); continue
        print('  get', d.name, i['sizeInBytes'] // 1_000_000, 'MB'); get(i['downloadURL'], d)

def naip():
    print('NAIP 2025 aerial photos')
    stac = 'https://planetarycomputer.microsoft.com/api/stac/v1'
    body = json.dumps({'collections': ['naip'], 'bbox': list(LL), 'datetime': '2025-01-01/2026-12-31', 'limit': 20}).encode()
    req = urllib.request.Request(stac + '/search', data=body, headers=UA | {'Content-Type': 'application/json'})
    feats = json.loads(urllib.request.urlopen(req, timeout=120).read())['features']
    feats.sort(key=lambda f: f['properties']['datetime'], reverse=True)
    print('  items:', [(f['id'], f['properties']['datetime'][:10]) for f in feats])
    tok = json.loads(get('https://planetarycomputer.microsoft.com/api/sas/v1/token/naip'))['token']
    newest = feats[0]['properties']['datetime'][:10]
    for f in [f for f in feats if f['properties']['datetime'][:10] == newest]:
        window(f['assets']['image']['href'] + '?' + tok, cache / f'naip_{f["id"]}.tif')
    json.dump([{'id': f['id'], 'date': f['properties']['datetime'], 'gsd': f['properties'].get('gsd')} for f in feats], open(cache / 'naip_index.json', 'w'), indent=1)

def osm():
    print('OpenStreetMap')
    d = cache / 'osm.xml'
    if d.exists(): print('  have', d.name); return
    get('https://api.openstreetmap.org/api/0.6/map?bbox=' + ','.join(f'{v:.5f}' for v in LL), d); print('  wrote', d.name, d.stat().st_size // 1000, 'kB')

if __name__ == '__main__':
    print('working box UTM 17N', [round(v, 1) for v in BOX], 'lat/lon', [round(v, 5) for v in LL])
    for step in (sys.argv[1:] or ['dem', 'naip', 'osm', 'lidar']): globals()[step]()
