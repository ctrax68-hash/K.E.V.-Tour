// Ball flight fitted to published tour launch-monitor averages; bounce, roll, trees, cup.
import { hAt, grad, lie, sd } from './world.js';
const G = 9.81, R = .02134, MS = .04593, K = .5 * 1.2 * Math.PI * R * R / MS, YD = .9144;
export const YARD = YD;
const len = Math.hypot;

export function flight(b, dt, wind) {
  const v = b.v, ux = v[0] - wind[0], uy = v[1], uz = v[2] - wind[1], s = len(ux, uy, uz) || 1e-6, S = Math.abs(R * b.w / s);
  const cd = Math.min(.265 + .175 * Math.min(S, .6), .205 + .48 * S), cl = b.w > 8 ? Math.min(.377 * Math.pow(Math.min(S, .6), .204), .045 + 1.45 * S) : 0, k = K * s, a = b.ax;
  const lx = a[1] * uz - a[2] * uy, ly = a[2] * ux - a[0] * uz, lz = a[0] * uy - a[1] * ux;
  const ax = k * (-cd * ux + cl * lx), ay = k * (-cd * uy + cl * ly) - G, az = k * (-cd * uz + cl * lz);
  b.p[0] += v[0] * dt + .5 * ax * dt * dt; b.p[1] += v[1] * dt + .5 * ay * dt * dt; b.p[2] += v[2] * dt + .5 * az * dt * dt;
  v[0] += ax * dt; v[1] += ay * dt; v[2] += az * dt; b.w *= Math.exp(-dt / 24);
}
export function launch(p, dir, mph, la, rpm, tilt) {
  const s = mph * .44704, l = la * Math.PI / 180, c = Math.cos(l) * s, r = [-dir[1], 0, dir[0]], t = tilt * Math.PI / 180;
  return { p: [...p], v: [dir[0] * c, Math.sin(l) * s, dir[1] * c], w: rpm * .10472, ax: [r[0] * Math.cos(t), -Math.sin(t), r[2] * Math.cos(t)], roll: false, t: 0 };
}
// name, ball speed, launch, spin
export const CLUBS = [['Driver', 180.1, 11.4, 2650], ['3 wood', 168.2, 11.2, 3650], ['5 wood', 160.5, 12, 4350], ['4 iron', 147.4, 11.6, 4850], ['5 iron', 139.8, 12.4, 5360], ['6 iron', 132.8, 14.1, 6230], ['7 iron', 126.1, 16.3, 7100], ['8 iron', 119.2, 18.1, 8000], ['9 iron', 112, 20.6, 8650], ['Pitching wedge', 104.9, 24.2, 9300], ['Gap wedge', 95, 27, 9600], ['Sand wedge', 84.8, 30.5, 9900], ['Lob wedge', 73.5, 35, 9700], ['Putter', 0, 0, 0]].map(([n, v, la, sp]) => ({ n, v, la, sp }));
export const shotOf = (c, s) => [c.v * s, c.la + (1 - s) * 5, c.sp * (.35 + .65 * s)];
for (const c of CLUBS) if (c.v) { // carry by swing speed, flat ground, no wind
  c.tab = []; for (let s = .12; s <= 1.101; s += .07) { const b = launch([0, 0, 0], [1, 0], ...shotOf(c, s), 0); let pv; do { pv = [...b.p]; flight(b, 1 / 90, [0, 0]); } while (b.p[1] > 0); const f = pv[1] / (pv[1] - b.p[1]); c.tab.push([s, (pv[0] + (b.p[0] - pv[0]) * f)]); }
  c.carry = carryAt(c, 1);
}
function carryAt(c, s) { const T = c.tab; for (let i = 1; i < T.length; i++) if (s <= T[i][0] || i === T.length - 1) { const [a, A] = T[i - 1], [b, B] = T[i]; return A + (B - A) * (s - a) / (b - a); } }
export function speedFor(c, d) { const T = c.tab; for (let i = 1; i < T.length; i++) if (d <= T[i][1] || i === T.length - 1) { const [a, A] = T[i - 1], [b, B] = T[i]; return Math.max(.06, a + (b - a) * (d - A) / (B - A)); } }

export function predict(p, dir, c, s, la0) { // where the ball first lands, no wind
  const q = shotOf(c, s); const b = launch(p, dir, ...q, 0); let t = 0; for (; t < 12; t += 1 / 60) { flight(b, 1 / 60, [0, 0]); if (b.v[1] < 0 && b.p[1] <= hAt(b.p[0], b.p[2])) break; } return { p: b.p, t };
}

// softness, friction, rolling deceleration (m/s2), speed kept after a bounce
const SURF = { green: [1, .40, .50, 1], collar: [.85, .40, .85, .98], fairway: [.75, .40, 1.5, .96], rough: [.9, .5, 3.4, .62], straw: [.8, .5, 2.6, .66], bunker: [1, .9, 7.5, .22], water: [0, 1, 9, .1] };
export const GREEN_DECEL = SURF.green[2];
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.283 * Math.random());

// advances one 1/240 s step; returns an event name or ''
export function step(b, wind, pin, trees) {
  const dt = 1 / 240; b.t += dt; let ev = '';
  if (!b.roll) {
    const ox = b.p[0], oz = b.p[2]; flight(b, dt, wind);
    if ((b.n = (b.n | 0) + 1) % 4 === 0 && trees && !b.hit && b.p[1] - hAt(b.p[0], b.p[2]) > .05) for (const t of trees(b.p[0], b.p[2])) {
      const dx = b.p[0] - t.x, dz = b.p[2] - t.z, d = len(dx, dz), y = (b.p[1] - t.y) / t.h, sp = len(...b.v); if (y > 1 || y < 0) continue;
      const tr = t.t < 5 ? .011 * t.h : .016 * t.h;
      if (d < tr + .35 && y < .93 && Math.random() < .5) { const nx = dx / (d || 1), nz = dz / (d || 1), q = b.v[0] * nx + b.v[2] * nz; b.v = [(b.v[0] - 1.6 * q * nx) * .4 + gauss(), b.v[1] * .3, (b.v[2] - 1.6 * q * nz) * .4 + gauss()]; b.w = 0; b.hit = 1; return 'trunk'; }
      const pine = t.t < 5, cr = pine ? t.h * .125 * Math.sin(Math.PI * Math.min(1, Math.max(0, (y - .46) / .56))) : t.h * .22 * Math.sin(Math.PI * Math.min(1, Math.max(0, (y - .26) / .74)));
      if (d < cr && Math.random() < 1 - Math.exp(-sp / 60 * .20)) { const k = .12 + Math.random() * .4; b.v = [b.v[0] * k + gauss() * 1.6, b.v[1] * .25 - 1, b.v[2] * k + gauss() * 1.6]; b.w *= .1; ev = 'leaves'; b.leaf = (b.leaf | 0) + 1; if (b.leaf > 3) b.hit = 1; break; }
    }
    const h = hAt(b.p[0], b.p[2]) + R;
    if (b.p[1] <= h) {
      const L = lie(b.p[0], b.p[2]); b.p[1] = h; if (L === 'water') return 'water';
      const [soft, mu, , keep] = SURF[L], g = grad(b.p[0], b.p[2]), m = 1 / len(g[0], 1, g[1]); let n = [-g[0] * m, m, -g[1] * m], vn = b.v[0] * n[0] + b.v[1] * n[1] + b.v[2] * n[2];
      if (vn < 0) { // turf gives way under a hard landing, so the ball meets a surface tilted back toward it
        let vt = [b.v[0] - vn * n[0], b.v[1] - vn * n[1], b.v[2] - vn * n[2]], s = len(...vt) || 1e-6; const sp = len(...b.v), th = Math.min(.5, .269 * soft * (sp / 18.6) * (Math.atan2(-vn, s) / .775)), cs = Math.cos(th), sn = Math.sin(th);
        n = [0, 1, 2].map(i => n[i] * cs - vt[i] / s * sn); vn = b.v[0] * n[0] + b.v[1] * n[1] + b.v[2] * n[2]; vt = [0, 1, 2].map(i => b.v[i] - vn * n[i]); s = len(...vt) || 1e-6;
        const q = -vn, e = L === 'bunker' ? .03 : (q < 20 ? .51 - .0375 * q + .000903 * q * q : .12) * (L === 'green' || L === 'fairway' ? .85 : .6), slip = s + R * b.w, j = Math.sign(slip) * Math.min(mu * (1 + e) * q, Math.abs(slip) * 2 / 7);
        const k = (s - j) * keep / s; b.w -= 2.5 * j / R; if (L === 'bunker' || L === 'rough') b.w *= .3;
        const up = q * e; b.v = [vt[0] * k + n[0] * up, vt[1] * k + n[1] * up, vt[2] * k + n[2] * up]; b.hit = 0; b.land = b.land || [b.p[0], b.p[2]]; b.bounces = (b.bounces | 0) + 1; ev = ev || (q > 1 ? 'bounce' : '');
        if (up < .32) b.roll = true;
      }
    }
  } else {
    const L = lie(b.p[0], b.p[2]); if (L === 'water') return 'water';
    const g = grad(b.p[0], b.p[2]), a = SURF[L][2], s = len(b.v[0], b.v[2]), sx = -G * 5 / 7 * g[0], sz = -G * 5 / 7 * g[1];
    if (s < .035 && len(sx, sz) < a * 1.02 || s < .004 && b.t > 60) return 'rest';
    const k = s > 1e-4 ? a / s : 0; let vx = b.v[0] + (sx - k * b.v[0]) * dt, vz = b.v[2] + (sz - k * b.v[2]) * dt; if (vx * b.v[0] + vz * b.v[2] < 0 && len(sx, sz) < a) vx = vz = 0;
    const px = b.p[0], pz = b.p[2]; b.v[0] = vx; b.v[2] = vz; b.p[0] += vx * dt; b.p[2] += vz * dt;
    const h = hAt(b.p[0], b.p[2]) + R; b.v[1] = (h - b.p[1]) / dt; if (b.v[1] < -1.2 && s > 2) { b.roll = false; b.v[1] = -.2; } else b.p[1] = h; b.w = -s / R;
    // cup
    const dx = pin[0] - px, dz = pin[1] - pz, mvx = b.p[0] - px, mvz = b.p[2] - pz, ml = mvx * mvx + mvz * mvz || 1e-9, t = Math.max(0, Math.min(1, (dx * mvx + dz * mvz) / ml)), off = len(dx - mvx * t, dz - mvz * t);
    if (off < .062) { const max = (b.stick ? 2.3 : 1.65) * (1 - (off / .066) ** 2) + .22; if (s < max) return 'holed'; if (!b.lip && off > .02) { b.lip = 1; const c = Math.sign(mvx * dz - mvz * dx) * .5 * (1.8 / Math.max(1.8, s)); b.v = [(b.v[0] * Math.cos(c) - b.v[2] * Math.sin(c)) * .72, 0, (b.v[0] * Math.sin(c) + b.v[2] * Math.cos(c)) * .72]; return 'lip'; } if (b.stick && !b.lip) { b.lip = 1; b.v = [b.v[0] * .25, 0, b.v[2] * .25]; return 'lip'; } }
  }
  if (b.t > 45) return 'rest'; if (Math.abs(b.p[0]) > 690 || Math.abs(b.p[2]) > 690) return 'ob';
  return ev;
}
export function dropSpot(track) { for (let i = track.length - 1; i >= 0; i--) { const [x, z] = track[i], g = grad(x, z); if (sd('water', x, z) < -3.2 && sd('bunk', x, z) < -1 && sd('wood', x, z) < .5 && len(...g) < .28) return [x, z]; } return track[0]; }
