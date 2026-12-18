"""Compare the built course in public/course/ with published facts in course/facts.json.
Run from the repo root:  python3 tools/audit.py [-v] [--md docs/audit.md] [--gate]
Exit code 1 while anything fails. With --gate, exit 1 only on a fail not listed in course/audit_open.json (open items
waiting for a decision, each with its evidence), or on a listed item that now passes; the report is unchanged. Needs numpy, scipy, opencv-python-headless."""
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
cross = lambda d, v: d[0] * v[1] - d[1] * v[0]  # x east, z south: positive means v is right of d
def fside(o, b):
    m = (float(b['x'].mean()), float(b['z'].mean())); a, e = min(zip(o['p'], o['p'][1:]), key=lambda s: near(m, *s)); return 'R' if cross((e[0] - a[0], e[1] - a[1]), (m[0] - a[0], m[1] - a[1])) > 0 else 'L'
def gside(o, g, b):
    # Eight sectors around the green, scaled by the green's own reach on each side: a corner bunker reads as e.g. 'front L',
    # and a published side matches if it is one of the bunker's words. The line of play is from the last turn point.
    mid = (float(g['x'].mean()), float(g['z'].mean())); u = (mid[0] - o['p'][-2][0], mid[1] - o['p'][-2][1]); k = math.hypot(*u); u = (u[0] / k, u[1] / k)
    gx, gz = g['x'] - mid[0], g['z'] - mid[1]; GA, GC = gx * u[0] + gz * u[1], u[0] * gz - u[1] * gx
    v = (float(b['x'].mean()) - mid[0], float(b['z'].mean()) - mid[1]); al, ac = v[0] * u[0] + v[1] * u[1], cross(u, v)
    a, c_ = al / abs(GA.max() if al > 0 else GA.min()), ac / abs(GC.max() if ac > 0 else GC.min()); t = math.tan(math.pi / 8)
    return ' '.join(w for w, keep in ((('back' if a > 0 else 'front'), abs(a) >= t * abs(c_)), (('R' if c_ > 0 else 'L'), abs(c_) >= t * abs(a))) if keep)
def match(got, want):
    import itertools
    return len(got) == len(want) and any(all(w in g.split() for g, w in zip(p, want)) for p in itertools.permutations(got))
for i, (o, f) in enumerate(zip(holes, F['holes'])):
    for key, got in (('fairway_bunker_sides', [fside(o, b) for b in fb[i]]), ('green_bunker_sides', [gside(o, own[i], b) for b in gb[i]])):
        if f.get(key): w = sorted(s for s, _ in f[key]); check(f['hole'], key.replace('_', ' ').replace('sides', 'side'), ', '.join(w), ', '.join(sorted(got)), match(got, w))
E = json.load(open(root / 'course/edges.json'))['features']; R = json.load(open(root / 'course/edge_review.json'))
for k in ('bunker', 'water'):
    m = [e for e in E if e['kind'] == k and e['checked']]; off = [e['id'] for e in m if e['mean_abs'] > 1 and not str(e.get('review', '')).startswith('keep')]
    check('All', f'{k} edges within 1 m of the 2025 photo', 'all, or reviewed', f"{len(m) - len(off)} of {len(m)}", not off and len(m) > 0)
tr = [e for e in E if e.get('shape')]; check('All', 'photo-traced shapes within 1 m', len([k for k, v in R.items() if isinstance(v, dict) and v['do'] == 'trace']), len([e for e in tr if e['mean_abs'] <= 1]), all(e['mean_abs'] <= 1 for e in tr) and len(tr) == len([k for k, v in R.items() if isinstance(v, dict) and v['do'] == 'trace']))
play = bunk | green | fair | water; Tr = np.array(c['trees']).reshape(-1, 4); onp = [t for t in Tr if play[px(t[1], q, play.shape[0]), px(t[0], q, play.shape[0])]]; check('All', 'trees standing on fairway, green, sand or water', 0, len(onp), not onp)
def bil(A, x, z, k):   # bilinear, texel centres, as the game samples
    n = A.shape[0]; u, v = min(n - 1.001, max(0, (x + HALF) / k - .5)), min(n - 1.001, max(0, (z + HALF) / k - .5)); i, j = int(v), int(u); fv, fu = v - i, u - j
    return (A[i, j] * (1 - fu) + A[i, j + 1] * fu) * (1 - fv) + (A[i + 1, j] * (1 - fu) + A[i + 1, j + 1] * fu) * fv
sdg = lambda x, z: (bil(s1[..., 1], x, z, q) - 127.5) / 127.5 * 8
slope = lambda x, z: math.hypot(at(x + qh, z) - at(x - qh, z), at(x, z + qh) - at(x, z - qh)) / (2 * qh)
for o in holes:
    ps = o['pins']; s = max(slope(*p) for p in ps); e = min(sdg(*p) for p in ps)
    check(o['n'], 'four pins: steepest %, nearest edge m', '<= 3.5, >= 3', f'{s * 100:.1f}, {e:.1f}', len(ps) == 4 and s <= .035 and e >= 3)
# 13th tributary: one unbroken channel from in front of the green down to its outlet by Rae's Creek. The last stretch,
# about 70 m, runs under the fairway: the survey shows a ridge above the outlet and the 2025 photo shows mown grass.
lab, _ = nd.label(water, np.ones((3, 3))); g13, o13 = own[12], holes[12]; mid = (float(g13['x'].mean()), float(g13['z'].mean()))
u = (mid[0] - o13['p'][-2][0], mid[1] - o13['p'][-2][1]); k = math.hypot(*u); fr = [(mid[0] - u[0] / k * d, mid[1] - u[1] / k * d) for d in np.arange(10, 40, .5)]
ids = {int(lab[px(z, q, lab.shape[0]), px(x, q, lab.shape[0])]) for x, z in fr} - {0}
if ids:
    t = max(ids, key=lambda i: int((lab == i).sum())); ys, xs = np.where(lab == t); X, Z = (xs + .5) * q - HALF, (ys + .5) * q - HALF
    ry, rx = np.where((lab > 0) & (lab != t)); RX, RZ = (rx + .5) * q - HALF, (ry + .5) * q - HALF; o12 = holes[11]['p'][-1]
    cr = np.hypot(RX - o12[0], RZ - o12[1]) < 60; dist = [float(np.hypot(RX[cr] - x, RZ[cr] - z).min()) for x, z in zip(X[::3], Z[::3])]; e = int(np.argmin(dist)) * 3
    hs = np.array([at(x, z) for x, z in zip(X[::3], Z[::3])]); low = float(hs.min()); end = at(X[e], Z[e])
    check('All', "13 tributary from the green to its outlet", "one channel, lowest at the end nearest Rae's Creek", f"one channel, outlet {min(dist):.0f} m from the creek, {end - low:.1f} m above its lowest", end - low <= .3)
else: check('All', "13 tributary from the green to its outlet", "one channel, lowest at the end nearest Rae's Creek", 'no water in front of the green', False)
A = sum(g['a'] for g in own) / 18 * 10.764; W = F['avg_green_sqft']; check('All', 'bunkers', F['bunkers'], len(B) - len(stray), len(B) - len(stray) == F['bunkers']); check('All', 'stray sand not on a hole', 0, len(stray), not stray)
check('All', 'average green, sq ft', W, round(A), abs(A - W) <= W * T['avg_green_pct'] / 100); a = float((fair & ~green).sum()) * q * q / 4046.86; check('All', 'fairway, acres', F['fairway_acres'], round(a), abs(a - F['fairway_acres']) <= F['fairway_acres'] * T['fairway_pct'] / 100)
t = holes[11]['p'][0]; e = holes[11]['p'][-1]; low = min(at(t[0] + (e[0] - t[0]) * s, t[1] + (e[1] - t[1]) * s) for s in np.linspace(.6, 1, 200)); top = max(at(x, z) for x, z in zip(own[0]['x'][::5], own[0]['z'][::5])); r = (top - low) * 3.281; check('All', "1st green to Rae's Creek, ft", F['highest_to_lowest_ft'], round(r), abs(r - F['highest_to_lowest_ft']) <= T['drop_ft'])
for r in rows:
    if r[4] == 'FAIL' or '-v' in sys.argv: print(f'{r[0]!s:>3}  {r[1]:<38} want {r[2]:<24} got {r[3]:<24} {r[4]}')
print(f'{len(rows) - bad} of {len(rows)} checks pass')
if '--md' in sys.argv:
    p = pathlib.Path(sys.argv[sys.argv.index('--md') + 1]); p.parent.mkdir(exist_ok=True); p.write_text('# Course audit\n\n' + f'{len(rows) - bad} of {len(rows)} checks pass.\n\n| Hole | Check | Published | In the game | Result |\n|---|---|---|---|---|\n' + ''.join('| ' + ' | '.join(map(str, r)) + ' |\n' for r in rows))
if '--gate' in sys.argv:
    op = {(o['hole'], o['check']) for o in json.load(open(root / 'course/audit_open.json'))['open']}; fails = {(str(r[0]), r[1]) for r in rows if r[4] == 'FAIL'}
    new, done = sorted(fails - op), sorted(op - fails)
    for h, w in new: print(f'GATE: new fail, hole {h}: {w}')
    for h, w in done: print(f'GATE: open item now passes, take it out of course/audit_open.json: hole {h}: {w}')
    print(f'gate: {len(fails & op)} open items waiting for a decision, {len(new)} new fails'); sys.exit(bool(new or done))
sys.exit(bad > 0)
