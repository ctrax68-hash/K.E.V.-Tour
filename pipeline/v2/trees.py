"""Phase 2.6: which surveyed trees still stand in September 2025, and whether each is a pine or a hardwood.
Run from the repo root after lidar.py:  python3 pipeline/v2/trees.py [check]
Writes pipeline/cache/trees_2025.json, read by bake.py. With `check`, also draws the trees in play on the 2025 photo
for the hand check in docs/holes/trees-*.jpg (git-ignored with the other photo overlays).

1. Photo canopy. A per-pixel classifier on the 25 Sep 2025 photo (red, green, blue, near-infrared, vegetation index and
   near-infrared texture over 2.4 m) is trained where the 2018-19 survey is sure: tall dense canopy (trees) against open
   ground (turf, sand, paths). Turf is green too, so the vegetation index alone cannot tell a fallen tree from grass;
   texture and brightness can.
2. Standing or gone. A treetop stands if photo canopy covers at least 15% of the ground within 8 m of it. 8 m
   allows for the lean of tall trees in a photo that is not true-ortho, and 15% for thin pine crowns.
3. Pine or hardwood (estimated). The photo's near-infrared turned out not to separate them in late September (one
   broad peak), so the kind comes from the survey's shape: the loblolly pines are the tall, narrow-crowned trees.
   Over 30 m tall, or over 18 m with a crown radius under 0.3 of the height (0.25 under 24 m): pine. Otherwise
   hardwood. Crown radius is capped at 8 m by lidar.py, so this cannot tell a short pine from a small hardwood."""
import json, pathlib, sys
import cv2, numpy as np, rasterio
from rasterio.merge import merge
from rasterio.warp import reproject, Resampling
root = pathlib.Path(__file__).resolve().parents[2]; cache = root / 'pipeline/cache'
sys.path.insert(0, str(root / 'pipeline/v2')); from fetch import BOX
RES = .6

def otsu(v):
    v = np.clip(v, 0, 255).astype(np.uint8); t, _ = cv2.threshold(v, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU); return float(t)

def main():
    srcs = [rasterio.open(t) for t in sorted(cache.glob('naip_*.tif'))]
    a, tr = merge(srcs, bounds=BOX, res=RES, indexes=[1, 2, 3, 4], method='max', resampling=Resampling.average); a = a.astype(np.float32)
    r, g, b, n = a; ndvi = (n - r) / np.maximum(n + r, 1)
    tex = np.sqrt(np.maximum(cv2.blur(n * n, (5, 5)) - cv2.blur(n, (5, 5)) ** 2, 0))
    with rasterio.open(cache / 'chm_1m.tif') as s:
        chm = np.zeros(r.shape, np.float32); reproject(s.read(1), chm, src_transform=s.transform, src_crs=s.crs, dst_transform=tr, dst_crs=s.crs, resampling=Resampling.bilinear)
    k = int(4 / RES) | 1; low = cv2.dilate(chm, np.ones((k, k))); high = cv2.erode(chm, np.ones((k, k)))
    X = np.stack([r, g, b, n, ndvi * 255, tex], -1).reshape(-1, 6); valid = (n > 0).ravel()
    pos = (high > 10).ravel() & valid; neg = (low < .5).ravel() & valid
    rs = np.random.RandomState(3); ip = rs.choice(np.where(pos)[0], 60000); ineg = rs.choice(np.where(neg)[0], 60000)
    # linear discriminant, then a logistic link fitted on the same samples
    m1, m0 = X[ip].mean(0), X[ineg].mean(0); Sw = np.cov(X[ip].T) + np.cov(X[ineg].T); w = np.linalg.solve(Sw, m1 - m0); c = w @ (m1 + m0) / 2
    acc = ((X[ip] @ w > c).mean() + (X[ineg] @ w <= c).mean()) / 2
    can = ((X @ w > c) & valid).reshape(r.shape).astype(np.uint8); can = cv2.morphologyEx(can, cv2.MORPH_OPEN, np.ones((3, 3)))
    print(f'photo canopy classifier: {acc:.1%} right on the training samples; canopy {can.sum() * RES * RES / 1e4:.0f} ha')
    T = json.load(open(cache / 'treetops.json'))['trees']; inv = ~tr; out = []
    rad = int(8 / RES); disk = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * rad + 1, 2 * rad + 1)).astype(np.float32); disk /= disk.sum()
    cover = cv2.filter2D(can.astype(np.float32), -1, disk)
    nb = cv2.blur(np.where(can > 0, n, 0), (7, 7)) / np.maximum(cv2.blur(can.astype(np.float32), (7, 7)), 1e-3)   # crown near-infrared, canopy pixels only
    near_ir = []
    for E, N_, h, cr, _ in T:
        cc, rr = inv * (E, N_); cc, rr = int(cc), int(rr)
        if not (0 <= rr < r.shape[0] and 0 <= cc < r.shape[1]): continue
        cv_ = float(cover[rr, cc]); ni = float(nb[rr, cc]); out.append(dict(E=E, N=N_, h=h, cr=cr, cover=round(cv_, 2), nir=round(ni, 1), standing=cv_ >= .15)); near_ir.append(ni)
    split = None
    for t in out: q = t['cr'] / max(t['h'], 1); t['kind'] = 'pine' if t['h'] >= 30 or (t['h'] >= 24 and q <= .3) or (t['h'] >= 18 and q <= .25) else 'hardwood'
    st = [t for t in out if t['standing']]
    print(f"treetops {len(out):,}: {len(st):,} standing in 2025, {len(out) - len(st):,} gone; "
          f"{sum(t['kind'] == 'pine' for t in st):,} pines, {sum(t['kind'] == 'hardwood' for t in st):,} hardwoods")
    json.dump(dict(crs='EPSG:26917', survey='2018-11-28/2019-01-28', photo='2025-09-25', classifier_accuracy=round(float(acc), 3), nir_split=split, trees=out), open(cache / 'trees_2025.json', 'w'))
    if 'check' in sys.argv: check(a, tr, out)

def check(a, tr, out):
    """Hand-check sheets: the trees that matter for shots, on the photo. Green ring = standing pine, cyan = standing hardwood, red cross = gone."""
    import bake
    c = json.load(open(root / 'public/course/course.json')); H = {h['n']: h for h in c['holes']}
    def at(n, k): x, z = H[n]['p'][k]; return bake.to_utm(x, z)
    spots = {'18-chute': (at(18, 0), 1.0, 150), '11-trees': (at(11, -1), 1.0, 160), '13-corner': (at(13, 1), 1.0, 140), '15-approach': (at(15, -1), 1.0, 130),
             '10': (at(10, 1), 1.0, 150), '16': (at(16, -1), 1.0, 120), '6': (at(6, 0), 1.0, 120), '5': (at(5, 1), 1.0, 150), '3': (at(3, -1), 1.0, 120)}
    rgb = np.ascontiguousarray(np.clip(a[:3].transpose(1, 2, 0)[..., ::-1], 0, 255).astype(np.uint8)); inv = ~tr; (root / 'docs/holes').mkdir(exist_ok=True)
    for name, ((E, N_), _, half) in spots.items():
        c0, r0 = inv * (E - half, N_ + half); c1, r1 = inv * (E + half, N_ - half); c0, r0, c1, r1 = map(int, (c0, r0, c1, r1))
        im = cv2.resize(rgb[r0:r1, c0:c1], None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
        for t in out:
            cc, rr = inv * (t['E'], t['N']); x, y = int((cc - c0) * 2), int((rr - r0) * 2)
            if 0 <= x < im.shape[1] and 0 <= y < im.shape[0]:
                if t['standing']: cv2.circle(im, (x, y), 5, (80, 255, 80) if t['kind'] == 'pine' else (255, 255, 0), 1, cv2.LINE_AA)
                else: cv2.drawMarker(im, (x, y), (0, 0, 255), cv2.MARKER_TILTED_CROSS, 10, 2)
        cv2.imwrite(str(root / f'docs/holes/trees-{name}.jpg'), im, [cv2.IMWRITE_JPEG_QUALITY, 80]); print('wrote trees-' + name)

if __name__ == '__main__': main()
