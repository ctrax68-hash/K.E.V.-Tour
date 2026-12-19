// Game flow, cameras, swing input, scoring, sound.
import * as T from 'three';
import '@fontsource/barlow-condensed/latin-500.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import { initShell, keepAwake, debugFrame } from './shell.js';
import { postOK, makePost } from './post.js';
import { loadWorld, hAt, grad, lie, sd, OUT, LIGHTS } from './world.js';
import { makeFx } from './fx.js';
import { CLUBS, YARD, GREEN_DECEL, launch, shotOf, speedFor, predict, step, dropSpot } from './physics.js';
const $ = i => document.getElementById(i), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, yd = m => m / YARD, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const PUT = CLUBS.length - 1, AC = window.AudioContext || window.webkitAudioContext;

// ---------- sound
const snd = { ctx: null, on() { if (!this.ctx && AC) { try { this.ctx = new AC(); const n = this.ctx.sampleRate * 2, b = this.ctx.createBuffer(1, n, n / 2), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.nb = b; this.birds(); } catch (e) { } } this.ctx?.resume?.(); },
  noise(t, dur, f, q, g, type = 'bandpass', at = .002) { const c = this.ctx; if (!c) return; const s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.nb; b.type = type; b.frequency.value = f; b.Q.value = q; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + at); a.gain.exponentialRampToValueAtTime(.0004, t + dur); s.connect(b).connect(a).connect(c.destination); s.start(t, Math.random()); s.stop(t + dur + .05); },
  tone(t, f0, f1, dur, g, type = 'sine') { const c = this.ctx; if (!c) return; const o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .004); a.gain.exponentialRampToValueAtTime(.0004, t + dur); o.connect(a).connect(c.destination); o.start(t); o.stop(t + dur + .02); },
  play(k, v = 1) { const c = this.ctx; if (!c) return; const t = c.currentTime + .005;
    if (k === 'hit') { this.noise(t, .05, 3200, .8, .9 * v); this.tone(t, 1900, 900, .07, .35 * v, 'triangle'); this.noise(t - .004, .16, 700, .6, .25 * v); } else if (k === 'sand') this.noise(t, .25, 1500, .5, .7); else if (k === 'putt') { this.tone(t, 1300, 800, .04, .3 * v, 'triangle'); this.noise(t, .025, 2400, 1, .25); }
    else if (k === 'bounce') this.noise(t, .08, 260, .8, .5 * v); else if (k === 'leaves') for (let i = 0; i < 5; i++) this.noise(t + i * .05, .12, 3500 + Math.random() * 2500, .7, .2); else if (k === 'trunk') { this.tone(t, 420, 180, .12, .7, 'triangle'); this.noise(t, .06, 900, 2, .6); }
    else if (k === 'water') { this.noise(t, .55, 900, .5, .8, 'lowpass', .02); this.noise(t + .08, .7, 2600, .6, .25); } else if (k === 'cup') [0, .07, .12, .155].forEach((d, i) => { this.tone(t + d, 950 - i * 60, 520, .05, .45 - .09 * i, 'triangle'); this.noise(t + d, .03, 1800, 2, .25); });
    else if (k === 'clap') for (let i = 0; i < 110 * v; i++) { const u = Math.random(); this.noise(t + .15 + u * u * 2.6, .035, 900 + Math.random() * 1500, 1.2, .05 + Math.random() * .07); } else if (k === 'ooh') { this.noise(t, 1.1, 480, 3, .22, 'bandpass', .3); this.noise(t, 1.1, 820, 4, .12, 'bandpass', .3); } },
  birds() { const go = () => { const c = this.ctx; if (c.state === 'running' && !document.hidden) { const t = c.currentTime + .02, k = Math.random(), g = .018 + Math.random() * .03; if (k < .45) { const n = 3 + (Math.random() * 4 | 0), f = 3000 + Math.random() * 1400; for (let i = 0; i < n; i++) this.tone(t + i * .17, f * 1.15, f * .8, .13, g); } else if (k < .75) { const f = 2300 + Math.random() * 600; this.tone(t, f, f * 1.5, .22, g); this.tone(t + .3, f * 1.5, f * .9, .3, g); } else for (let i = 0; i < 9; i++) this.tone(t + i * .07, 4200, 3700, .05, g * .7); } setTimeout(go, 900 + Math.random() * 3800); }; go(); } };

// ---------- boot
let world, scene, U, H, renderer, post = null, fx, cam = new T.PerspectiveCamera(52, 1, .08, 5200), ball, flag, pole, tracer, tees;
const st = { mode: 'load', hole: 0, strokes: 0, scores: Array(18).fill(null), list: [...Array(18).keys()], b: [0, 0], aim: 0, club: 0, wind: [0, 0], grid: true, look: false };
const cp = new T.Vector3(), ct = new T.Vector3(), wp = new T.Vector3(), wt = new T.Vector3(); let fov = 52, wf = 52, camK = 6, speed = 1;
// The round is saved after every shot. Version 2 adds the exact lie; version 1 (hole only) still loads.
const ROUND = 'kev.round', BEST = 'kev.best', GREENS = 'kev.greens', DAY = 'kev.day', LIGHT = 'kev.light', SAVE_V = 3, DAYS = ['Thursday', 'Friday', 'Saturday', 'Sunday'];
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { return null; } };
const copy = o => JSON.parse(JSON.stringify(o));
function save(o = {}) {
  if (!st.live) return; const hole = o.hole ?? st.hole, s = { v: SAVE_V, hole, scores: st.scores, list: st.list, day: st.day, t: Date.now() };
  // the lie on the hole being played; flight holds a shot still in the air, so it can be finished on resume
  if (o.shot !== null && hole === st.hole && st.scores[hole] == null) s.shot = { b: st.b, strokes: st.strokes, tee: !!st.tee, wind: st.wind, mph: st.mph, flight: o.flight || null };
  store(ROUND, JSON.stringify(s));
}
const loadSave = () => { try { const s = JSON.parse(store(ROUND) || store('augusta.round')); return s && Array.isArray(s.list) && Array.isArray(s.scores) && s.hole != null ? s : null; } catch (e) { return null; } };
const best = () => +(store(BEST) || store('augusta.best') || 0);

function build() {
  H.forEach((h, i) => { const b = document.createElement('button'), n = document.createElement('b'); n.textContent = h.n; b.append(n, h.name); b.onclick = () => start([i]); $('grid').append(b); });
  ball = new T.Mesh(new T.SphereGeometry(.02134, 20, 14), new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0x555555 })); scene.add(ball);
  pole = new T.Mesh(new T.CylinderGeometry(.011, .011, 2.15, 8).translate(0, 1.075, 0), new T.MeshLambertMaterial({ color: 0xfff6c8, emissive: 0x554f30 })); scene.add(pole);
  const fg = new T.PlaneGeometry(.52, .36, 10, 4).translate(.27, 0, 0); flag = new T.Mesh(fg, new T.MeshLambertMaterial({ color: 0xffd800, emissive: 0xa88c00, side: T.DoubleSide })); flag.userData.o = fg.attributes.position.array.slice(); flag.position.y = 1.95; pole.add(flag); pole.layers.enable(2); flag.layers.enable(2);
  tees = [0, 1].map(() => { const m = new T.Mesh(new T.SphereGeometry(.075, 14, 10), new T.MeshLambertMaterial({ color: 0xf4f4ee, emissive: 0x5a5a56 })); scene.add(m); return m; });
  const n = 420, g = new T.BufferGeometry(), I = []; for (const [k, s] of [['position', 3], ['nx', 3], ['sd', 2]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(n * 2 * s), s)); for (let i = 0; i < n - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(I);
  tracer = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uA: { value: 0 }, uR: { value: new T.Vector2(1, 1) } }, vertexShader: `attribute vec3 nx; attribute vec2 sd; uniform vec2 uR; varying float vF; void main(){ vec4 a=projectionMatrix*viewMatrix*vec4(position,1.),b=projectionMatrix*viewMatrix*vec4(nx,1.); vec2 d=(b.xy/max(b.w,.01)-a.xy/max(a.w,.01))*uR; float l=length(d); d=l>1e-5?d/l:vec2(1.,0.); a.xy+=vec2(-d.y,d.x)*sd.x*(a.w>.3?3.2:0.)/uR*a.w; vF=sd.y; gl_Position=a; }`, fragmentShader: `precision mediump float; varying float vF; uniform float uA; void main(){ gl_FragColor=vec4(1.,.97,.80,uA*(.12+.75*vF*vF)); }` })); tracer.frustumCulled = false; tracer.n = n; tracer.pts = []; scene.add(tracer);
}
function trace(p) { const P = tracer.pts; if (p) P.push(p); if (P.length > tracer.n) P.splice(1, 1); const a = tracer.geometry.attributes, m = P.length; for (let i = 0; i < m; i++) { const q = P[i], r = i < m - 1 ? P[i + 1] : [2 * q[0] - P[i - 1]?.[0] || q[0], 2 * q[1] - P[i - 1]?.[1] || q[1], 2 * q[2] - P[i - 1]?.[2] || q[2]]; for (let s = 0; s < 2; s++) { a.position.setXYZ(i * 2 + s, ...q); a.nx.setXYZ(i * 2 + s, ...r); a.sd.setXY(i * 2 + s, s ? 1 : -1, i / m); } } for (const k in a) a[k].needsUpdate = true; tracer.geometry.setDrawRange(0, Math.max(0, (m - 1) * 6)); }
let pr = Math.min(devicePixelRatio || 1, 2), rawMs = 16.7, last = 0;
// After a pause the clock restarts from now, so the game does not jump.
function loop() { if (window.__manual || !renderer || !H) return; last = performance.now(); renderer.setAnimationLoop(t => { rawMs = Math.max(0, t - last); const dt = Math.min(.05, rawMs / 1000); last = t; frame(dt); }); }
function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(pr); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); tracer.material.uniforms.uR.value.set(w, h); }

// timers run on the game clock and are dropped when a hole or screen changes
let Q = []; const later = (f, ms) => Q.push({ f, t: ms / 1000 }), clear = () => { Q = []; };
// ---------- round
const pin = () => H[st.hole].p.at(-1), toPin = () => dist(st.b, pin());
function home() {
  clear(); hush();   st.mode = 'home'; st.live = false; keepAwake(false); $('hud').classList.add('off'); $('card').hidden = true; $('home').hidden = false; const s = loadSave(), go = s && (s.scores.some(v => v) || s.shot?.strokes > 0); $('bcont').hidden = !go; if (go) $('bcont').textContent = `Continue round: hole ${s.hole + 1}, shot ${(s.shot?.strokes || 0) + 1}`; const bs = best(); $('best').textContent = bs ? `Best round ${bs} (${bs === 72 ? 'even par' : bs > 72 ? '+' + (bs - 72) : '\u2212' + (72 - bs)})` : ''; $('best').hidden = !bs;
  st.hole = 11; place(11); const h = H[11].p, d = norm(h[0], h[1]); wp.set(h[0][0] - d[0] * 16 + 5, hAt(...h[0]) + 4.2, h[0][1] - d[1] * 16); wt.set(h[1][0], hAt(...h[1]) + 3, h[1][1]); cp.copy(wp); ct.copy(wt); world.grass(wp.x, wp.z); wf = 46;
}
const norm = (a, b) => { const d = dist(a, b) || 1; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
function place(i) {
  const h = H[i], p = h.p.at(-1); world.setHole(h.p); U.uPin.value.set(p[0], hAt(...p), p[1]); pole.position.set(p[0], hAt(...p), p[1]); const d = norm(h.p[0], h.p[1]); tees.forEach((m, k) => { const q = k ? 1.25 : -1.25, x = h.p[0][0] - d[1] * q + d[0] * 1.2, z = h.p[0][1] + d[0] * q + d[1] * 1.2; m.position.set(x, hAt(x, z) + .07, z); });
  world.sortTrees(h.p[0][0], h.p[0][1]); const wat = world.course.reflect[i]; wat ? world.reflect(renderer, ...wat) : world.noReflect(); tracer.pts = []; trace(); U.uAim.value.w = 0; U.uBall.value.w = 0; ball.visible = false; U.uGrid.value = 0;
}
function start(list, hole, scores, shot) { if (!scores) setDay(+(store(DAY) ?? 3)); snd.on(); st.list = list; st.scores = scores || Array(18).fill(null); st.live = true; keepAwake(true); $('home').hidden = true; startHole(hole ?? list[0], shot); }
function startHole(i, r) {
  clear(); hush();   st.hole = i; st.strokes = 0; const h = H[i]; st.b = [...h.p[0]]; st.tee = true; const a = Math.random() * 6.283, m = 2 + Math.random() * Math.random() * 14; st.wind = [Math.cos(a) * m * .447, Math.sin(a) * m * .447]; st.mph = m; place(i);
  if (r) return resumeShot(r); save();
  $('hn').textContent = h.n; $('hname').textContent = h.name; $('hpar').textContent = `Par ${h.par}, ${h.yd} yards`; total(); $('iname').textContent = `${h.n}. ${h.name}`; $('isub').textContent = `Par ${h.par}, ${h.yd} yards`; $('intro').hidden = false; $('hud').classList.add('off');
  const P = [...h.p].reverse(), g = pin(), q = P.map((p, k) => new T.Vector3(p[0], hAt(...p) + (k === 0 ? 13 : 30), p[1])), back = norm(P[0], P[1]); q[0].x += back[0] * 34; q[0].z += back[1] * 34; const d = norm(h.p[0], h.p[1]); q.at(-1).set(h.p[0][0] - d[0] * 5.4, hAt(...h.p[0]) + 2, h.p[0][1] - d[1] * 5.4);
  st.mode = 'fly'; st.ft = 0; st.fd = matchMedia('(prefers-reduced-motion:reduce)').matches ? .1 : h.par === 3 ? 3.6 : 5.6; st.curve = new T.CatmullRomCurve3(q, false, 'centripetal'); st.g3 = new T.Vector3(g[0], hAt(...g) + 1, g[1]);
}
// Back to the exact lie. A shot that was still moving is played out at once from its saved launch.
function resumeShot(r) {
  st.b = [...r.b]; st.strokes = r.strokes; st.tee = r.tee; st.wind = r.wind; st.mph = r.mph; const h = H[st.hole];
  $('hn').textContent = h.n; $('hname').textContent = h.name; $('hpar').textContent = `Par ${h.par}, ${h.yd} yards`; total();
  if (!r.flight) { address(); return; }
  const f = r.flight, b = copy(f.ball); st.tee = false; st.from = f.from; st.track = [[...f.from]]; st.putt = f.putt; st.ev = ''; let res = null;
  for (let n = 0; !res && n < 240 * 180; n++) { const x = step(b, st.putt ? [0, 0] : st.wind, pin(), st.putt ? null : world.nearTrees); if (b.n % 6 === 0) { const q = st.track.at(-1); if (dist(q, [b.p[0], b.p[2]]) > .5) st.track.push([b.p[0], b.p[2]]); } if (x && !['bounce', 'leaves', 'trunk', 'lip'].includes(x)) res = x; }
  const u = norm([b.p[0], b.p[2]], pin()); cp.set(b.p[0] - u[0] * 9, hAt(b.p[0], b.p[2]) + 3.5, b.p[2] - u[1] * 9); ct.set(b.p[0], hAt(b.p[0], b.p[2]), b.p[2]); wp.copy(cp); wt.copy(ct); fov = wf = 50; $('intro').hidden = true;
  st.ball = b; st.mode = 'shot'; finish(res || 'rest');
}
function total() { world.board(st.scores); let s = 0; st.scores.forEach((v, i) => { if (v) s += v - H[i].par; }); $('tot').textContent = s ? (s > 0 ? '+' : '\u2212') + Math.abs(s) : 'E'; $('tot').classList.toggle('red', s < 0); }

// ---------- choosing a shot
const lieF = { tee: 1, fairway: 1, green: 1, collar: 1, rough: .9, straw: .88, bunker: .86 };
function target() { // farthest sensible point along the hole
  const h = H[st.hole].p, L = st.lie, max = (st.tee ? CLUBS[0] : L === 'fairway' ? CLUBS[1] : L === 'bunker' ? CLUBS[5] : CLUBS[3]).carry * lieF[L]; if (toPin() <= max * 1.04 || H[st.hole].par === 3) return pin();
  let best = h.at(-1), bd = 1e9, seg = 0; for (let i = 0; i < h.length - 1; i++) for (let t = 0; t <= 1; t += .05) { const p = [mix(h[i][0], h[i + 1][0], t), mix(h[i][1], h[i + 1][1], t)], d = dist(p, st.b); if (d < bd) { bd = d; seg = i + t; } }
  for (let s = seg; s < h.length - 1; s += .02) { const i = s | 0, t = s - i, p = [mix(h[i][0], h[i + 1][0], t), mix(h[i][1], h[i + 1][1], t)]; if (dist(p, st.b) > max * 1.02) break; if (lie(...p) === 'water') continue; best = p; } return best;
}
function address() {
  st.mode = 'aim'; st.look = false; st.ball = null; tracer.pts = []; trace(); $('look').setAttribute('aria-pressed', false); st.lie = st.tee ? 'tee' : lie(...st.b); const g = st.lie === 'green' || st.lie === 'collar' && toPinFrom(st.b) < 25, t = g ? pin() : target(), d = dist(st.b, t); st.aim = Math.atan2(t[1] - st.b[1], t[0] - st.b[0]); st.tgt = t;
  const dh = hAt(...t) - hAt(...st.b); let need = d + dh * .9; st.need = need; const atPin = t === pin();
  if (g) st.club = PUT; else { const lf = lieF[st.lie]; let land = atPin ? (need > 70 ? need - 5 : need * .80) : need; land = Math.max(land, 4); if (atPin && d > 25) { const u = dir(), f = d / need; let bs = -99, bx = land * f; for (let x = land * f; x < d + 1; x += .5) { const v = sd('green', st.b[0] + u[0] * x, st.b[1] + u[1] * x); if (v > bs) { bs = v; bx = x; } if (v > 4.5) break; } land = bx / f; } let k = st.tee && H[st.hole].par > 3 ? 0 : CLUBS.findLastIndex((c, i) => i < PUT && c.carry * lf >= land * 1.0); if (k < 0) k = st.tee ? 0 : st.lie === 'fairway' ? 1 : 3; if (!st.tee && k === 0) k = 1; st.land = land; st.club = k; }
  save(); ball.visible = true; world.grass(...st.b); U.uGrid.value = 0; world.sortTrees(...st.b); $('replay').hidden = !(st.last && st.last.hole === st.hole); $('intro').hidden = true; $('hud').classList.remove('off'); $('lie').innerHTML = ''; lieText(); setClub(st.club); pose(true); if (!st.hinted) $('hint').textContent = g ? 'Pull down to the line, push up to putt' : 'Pull down for power, push up to hit';
}
function lieText() { const p = toPin(), dh = (hAt(...pin()) - hAt(...st.b)), g = st.lie === 'green' || st.lie === 'collar', L = document.createElement('div'); const f = Math.abs(dh * 3.281); L.textContent = g ? (f * 12 < 1.5 ? 'Level putt' : `${dh > 0 ? 'Up' : 'Down'} ${f < 2 ? Math.round(f * 12) + ' in' : Math.round(f) + ' ft'}`) : (f < 3 ? 'Level' : `${dh > 0 ? 'Up' : 'Down'} ${Math.round(f)} ft`); const s = document.createElement('div'); s.textContent = `${{ tee: 'Tee', fairway: 'Fairway', rough: 'Second cut', straw: 'Pine straw', bunker: 'Bunker', green: 'Green', collar: 'Collar' }[st.lie]}, shot ${st.strokes + 1}`; $('lie').replaceChildren(s, L); $('gridb').hidden = !(g || p < 60); }
function setClub(k) {
  const putt = k === PUT; st.club = k; const c = CLUBS[k], lf = lieF[st.lie]; $('cn').textContent = c.n; $('cdn').style.visibility = k > (st.tee ? 0 : 1) ? '' : 'hidden'; $('cup').style.visibility = k < PUT && (k < PUT - 1 || st.lie === 'green' || sd('green', ...st.b) > -7) ? '' : 'hidden';
  if (putt) { const d = toPin(); st.max = Math.max(2.4, d * 1.65 + .6); st.ref = d; $('cd').textContent = Math.round(d * 3.281) + ' ft to go'; } else { const full = c.carry * lf, want = Math.min(st.land ?? full, full); st.max = want < full * .72 ? want * 1.45 : full * 1.06; st.ref = want < full * .97 ? want : full; $('cd').textContent = Math.round(yd(full)) + ' yards'; } meter(0); showAim(st.ref);
}
function dir(a = st.aim) { return [Math.cos(a), Math.sin(a)]; }
function showAim(d) { const c = CLUBS[st.club], A = U.uAim.value; if (st.club === PUT) { const u = dir(); A.set(st.b[0] + u[0] * d, st.b[1] + u[1] * d, .16, .9); st.lp = [A.x, A.y]; return; } const r = predict([st.b[0], hAt(...st.b) + .03, st.b[1]], dir(), c, speedFor(c, d / lieF[st.lie])); st.lp = [r.p[0], r.p[2]]; st.lt = r.t; A.set(r.p[0], r.p[2], clamp(d * .022, .5, 4.5), .85); }
function meter(d) { const m = st.max, f = clamp(d / m, 0, 1); $('mu').style.height = f * 100 + '%'; $('mt').style.top = clamp(st.ref / m, 0, 1) * 100 + '%'; const e = $('me'); e.style.top = (d > 0 ? f : st.ref / m) * 100 + '%'; const v = d > 0 ? d : st.ref; e.textContent = st.club === PUT ? (v * 3.281 < 10 ? (v * 3.281).toFixed(1) : Math.round(v * 3.281)) + ' ft' : Math.round(yd(v)) + ' yd'; }

// ---------- cameras
function pose(cut) {
  const b = st.b, u = dir(), putt = st.club === PUT, y = hAt(...b), T_ = putt ? pin() : st.lp || st.tgt; if (st.look) { const q = putt ? pin() : st.lp, k = putt ? 5 : 30; wp.set(q[0] - u[0] * k, hAt(q[0] - u[0] * k, q[1] - u[1] * k) + (putt ? 2.2 : 15), q[1] - u[1] * k); wt.set(q[0], hAt(...q), q[1]); wf = 50; camK = 3.2; return; }
  const bk = putt ? 3.1 : 6, up = putt ? 1.38 : 1.62; wp.set(b[0] - u[0] * bk, 0, b[1] - u[1] * bk); wp.y = Math.max(y + up, hAt(wp.x, wp.z) + up * .75); wf = cam.aspect < 1 ? 54 : 44;
  const down = Math.atan2(wp.y - y, bk), half = wf * Math.PI / 360, el = Math.atan2(hAt(...T_) - wp.y, Math.max(8, dist(b, T_) + bk)); let pitch = -(down - Math.atan(.075 * Math.tan(half))); if (!putt) pitch = clamp(pitch, el - half * .68, el - half * .12); const r = 30; wt.set(wp.x + u[0] * r, wp.y + Math.tan(pitch) * r, wp.z + u[1] * r); camK = 5.5; if (cut) { cp.copy(wp); ct.copy(wt); fov = wf; }
}
function frame(dt) {
  U.uTime.value += dt; if (Q.length) { const go = Q.filter(q => (q.t -= dt) <= 0); if (go.length) { Q = Q.filter(q => q.t > 0); go.forEach(q => q.f()); } } const m = st.mode;
  if (m === 'home') { const t = U.uTime.value * .05, h = H[11].p; cp.set(wp.x + Math.sin(t) * 5, wp.y + Math.sin(t * 1.7) * .5, wp.z + Math.cos(t) * 2); ct.copy(wt); fov = wf; }
  else if (m === 'fly') { st.ft += dt / st.fd; if (st.ft >= 1) address(); else { const e = st.ft * st.ft * (3 - 2 * st.ft), p = st.curve.getPointAt(e); cp.copy(p); cp.y = Math.max(cp.y, hAt(cp.x, cp.z) + 1.9); const a = H[st.hole].p, k = clamp(e * 1.25 - .1, 0, 1); ct.copy(st.g3); if (a.length > 2) { const q = a[a.length - 2]; ct.lerp(new T.Vector3(q[0], hAt(...q) + 4, q[1]), Math.sin(k * Math.PI * .5) * (e > .35 ? clamp((e - .35) * 2.4, 0, 1) : 0)); } fov = 54; } }
  else if (m === 'aim') { pose(); ease(dt); const g = st.grid && !$('gridb').hidden ? 1 : 0; U.uGrid.value += (g - U.uGrid.value) * Math.min(1, dt * 5); }
  else if (m === 'shot') shotFrame(dt); else if (m === 'done') ease(dt); else if (m === 'replay') replayFrame(dt);
  cam.position.copy(cp); cam.up.set(0, 1, 0); cam.lookAt(ct); cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); world.lod(cp); if (st.wind) U.uWind.value.set(st.wind[0], st.wind[1]); renderer.info.reset(); world.shadows(renderer, cam); world.treesView(cam); props(); world.step(dt); world.reflectTick(renderer, cp); fx.step(dt, hAt, renderer.domElement.height * .5 / Math.tan(cam.fov * Math.PI / 360)); if (m === 'aim') marker(); draw(m); perf(dt);
  debugFrame(rawMs, renderer, { pr, q: post ? post.quality + ` (${post.mb().toFixed(0)} MB targets)` : 'direct', where: st.mode === 'home' ? 'start screen' : `hole ${st.hole + 1} ${st.mode} shot ${st.strokes + (st.mode === 'aim' ? 1 : 0)}${st.lie ? ' ' + st.lie : ''}` });
}
function ease(dt) { const k = 1 - Math.exp(-dt * camK); cp.lerp(wp, k); ct.lerp(wt, k); fov += (wf - fov) * k; const g = hAt(cp.x, cp.z) + .5; if (cp.y < g) cp.y = g; }
function props() {
  const p = st.ball ? st.ball.p : [st.b[0], hAt(...st.b) + .02134 - (st.lie === 'rough' ? .008 : 0) + (st.tee && st.club < 3 ? .03 : 0), st.b[1]]; ball.position.set(...p); const d = cam.position.distanceTo(ball.position), s = Math.max(1, d * fov * .000028 / .02134 * (st.mode === 'shot' ? 3.0 : 1.4)); ball.scale.setScalar(s); if (st.ball?.v) { ball.rotation.x += st.ball.v[2] * .4; ball.rotation.z -= st.ball.v[0] * .4; }
  U.uBall.value.set(p[0], p[2], Math.max(0, p[1] - hAt(p[0], p[2]) - .02), ball.visible ? 1 : 0); const pd = cam.position.distanceTo(pole.position), fs = clamp(pd / 85, 1, 2.6); flag.scale.set(fs, fs, fs); pole.scale.set(clamp(pd / 22, 1, 9), 1, clamp(pd / 22, 1, 9)); flag.scale.x /= pole.scale.x; flag.scale.z /= pole.scale.z;
  flag.rotation.y = -Math.atan2(st.wind[1], st.wind[0]); pole.visible = !(st.club === PUT && st.mode !== 'fly' && st.mode !== 'home' && toPin() < 5); const a = flag.geometry.attributes.position, o = flag.userData.o, t = U.uTime.value * (3 + (st.mph || 5) * .35); for (let i = 0; i < a.count; i++) { const x = o[i * 3]; a.setZ(i, Math.sin(x * 13 - t * 2) * .055 * x * 2); a.setY(i, o[i * 3 + 1] - x * x * .5 * (1 - clamp((st.mph || 5) / 14, 0, .85))); } a.needsUpdate = true;
}
const pv = new T.Vector3(); let mk = '';
function marker() { const p = pin(); pv.set(p[0], hAt(...p) + (toPin() < 25 ? .8 : 3.6), p[1]).project(cam); const e = $('mark'), vis = pv.z < 1 && Math.abs(pv.x) < .96 && st.club !== PUT; e.style.visibility = vis ? '' : 'hidden'; if (vis) { const w = innerWidth, h = innerHeight; e.style.transform = `translate(${(pv.x * .5 + .5) * w}px,${Math.max((-pv.y * .5 + .5) * h, 74)}px) translate(-50%,-100%)`; const s = Math.round(yd(toPin())) + ' yd'; if (s !== mk) e.textContent = mk = s; }
  const a = Math.atan2(st.wind[1], st.wind[0]) - st.aim; $('warr').style.transform = `rotate(${a}rad)`; $('wmph').textContent = Math.round(st.mph) + ' mph'; }
// Close-ups (putting, the green camera, putt replays) blur what lies well behind the green; everything else is drawn sharp.
function draw(m) {
  if (!post) { renderer.render(scene, cam); return; }
  const putt = (m === 'aim' || m === 'shot') && st.b && (st.club === PUT || dist(st.b, pin()) < 30), rp = m === 'replay' && st.last?.putt, green = m === 'shot' && fov < 36;
  if (putt || rp || green) { const p = pin(), to = (x, z) => Math.hypot(x - cam.position.x, hAt(x, z) - cam.position.y, z - cam.position.z), b = st.ball ? st.ball.p : st.b ? [st.b[0], 0, st.b[1]] : null;
    post.focus = Math.max(to(...p), b ? to(b[0], b[2]) : 0, 4); post.dof = .7; } else post.dof = 0;
  post.render(scene, cam);
}
// Quality: start at High (glow and background blur); if frames run slow, drop to Balanced (smooth edges only), then lower the resolution.
let pa = 0, pn = 0; function perf(dt) { if (st.mode === 'load' || window.__noperf) return; pa += dt; pn++; if (pn === 90) { const a = pa / pn; pa = pn = 0; if (a > .026) { if (post && post.quality === 'high') post.quality = 'balanced'; else if (pr > 1) { pr = Math.max(1, pr - .35); size(); } } } }

// ---------- hitting
function hit(d, ang, slow) {
  clear(); st.ball = null; st.hinted = true; $('hint').textContent = ''; snd.on(); st.strokes++; const c = CLUBS[st.club], putt = st.club === PUT, L = st.lie, n = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; const dead = putt ? 5 : 4, e = Math.sign(ang) * Math.max(0, Math.abs(ang) - dead), y = hAt(...st.b);
  st.from = [...st.b]; st.track = [[...st.b]]; st.ev = ''; tracer.pts = []; speed = 1; st.shotT = 0; st.restT = 0; st.rec = []; st.last = null; $('replay').hidden = true;
  if (putt) { const a = st.aim + (clamp(e, -30, 30) * .055 + n() * .12) * Math.PI / 180, v = Math.sqrt(2 * GREEN_DECEL * d * (1 + n() * .015)), u = dir(a); st.ball = { p: [st.b[0], y + .02134, st.b[1]], v: [u[0] * v, 0, u[1] * v], w: 0, ax: [0, 0, 0], roll: true, t: 0 }; if (L !== 'green') st.ball.v = st.ball.v.map(q => q * 1.25); snd.play('putt', clamp(v / 4, .4, 1)); }
  else {
    const over = Math.max(0, d / (c.carry * lieF[L]) - 1), wild = { tee: 1, fairway: 1, rough: 1.7, straw: 1.8, bunker: 1.6, green: 1, collar: 1 }[L] || 1; e2 = clamp(e, -40, 40) * (1 + over * 5); d *= 1 + n() * .012 * wild; if (slow) d *= .93; const s = speedFor(c, d / lieF[L] * (L === 'rough' ? 1 + n() * .05 : 1)) * Math.sqrt(lieF[L]) ** .0, q = shotOf(c, s); const fl = { rough: .55, straw: .7, bunker: .8 }[L] || 1;
    const real = speedFor(c, d / lieF[L]) ; q[0] = c.v * real * (lieF[L] < 1 ? lossy(c, d, L) : 1); q[2] *= fl; if (L === 'bunker' && st.club >= 9) q[1] += 5; const a = st.aim + (e2 * .16 + n() * .45 * wild * (1 + over * 4)) * Math.PI / 180; st.ball = launch([st.b[0], y + .0214 + (st.tee && st.club < 3 ? .03 : 0), st.b[1]], dir(a), ...q, clamp(e2 * 1.05, -34, 34) + n() * 1.2 * wild); st.ball.stick = true; snd.play(L === 'bunker' ? 'sand' : 'hit', clamp(.45 + s * .6, .4, 1)); if (L === 'bunker') { const u = dir(a); fx.burst(st.b[0], y, st.b[1], 'sand', 220, u[0] * 2.5, u[1] * 2.5); }
  }
  save({ flight: { ball: copy(st.ball), from: st.from, putt } }); st.putt = putt; st.mode = 'shot'; st.cut = false; st.acc = 0; U.uAim.value.w = 0; $('hud').classList.add('off'); st.tee = false; trace([...st.ball.p]);
}
let e2 = 0; function lossy(c, d, L) { return speedFor(c, d) / speedFor(c, d / lieF[L]); } // the swing is bigger than the result from a poor lie
function shotFrame(dt) {
  const b = st.ball; if (!b) { ease(dt); return; } st.acc += dt * speed; let n = 0;
  while (st.acc > 1 / 240 && st.ball && n++ < 160) {
    st.acc -= 1 / 240; if ((st.rn = (st.rn | 0) + 1) % 8 === 0 && st.rec.length < 3000) st.rec.push([...b.p]); const nb = b.bounces | 0, r = step(b, st.putt ? [0, 0] : st.wind, pin(), st.putt ? null : world.nearTrees); if (b.n % 6 === 0 || b.roll && ((b.t * 240 | 0) % 12 === 0)) { const q = st.track.at(-1); if (dist(q, [b.p[0], b.p[2]]) > .5) st.track.push([b.p[0], b.p[2]]); }
    if ((b.bounces | 0) > nb && nb < 2 && lie(b.p[0], b.p[2]) === 'bunker') { fx.burst(b.p[0], b.p[1], b.p[2], 'sand', nb ? 40 : 110, b.v[0] * .15, b.v[2] * .15); if (!nb) snd.play('sand'); }
    if (r === 'bounce') snd.play('bounce', .5); else if (r === 'leaves' || r === 'trunk') { snd.play(r); } else if (r === 'lip') snd.play('ooh'); else if (r) { finish(r); break; }
  }
  if (!st.ball) return; if (b.roll && speed < 2) { const dc = Math.hypot(b.p[0] - pin()[0], b.p[2] - pin()[1]), v = Math.hypot(b.v[0], b.v[2]); speed = dc < 1.6 && v > .15 && v < 3 ? .4 : 1; }   // slow motion as it nears the cup
  const P = tracer.pts, l = P.at(-1); if (!st.putt && Math.hypot(b.p[0] - l[0], b.p[1] - l[1], b.p[2] - l[2]) > .6) trace([...b.p]); tracer.material.uniforms.uA.value = b.roll ? Math.max(0, tracer.material.uniforms.uA.value - dt * .8) : .95;
  const u = dir(), d0 = dist(st.from, [b.p[0], b.p[2]]), full = dist(st.from, st.lp);
  if (st.putt) { const t = Math.min(.62, d0 / (toPinFrom(st.from) || 1) * .6), q = [mix(st.from[0], pin()[0], t), mix(st.from[1], pin()[1], t)]; wp.set(q[0] - u[0] * 2.6, 0, q[1] - u[1] * 2.6); wp.y = hAt(wp.x, wp.z) + 1.35; wt.set(mix(b.p[0], pin()[0], .5), mix(b.p[1], hAt(...pin()), .5), mix(b.p[2], pin()[1], .5)); camK = 2.2; wf = 46; }
  else if (!st.cut && (b.t < (st.lt || 3) * .56 || full < 55)) { if (full < 55) { wp.set(st.from[0] - u[0] * 4.6, hAt(...st.from) + 2.1, st.from[1] - u[1] * 4.6); } else wp.set(st.from[0] - u[0] * 6, hAt(...st.from) + 2.6 + b.t * .7, st.from[1] - u[1] * 6); wt.set(...b.p); wf = clamp(54 - d0 * .17, 24, 54); camK = full < 55 ? 4 : 5; }
  else { if (!st.cut) { st.cut = true; tv(st.lp, u, full); ct.set(...b.p); wt.copy(ct); } if (b.land && b.roll) camK = 1.3; const gd = hAt(b.p[0], b.p[2]); wt.set(b.p[0], Math.max(gd, mix(b.p[1], gd, b.p[1] - gd > 18 ? .35 : .1)), b.p[2]); if (!b.roll) { camK = 4.5; const k = 1 - Math.exp(-dt * 7); ct.lerp(wt, k); } wf = clamp(1300 / Math.max(1, cp.distanceTo(wt)), 20, 48); }   // zoom in on a distant ball
  ease(dt);
}
const toPinFrom = p => dist(p, pin());
// Television cameras. Long shots: a tower beside the landing area, high and zoomed in. Shots into the green: a camera off the
// far side of the green looking back down the shot. Each picks the side with fewer trees in the way.
function tv(L, u, full) {
  const far = full > 150, up = far ? 15 : 7;
  const sight = g => { const y0 = Math.max(hAt(...g), hAt(...L)) + up, y1 = hAt(...L) + 3; for (let t = .06; t < .95; t += .06) { const x = mix(g[0], L[0], t), z = mix(g[1], L[1], t), y = mix(y0, y1, t); if (world.nearTrees(x, z).some(q => Math.hypot(q.x - x, q.z - z) < q.h * .22 + 1 && q.y + q.h > y)) return false; } return true; };
  const clear = g => sd('wood', ...g) < -6 && lie(...g) !== 'water' && !world.nearTrees(...g).some(t => Math.hypot(t.x - g[0], t.z - g[1]) < 9) && sight(g);   // open ground, nothing tall between it and the landing
  let c = null;
  for (const w of far ? [42, 32, 55, 24, 68] : [20, 28, 14, 36]) { for (const s of [1, -1]) { const g = far ? [L[0] - u[0] * 26 - u[1] * s * w, L[1] - u[1] * 26 + u[0] * s * w] : [L[0] + u[0] * 28 - u[1] * s * w, L[1] + u[1] * 28 + u[0] * s * w]; if (clear(g)) { c = g; break; } } if (c) break; }
  if (!c) { c = [L[0] - u[0] * 34, L[1] - u[1] * 34]; cp.set(c[0], Math.max(hAt(...c), hAt(...L)) + 8.5, c[1]); wp.copy(cp); fov = wf = 50; return; }   // nowhere clear: behind the landing spot, as before
  cp.set(c[0], Math.max(hAt(...c), hAt(...L)) + up, c[1]); wp.copy(cp); fov = wf = far ? 30 : 34;
}
function finish(r) {
  const b = st.ball, h = H[st.hole]; st.ball = null; if (st.rec?.length > 3) { st.rec.push([...b.p]); st.last = { rec: st.rec, putt: st.putt, from: st.from, hole: st.hole, holed: r === 'holed', lp: st.lp }; } st.mode = 'wait'; let wait = 1100; const at = [b.p[0], b.p[2]];
  if (r === 'holed') { st.b = [...pin()]; ball.visible = false; snd.play('cup'); st.scores[st.hole] = st.strokes; const k = st.strokes - h.par, nm = st.strokes === 1 ? 'Hole in one!' : { '-3': 'Albatross!', '-2': 'Eagle!', '-1': 'Birdie!', 0: 'Par', 1: 'Bogey', 2: 'Double bogey', 3: 'Triple bogey' }[k] || `${st.strokes} shots`; later(() => snd.play(k > 0 ? 'ooh' : 'clap', k < 0 ? 1.5 : .6), 250); say(nm, `${st.strokes} on the par ${h.par}`); total(); save(); U.uBall.value.w = 0; st.mode = 'done'; wp.copy(cp); wt.set(pin()[0], hAt(...pin()), pin()[1]); camK = 2; later(card, 2300); return; }
  if (r === 'water') { snd.play('water'); fx.burst(b.p[0], b.p[1], b.p[2], 'water', 160); world.ring(b.p[0], b.p[2]); st.strokes++; st.b = dropSpot(st.track); say('In the water', 'One shot penalty, drop near the bank'); wait = 2200; }
  else if (r === 'ob') { st.strokes++; st.b = st.from; say('Out of bounds', 'One shot penalty, play it again'); wait = 2200; }
  else { st.b = at; const d = dist(st.from, at), L = lie(...at), left = toPin(); if (st.putt) { if (left < .5) say('', ''); else say(`${(left * 3.281).toFixed(left < 3 ? 1 : 0)} ft left`, '', 1); } else { say(`${Math.round(yd(d))} yards`, `${{ fairway: 'Fairway', rough: 'Rough', straw: 'In the pine straw', bunker: 'In the bunker', green: `On the green, ${Math.round(left * 3.281)} ft from the hole` }[L]}`, 1); if (L === 'green' && left < 5) snd.play('clap', .8); wait = 1700; } }
  if (st.strokes >= 11) { st.scores[st.hole] = st.strokes = 12; say('Picked up', 'Twelve is the most you can make'); total(); save(); later(card, 1900); return; }
  save(); st.mode = 'done'; wp.copy(cp); wt.copy(ct); camK = 1; later(address, wait);
}
// Replay of the last shot from another angle: putts from low behind the hole, other shots from a tower camera. Slow near the cup.
// Nothing is saved or changed; the lie is the same afterwards.
function replay() {
  const L = st.last; if (!L || st.mode !== 'aim') return; st.mode = 'replay'; st.rt = 0; st.rend = 0; $('hud').classList.add('off'); U.uAim.value.w = 0; U.uGrid.value = 0; tracer.pts = []; trace(); say('Replay', '', 1);
  const e = L.rec.at(-1), s = L.from, u = norm(s, [e[0], e[2]]);
  if (L.putt) { const q = [pin()[0] + u[0] * 2.4 - u[1] * .9, pin()[1] + u[1] * 2.4 + u[0] * .9]; cp.set(q[0], hAt(...q) + .55, q[1]); wf = fov = 40; }
  else { const T_ = L.lp || [e[0], e[2]], f = dist(s, T_); tv(T_, u, f); if (f > 150) { const m = [mix(s[0], T_[0], .5) - u[1] * 55, mix(s[1], T_[1], .5) + u[0] * 55]; cp.set(m[0], hAt(...m) + 18, m[1]); fov = wf = 44; } }
  wp.copy(cp); st.ball = { p: [...L.rec[0]], v: [0, 0, 0] }; ct.set(...L.rec[0]); wt.copy(ct); ball.visible = true;
}
function replayFrame(dt) {
  const R_ = st.last.rec, b = st.ball, p = pin(), near = Math.hypot(b.p[0] - p[0], b.p[2] - p[1]) < 1.6; st.rt += dt * (near ? .4 : 1);
  const f = Math.min(R_.length - 1, st.rt * 30), i = f | 0, t = f - i, a = R_[i], c = R_[Math.min(i + 1, R_.length - 1)]; const q = [mix(a[0], c[0], t), mix(a[1], c[1], t), mix(a[2], c[2], t)];
  b.v = [(q[0] - b.p[0]) / Math.max(dt, 1e-3), 0, (q[2] - b.p[2]) / Math.max(dt, 1e-3)]; b.p = q; if (!st.last.putt) { const l = tracer.pts.at(-1); if (!l || Math.hypot(q[0] - l[0], q[1] - l[1], q[2] - l[2]) > .6) trace([...q]); tracer.material.uniforms.uA.value = .95; }
  wt.set(...q); camK = 5; const k = 1 - Math.exp(-dt * 7); ct.lerp(wt, k); ease(dt);
  if (f >= R_.length - 1 && (st.rend += dt) > 1.3) { st.ball = null; if (st.last.holed) { ball.visible = false; st.mode = 'done'; return; } address(); }
}
let sayT; function say(a, b, small) { const e = $('say'); clearTimeout(sayT); if (!a) return; e.textContent = a; e.style.fontSize = small ? '44px' : ''; if (b) { const s = document.createElement('small'); s.textContent = b; e.append(s); } e.classList.add('on'); sayT = setTimeout(() => e.classList.remove('on'), 2000); }

function hush() { clearTimeout(sayT); $('say').classList.remove('on'); }
function card(peek) {
  hush();   const C = $('cbody'); C.replaceChildren(); let sum = 0, par = 0; const played = st.scores.filter(v => v).length; for (const o of [0, 9]) { const g = document.createElement('div'); g.className = 'sc'; const add = (t, c) => { const d = document.createElement('div'); d.textContent = t; if (c) d.className = c; g.append(d); }; for (let i = o; i < o + 9; i++) add(i + 1, i === st.hole ? 'now' : 'h'); add(o ? 'In' : 'Out', 'h'); let p = 0, s = 0; for (let i = o; i < o + 9; i++) { add(H[i].par, 'p'); p += H[i].par; } add(p, 'p'); for (let i = o; i < o + 9; i++) { const v = st.scores[i]; add(v || '', v && v < H[i].par ? 'u' : ''); s += v || 0; } add(s || '', ''); C.append(g); }
  st.scores.forEach((v, i) => { if (v) { sum += v; par += H[i].par; } }); const k = st.list.indexOf(st.hole), nx = st.list[k + 1], d = sum - par, w = d ? (d > 0 ? `${d} over` : `${-d} under`) : 'Even par'; $('ctitle').textContent = played ? `${w} through ${played}` : 'Scorecard'; const end = peek !== true && nx == null; if (end) { $('ctitle').textContent = `${sum} shots, ${w.toLowerCase()}`; store(ROUND, null); store('augusta.round', null); if (st.list.length === 18) { const b = best(); if (!b || sum < b) { store(BEST, String(sum)); if (b) $('ctitle').textContent += ', your best yet'; } } } $('cnext').textContent = peek === true ? 'Back to the hole' : end ? 'Play again' : `On to hole ${nx + 1}`;
  $('cnext').onclick = () => { $('card').hidden = true; if (peek === true) return; end ? start(st.list) : startHole(nx); }; $('cquit').onclick = () => { home(); }; if (peek !== true && nx != null) save({ hole: nx, shot: null }); $('card').hidden = false;
}

// ---------- input
// Greens as surveyed, or Softer greens (the steepest part of each green held to about 3.2%). Only offered on the start screen.
function greensLabel() { const on = world.softGreens(); $('bgreen').innerHTML = `Greens: ${on ? 'softer' : 'as surveyed'}<small>${on ? 'Slopes eased to about 3% so putts stop sooner. Tap for the real contours.' : 'Real contours from the 2018-19 survey. Tap for softer greens.'}</small>`; }
$('bgreen').onclick = () => { if (st.mode !== 'home') return; world.setGreens(!world.softGreens()); store(GREENS, world.softGreens() ? 'soft' : null); place(st.hole); greensLabel(); };
// Four hole locations per green, one per tournament day (course.json pins). A round keeps the day it started with; saves before v3 had one pin and play Thursday's.
function setDay(d) { st.day = d = Math.max(0, Math.min(3, d | 0)); for (const h of H) h.p[h.p.length - 1] = h.pins[d]; }
function pinsLabel() { const d = +(store(DAY) ?? 3); $('bpins').innerHTML = `Pins: ${DAYS[d]}<small>${d === 3 ? 'Traditional Sunday spots where published; the rest estimated.' : 'Estimated spots for that day.'} Tap to change.</small>`; }
$('bpins').onclick = () => { if (st.mode !== 'home') return; const d = (+(store(DAY) ?? 3) + 1) % 4; store(DAY, String(d)); setDay(d); place(st.hole); pinsLabel(); };
// Light: afternoon, morning or late Sunday (sun positions for Masters week). A look only; it does not change play. Start screen only.
const LK = ['day', 'am', 'pm'], LSUB = { day: 'Sun high in the west-south-west, about 4 pm.', am: 'Low sun from the east, soft haze, about 8:45 am.', pm: 'Low golden sun from the west, long shadows, about 6:30 pm.' };
function lightLabel() { const k = world.light(); $('blight').innerHTML = `Light: ${LIGHTS[k].name.toLowerCase()}<small>${LSUB[k]} Tap to change.</small>`; }
$('blight').onclick = async () => { if (st.mode !== 'home') return; const k = LK[(LK.indexOf(world.light()) + 1) % 3]; store(LIGHT, k === 'day' ? null : k); const L = await world.setLight(k); renderer.toneMappingExposure = L.exp; place(st.hole); lightLabel(); };
$('bplay').onclick = () => start([...Array(18).keys()]); $('bamen').onclick = () => start([10, 11, 12]); $('bcont').onclick = () => { const s = loadSave(); if (s) setDay(s.day ?? 0); if (s) start(s.list, s.hole, s.scores, s.shot && s.scores[s.hole] == null ? s.shot : null); }; $('bpick').onclick = () => { $('grid').hidden = !$('grid').hidden; $('home').scrollTo(0, 9999); };
$('holeb').onclick = $('tot').onclick = () => { if (st.mode === 'aim') card(true); };
$('cdn').onclick = () => { if (st.mode === 'aim') { setClub(Math.max(st.tee ? 0 : 1, st.club - 1)); } }; $('cup').onclick = () => { if (st.mode === 'aim') setClub(Math.min(PUT, st.club + 1)); };
$('replay').onclick = () => replay(); $('look').onclick = () => { st.look = !st.look; $('look').setAttribute('aria-pressed', st.look); }; $('gridb').onclick = () => { st.grid = !st.grid; $('gridb').setAttribute('aria-pressed', st.grid); };
const cv = $('c'); let ax = null; cv.addEventListener('pointerdown', e => { snd.on(); if (st.mode === 'fly') { st.ft = 1; return; } if (st.mode === 'shot') { speed = 4; return; } if (st.mode === 'aim') { ax = e.clientX; cv.setPointerCapture(e.pointerId); } });
cv.addEventListener('pointermove', e => { if (ax == null || st.mode !== 'aim') return; st.aim += (e.clientX - ax) * (st.club === PUT ? .0011 : .0016) * (st.look ? 1 : 1); ax = e.clientX; showAim(st.ref); }); for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, () => { ax = null; });
const pad = $('pad'), th = $('thumb'); let sw = null;
pad.addEventListener('pointerdown', e => { snd.on(); if (st.mode !== 'aim') return; e.preventDefault(); if (st.look) $('look').click(); const r = pad.getBoundingClientRect(); const y = Math.min(e.clientY, r.top + r.height * .42); sw = { x: e.clientX, y, r, top: 0, tx: e.clientX, ty: y, tt: 0, range: Math.max(90, r.bottom - y - 34), pts: [[e.clientX - r.left, y - r.top]], d: 0 }; pad.setPointerCapture(e.pointerId); move(e); });
function move(e) { const s = sw, y = e.clientY - s.y, r = s.r; th.style.left = e.clientX - r.left + 'px'; th.style.top = Math.max(0, e.clientY - r.top) + 'px'; if (y >= s.top) { s.top = y; s.tx = e.clientX; s.ty = e.clientY; s.tt = performance.now(); s.pts = [[s.x - r.left, s.y - r.top], [e.clientX - r.left, e.clientY - r.top]]; s.d = st.max * clamp(y / s.range, 0, 1); meter(s.d); showAim(Math.max(s.d, st.max * .03)); } else s.pts.push([e.clientX - r.left, e.clientY - r.top]); $('tr').setAttribute('d', 'M' + s.pts.map(p => p.join()).join('L'));
  const up = s.top - y; if (s.top > 22 && up > Math.min(s.top * .8, 150)) { const dx = e.clientX - s.tx, dy = s.ty - e.clientY, ang = Math.atan2(dx, dy) * 57.3, slow = performance.now() - s.tt > 650; reset(); hit(s.d, ang, slow); } }
function reset() { sw = null; th.style.left = '50%'; th.style.top = '34%'; $('tr').setAttribute('d', ''); $('mu').style.height = 0; }
pad.addEventListener('pointermove', e => { if (sw) { for (const q of e.getCoalescedEvents?.() || [e]) { if (!sw) break; move(q); } } }); for (const k of ['pointerup', 'pointercancel']) pad.addEventListener(k, () => { if (sw) { reset(); meter(0); showAim(st.ref); } });
addEventListener('keydown', e => { if (st.mode !== 'aim') { if (e.key === ' ' && st.mode === 'fly') st.ft = 1; return; } const k = e.key; if (k === 'ArrowLeft' || k === 'ArrowRight') { st.aim += (k === 'ArrowLeft' ? -1 : 1) * .006; showAim(st.ref); } else if (k === 'ArrowUp') $('cdn').click(); else if (k === 'ArrowDown') $('cup').click(); });
for (const t of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(t, e => e.preventDefault());
// A call, the lock screen or switching apps: stop the clock, save, and let go of the screen. Sound comes back on the next touch.
let lostAt = 0;
function pause() { renderer?.setAnimationLoop(null); snd.ctx?.suspend?.().catch(() => { }); if (st.live && (st.mode === 'aim' || st.mode === 'fly')) save(); }
function wake() { if (lostAt && performance.now() - lostAt > 2500) return rebuild(); loop(); }
document.addEventListener('visibilitychange', () => document.hidden ? pause() : wake());
addEventListener('pagehide', pause); addEventListener('pageshow', e => { if (e.persisted && !document.hidden) wake(); });
for (const k of ['pointerdown', 'touchend']) addEventListener(k, () => { if (st.mode !== 'load' && snd.ctx) snd.on(); }, { capture: true, passive: true });
$('c').addEventListener('webglcontextlost', () => { lostAt = performance.now(); setTimeout(() => { if (lostAt && !document.hidden) rebuild(); }, 4000); });
$('c').addEventListener('webglcontextrestored', () => { lostAt = 0; if (H) { world.grass(...st.b); place(st.hole); if (st.mode === 'aim') address(); } });
// If the graphics never come back, reload and go straight back to the saved shot.
function rebuild() { if (st.live) { try { sessionStorage.setItem('kev.resume', '1'); } catch (e) { } } location.reload(); }
// test helper: where a putt struck at distance d, turned da degrees from the aim, would finish (no random error)
function trialPutt(d, da) { const y = hAt(...st.b), u = dir(st.aim + da * Math.PI / 180), v = Math.sqrt(2 * GREEN_DECEL * d) * (st.lie !== 'green' ? 1.25 : 1); const b = { p: [st.b[0], y + .02134, st.b[1]], v: [u[0] * v, 0, u[1] * v], w: 0, ax: [0, 0, 0], roll: true, t: 0 };
  for (let i = 0; i < 240 * 40; i++) { const r = step(b, [0, 0], pin(), null); if (r === 'holed') return 0; if (r === 'rest' || r === 'water' || r === 'ob') break; } return dist([b.p[0], b.p[2]], pin()); }
window.__g = { trialPutt, setDay, hAt, grad, sd, get renderer() { return renderer; }, get post() { return post; }, get H() { return H; }, get U() { return U; }, st, hit, start, startHole, address, cam, get world() { return world; }, CLUBS, finish, clear, card, setClub, showAim, cp, ct, wp, wt, frame, toPin, pin, loadSave, home };

try {
  const usePost = postOK() && new URLSearchParams(location.search).get('post') !== '0';   // the finish pass draws its own smooth edges, so the canvas needs none
  renderer = new T.WebGLRenderer({ canvas: $('c'), antialias: !usePost, depth: !usePost, stencil: false, powerPreference: 'high-performance' }); if (usePost) post = makePost(renderer, OUT);
  renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .72; renderer.info.autoReset = false;   // the debug counts cover the whole frame, shadow pass included   // linear light, film-style curve (Phase 3 item 2)
  world = await loadWorld(p => { $('load').querySelector('i').style.width = p * 100 + '%'; }, { softGreens: store(GREENS) === 'soft', light: store(LIGHT) }); ({ scene, U } = world); H = world.course.holes; build(); fx = makeFx(scene, OUT); world.bakeTrees(renderer); renderer.toneMappingExposure = LIGHTS[world.light()].exp; size(); addEventListener('resize', size);
  setDay(+(store(DAY) ?? 3)); initShell(renderer); home(); greensLabel(); pinsLabel(); lightLabel(); $('load').remove(); loop();
  let back = false; try { back = sessionStorage.getItem('kev.resume') === '1'; sessionStorage.removeItem('kev.resume'); } catch (e) { } const s = back && loadSave(); if (s) $('bcont').click();
} catch (e) { console.error(e); $('lmsg').textContent = 'This phone or browser could not start the 3D view. Try opening the page in Safari. (' + e.message + ')'; }

