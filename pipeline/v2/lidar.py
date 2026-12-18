"""Phase 2.3 and 2.6 groundwork: canopy height and treetops from the 2018-19 USGS lidar.
Run from the repo root after fetch.py:  python3 pipeline/v2/lidar.py
Writes pipeline/cache/{dsm_1m.tif, chm_1m.tif, ground_pts.npz, treetops.json}.

- dsm: highest non-noise return per 1 m cell, on the same UTM 17N grid as dem_1m.tif.
- chm: dsm minus the USGS DEM (canopy height). Buildings stay in it; treetops are filtered with the 2025 photo.
- ground_pts: ground-classified points (class 2) near the greens, for fitting true green surfaces later.
- treetops: local maxima of the smoothed canopy, with height and crown radius. A treetop is dropped when the
  September 2025 photo shows no vegetation within 6 m (NDVI), which removes roofs. Finding trees lost since the survey
  (Hurricane Helene) needs more than this and is Phase 2.6.
The lidar was flown 28 Nov 2018 to 28 Jan 2019, before Hurricane Helene (Sept 2024). Heights are as surveyed then."""
import json, pathlib, sys
import cv2, laspy, numpy as np, rasterio
from pyproj import Transformer
from scipy import ndimage as nd

root = pathlib.Path(__file__).resolve().parents[2]; cache = root / 'pipeline/cache'
NOISE = {7, 18}

def main():
    with rasterio.open(cache / 'dem_1m.tif') as s: dem = s.read(1).astype(np.float32); tr = s.transform; prof = s.profile
    inv = ~tr; Hh, Ww = dem.shape; dsm = np.full(dem.shape, -1e9, np.float32); gx, gy, gz = [], [], []
    for f in sorted((cache / 'lidar').glob('*.laz')):
        with laspy.open(f) as r:
            crs = r.header.parse_crs(); t = Transformer.from_crs(crs, 'EPSG:26917', always_xy=True)
            for ch in r.chunk_iterator(2_000_000):
                c = np.asarray(ch.classification); keep = ~np.isin(c, list(NOISE))
                x, y = t.transform(np.asarray(ch.x)[keep], np.asarray(ch.y)[keep]); z = np.asarray(ch.z)[keep].astype(np.float32); c = c[keep]
                col, row = inv * (x, y); col = np.floor(col).astype(np.int64); row = np.floor(row).astype(np.int64)
                ok = (col >= 0) & (col < Ww) & (row >= 0) & (row < Hh)
                np.maximum.at(dsm, (row[ok], col[ok]), z[ok])
                g = ok & (c == 2); gx.append(x[g]); gy.append(y[g]); gz.append(z[g])
        print('read', f.name)
    empty = dsm < -1e8; print('cells without returns', int(empty.sum()))
    dsm = np.where(empty, dem, dsm)
    # vertical check: lidar ground against the USGS DEM
    gx, gy, gz = np.concatenate(gx), np.concatenate(gy), np.concatenate(gz)
    col, row = inv * (gx, gy); d = gz - dem[np.clip(row.astype(int), 0, Hh - 1), np.clip(col.astype(int), 0, Ww - 1)]
    print(f'ground points {len(gz):,}; lidar ground minus DEM: median {np.median(d):+.2f} m, 90% within {np.percentile(np.abs(d - np.median(d)), 90):.2f} m')
    np.savez_compressed(cache / 'ground_pts.npz', x=gx, y=gy, z=gz)
    chm = np.clip(dsm - dem, 0, 60).astype(np.float32)
    for name, a in (('dsm_1m.tif', dsm), ('chm_1m.tif', chm)):
        with rasterio.open(cache / name, 'w', **(prof | dict(dtype='float32', nodata=None))) as o: o.write(a, 1)
    # treetops: maxima of a lightly smoothed canopy, window growing with height
    sm = cv2.GaussianBlur(chm, (0, 0), 1.0)
    tops = (sm == nd.maximum_filter(sm, size=5)) & (sm > 6)
    big = (sm == nd.maximum_filter(sm, size=9)) | (sm < 20)
    tops &= big; ys, xs = np.where(tops)
    # crown radius: distance at which the canopy falls below 60% of the top, averaged over 8 directions
    def crown(y, x, h):
        r = []
        for a in np.linspace(0, 2 * np.pi, 8, endpoint=False):
            for k in range(1, 9):
                yy, xx = int(round(y + np.sin(a) * k)), int(round(x + np.cos(a) * k))
                if not (0 <= yy < Hh and 0 <= xx < Ww) or sm[yy, xx] < .6 * h: break
            r.append(k)
        return float(np.mean(r))
    # 2025 photo: NDVI at each treetop
    nir = {}; tifs = sorted(cache.glob('naip_*.tif')); E, N = tr * (xs + .5, ys + .5)
    nd_ = np.full(len(xs), np.nan)
    for t in tifs:
        with rasterio.open(t) as s:
            ii = ~s.transform; c2, r2 = ii * (E, N); ok = (c2 >= 2) & (c2 < s.width - 2) & (r2 >= 2) & (r2 < s.height - 2)
            red = s.read(1).astype(np.float32); ni = s.read(4).astype(np.float32)
            k = 3; red = cv2.blur(red, (k, k)); ni = cv2.blur(ni, (k, k))
            v = (ni - red) / np.maximum(ni + red, 1)
            # the photo is not true-ortho: tall pines lean several metres, so take the greenest pixel within 6 m
            v = np.where(ni > 0, v, -1)   # each tile is stored over the whole box, with zeros outside its own area
            v = cv2.dilate(v, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41)))
            vv = np.full(len(xs), -1.); vv[ok] = v[r2[ok].astype(int), c2[ok].astype(int)]
            nd_ = np.where(vv > -1, np.fmax(nd_, vv), nd_)
    # canopy mask on the 1 m grid: over 4 m tall in the survey and green in the 2025 photo
    with rasterio.open(tifs[0]) as s0: pass
    from rasterio.warp import reproject, Resampling
    ndg = np.full(dem.shape, -1, np.float32)
    for t in tifs:
        with rasterio.open(t) as s:
            red = s.read(1).astype(np.float32); ni = s.read(4).astype(np.float32); v = np.where(ni > 0, (ni - red) / np.maximum(ni + red, 1), -1)
            tmp = np.full(dem.shape, -1, np.float32); reproject(v, tmp, src_transform=s.transform, src_crs=s.crs, dst_transform=tr, dst_crs=prof['crs'], resampling=Resampling.average, dst_nodata=-1)
            ndg = np.maximum(ndg, tmp)
    can = ((cv2.GaussianBlur(chm, (0, 0), 1.2) > 4) & (cv2.dilate(ndg, np.ones((5, 5))) > .15)).astype(np.uint8)
    can = cv2.morphologyEx(cv2.morphologyEx(can, cv2.MORPH_CLOSE, np.ones((5, 5))), cv2.MORPH_OPEN, np.ones((3, 3)))
    with rasterio.open(cache / 'canopy_1m.tif', 'w', **(prof | dict(dtype='uint8', nodata=None))) as o: o.write(can, 1)
    print('canopy cover', int(can.sum()), 'm2')
    out, gone = [], 0
    for y, x, e, n_, v in zip(ys, xs, E, N, nd_):
        h = float(sm[y, x])
        if not np.isnan(v) and v < .15: gone += 1; continue
        out.append([round(float(e), 2), round(float(n_), 2), round(h, 1), round(crown(y, x, h), 1), None if np.isnan(v) else round(float(v), 2)])
    json.dump({'crs': 'EPSG:26917', 'fields': ['E', 'N', 'height_m', 'crown_radius_m', 'ndvi_2025'], 'survey': '2018-11-28/2019-01-28', 'photo': '2025-09-25', 'trees': out}, open(cache / 'treetops.json', 'w'))
    print(f'treetops {len(out):,} kept, {gone:,} dropped as not vegetated in the 2025 photo; median height {np.median([t[2] for t in out]):.1f} m')

if __name__ == '__main__': main()
