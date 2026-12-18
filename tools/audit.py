"""Compare the built course in public/course/ with published facts in course/facts.json.
Run from the repo root:  python3 tools/audit.py [--md docs/audit.md]
Exit code 1 while anything fails, so it can gate a deploy. Needs numpy, scipy, opencv-python-headless."""
import json, math, sys, pathlib
import cv2, numpy as np
from scipy import ndimage as nd
root = pathlib.Path(__file__).resolve().parent.parent; app = root / 'public/course'
c = json.load(open(app / 'course.json')); F = json.load(open(root / 'course/facts.json')); T = F['tolerance']; HALF = c['half']; YD = .9144
rd = lambda n: cv2.imread(str(app / n)).astype(float)
s1, s2, h = rd('surf.png'), rd('surf2.png'), rd('height.png'); q = 2 * HALF / s1.shape[0]; qh = 2 * HALF / h.shape[0]
bunk, green, fair, water = s1[..., 0] > 127.5, s1[..., 1] > 127.5, s1[..., 2] > 127.5, s2[..., 2] > 127.5
H = c['lo'] + (h[..., 2] * 256 + h[..., 1]) / 65535 * (c['hi'] - c['lo'])
px = lambda v, k, n: min(n - 1, max(0, int((v + HALF) / k)))
at = lambda x, z: H[px(z, qh, H.shape[0]), px(x, qh, H.shape[0])]
wet = lambda x, z: water[px(z, q, water.shape[0]), px(x, q, water.shape[0])]
def blobs(m, least):
    lab, n = nd.label(m); out = []
    for i, s in enumerate(nd.find_objects(lab), 1):
        ys, xs = np.where(lab[s] == i); a = len(ys) * q * q
        if a >= least: out.append(dict(x=(xs + s[1].start + .5) * q - HALF, z=(ys + s[0].start + .5) * q - HALF, a=a))
    return out
def near(p, a, b):
    L = math.dist(a, b) ** 2; t = max(0, min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / L)); return math.dist(p, (a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])))
G, B = blobs(green, 150), blobs(bunk, 8); holes = c['holes']; gap = lambda f, x, z: float(np.hypot(f['x'] - x, f['z'] - z).min())
own = [min(G, key=lambda g: gap(g, *o['p'][-1])) for o in holes]; fb = [[] for _ in holes]; gb = [[] for _ in holes]; stray = []
for b in B:
    m = (float(b['x'].mean()), float(b['z'].mean())); g = [float(np.min(np.hypot(b['x'][:, None][::4] - o['x'][None, ::6], b['z'][:, None][::4] - o['z'][None, ::6]))) for o in own]; i = int(np.argmin(g))
    if g[i] < 21: gb[i].append(b); continue
    d = [min(near(m, u, v) for u, v in zip(o['p'], o['p'][1:])) if o['par'] > 3 else 999 for o in holes]; i = int(np.argmin(d))
    (fb[i] if d[i] < 45 and 150 < math.dist(m, holes[i]['p'][0]) / YD < 450 else stray).append(b)
rows, bad = [], 0
def check(hole, what, want, got, ok):
    global bad; rows.append((hole, what, str(want), str(got), 'ok' if ok else 'FAIL')); bad += not ok
for i, (o, f) in enumerate(zip(holes, F['holes'])):
    P, n, g = o['p'], f['hole'], own[i]; check(n, 'name, par, card', f"{f['name']}, {f['par']}, {f['yards']}", f"{o['name']}, {o['par']}, {o['yd']}", (f['name'], f['par'], f['yards']) == (o['name'], o['par'], o['yd']))
    mid = (float(g['x'].mean()), float(g['z'].mean())); L = (sum(math.dist(a, b) for a, b in zip(P[:-1], P[1:-1])) + math.dist(P[-2], mid)) / YD
    check(n, 'length to middle of green, yd', f['yards'], round(L), abs(L - f['yards']) <= T['length_yd'])
    check(n, 'fairway bunkers', f['fairway_bunkers'], len(fb[i]), len(fb[i]) == f['fairway_bunkers']); check(n, 'greenside bunkers', f['green_bunkers'], len(gb[i]), len(gb[i]) == f['green_bunkers'])
    if f['bend']:
        t = sum((math.atan2(d[1] - b[1], d[0] - b[0]) - math.atan2(b[1] - a[1], b[0] - a[0]) + math.pi) % (2 * math.pi) - math.pi for a, b, d in zip(P, P[1:], P[2:])); check(n, 'bends', f['bend'], 'R' if t > 0 else 'L', (t > 0) == (f['bend'] == 'R'))
    back = (P[-2][0] - mid[0], P[-2][1] - mid[1]); ang = math.atan2(back[1], back[0])
    if f['water']:
        base = ang if f['water'] == 'front' else ang + math.pi / 2; R = np.linspace(-.75, .75, 31); hit = sum(any(wet(mid[0] + math.cos(base + r) * d, mid[1] + math.sin(base + r) * d) for d in np.arange(4, 62, .5)) for r in R) / len(R)
        check(n, f"water {f['water']} of green, share of arc", '60% or more', f'{hit:.0%}', hit >= .6)
    if 'rise_ft' in f: r = (at(*mid) - at(*P[0])) * 3.281; check(n, 'tee to green, ft', f['rise_ft'], round(r), abs(r - f['rise_ft']) <= T['rise_ft'])
    if 'low_ft' in f: r = (min(at(a[0] + (b[0] - a[0]) * s - (b[1] - a[1]) / math.dist(a, b) * w, a[1] + (b[1] - a[1]) * s + (b[0] - a[0]) / math.dist(a, b) * w) for a, b in zip(P, P[1:]) for s in np.linspace(0, 1, 150) for w in (-18, -9, 0, 9, 18)) - at(*P[0])) * 3.281; check(n, 'tee to lowest fairway, ft', f['low_ft'], round(r), abs(r - f['low_ft']) <= T['rise_ft'])
    if 'clear_yd' in f and fb[i]: r = max(float(np.hypot(b['x'] - P[0][0], b['z'] - P[0][1]).max()) for b in fb[i]) / YD; check(n, 'carry to clear fairway bunkers, yd', f['clear_yd'], round(r), abs(r - f['clear_yd']) <= T['clear_yd'])
    if 'green' in f:
        u = (-math.cos(ang), -math.sin(ang)); al = g['x'] * u[0] + g['z'] * u[1]; ac = -g['x'] * u[1] + g['z'] * u[0]; got = (np.ptp(al) / YD, np.ptp(ac) / YD)
        for w, r, k in zip(f['green'], got, ('deep', 'wide')):
            if w: check(n, f'green {k}, yd', w, round(r), abs(w - r) <= T['green_yd'])
A = sum(g['a'] for g in own) / 18 * 10.764; W = F['avg_green_sqft']; check('All', 'bunkers', F['bunkers'], len(B) - len(stray), len(B) - len(stray) == F['bunkers']); check('All', 'stray sand not on a hole', 0, len(stray), not stray)
check('All', 'average green, sq ft', W, round(A), abs(A - W) <= W * T['avg_green_pct'] / 100); a = float((fair & ~green).sum()) * q * q / 4046.86; check('All', 'fairway, acres', F['fairway_acres'], round(a), abs(a - F['fairway_acres']) <= F['fairway_acres'] * T['fairway_pct'] / 100)
t = holes[11]['p'][0]; e = holes[11]['p'][-1]; low = min(at(t[0] + (e[0] - t[0]) * s, t[1] + (e[1] - t[1]) * s) for s in np.linspace(.6, 1, 200)); top = max(at(x, z) for x, z in zip(own[0]['x'][::5], own[0]['z'][::5])); r = (top - low) * 3.281; check('All', "1st green to Rae's Creek, ft", F['highest_to_lowest_ft'], round(r), abs(r - F['highest_to_lowest_ft']) <= T['drop_ft'])
for r in rows:
    if r[4] == 'FAIL' or '-v' in sys.argv: print(f'{r[0]!s:>3}  {r[1]:<38} want {r[2]:<24} got {r[3]:<24} {r[4]}')
print(f'{len(rows) - bad} of {len(rows)} checks pass')
if '--md' in sys.argv:
    p = pathlib.Path(sys.argv[sys.argv.index('--md') + 1]); p.parent.mkdir(exist_ok=True); p.write_text('# Course audit\n\n' + f'{len(rows) - bad} of {len(rows)} checks pass.\n\n| Hole | Check | Published | In the game | Result |\n|---|---|---|---|---|\n' + ''.join('| ' + ' | '.join(map(str, r)) + ' |\n' for r in rows))
sys.exit(bad > 0)
