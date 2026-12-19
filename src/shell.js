// The app around the game: build stamp, updates, install tip, keeping the screen awake, and the ?debug=1 overlay.
import { registerSW } from 'virtual:pwa-register';

const $ = i => document.getElementById(i);
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { return null; } };

// ---------- build stamp
export const BUILD = typeof __BUILD__ === 'object' ? __BUILD__ : { n: 'dev', sha: '', date: new Date().toISOString() };
const when = new Date(BUILD.date);
export const buildText = `Build ${BUILD.n}, ${when.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} ${when.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}${BUILD.sha ? ', ' + BUILD.sha : ''}`;

export const standalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// ---------- updates: offered on the start screen only, never applied mid-round
let applyUpdate = null;
function updates() {
  if (!('serviceWorker' in navigator)) return;
  applyUpdate = registerSW({
    immediate: true,
    onNeedRefresh() { $('bupd').hidden = false; },
    onRegisteredSW(url, r) {
      if (!r) return; const check = () => { if (navigator.onLine !== false && !r.installing) r.update().catch(() => { }); };
      setInterval(check, 30 * 60 * 1000); document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    },
    onRegisterError() { },
  });
  $('bupd').onclick = () => { $('bupd').disabled = true; applyUpdate?.(true); };
}

// ---------- install tip, only in an iPhone browser tab
function tip() {
  const show = ios && !standalone() && store('kev.tip') !== 'off';
  $('tip').hidden = !show; $('tipx').onclick = () => { store('kev.tip', 'off'); $('tip').hidden = true; };
}

// ---------- keep the screen awake during a round
let lock = null, want = false;
async function grab() {
  if (!want || lock || document.hidden || !navigator.wakeLock) return;
  try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); if (!want) { lock.release(); lock = null; } } catch (e) { lock = null; }
}
export function keepAwake(on) { want = on; if (on) grab(); else if (lock) { lock.release().catch(() => { }); lock = null; } }
export const awake = () => !!lock;

// ---------- speed overlay: ?debug=1, or tap the build line on the start screen
const dbg = { on: false, t: [], last: 0, info: null };
export function debugFrame(ms, renderer, ctx) {
  if (!dbg.on) return; const now = performance.now(); dbg.t.push([now, ms]); while (dbg.t.length && dbg.t[0][0] < now - 10000) dbg.t.shift();
  dbg.ri = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures, progs: renderer.info.programs?.length };
  dbg.ctx = ctx; if (now - dbg.last > 500) { dbg.last = now; $('dbgt').textContent = summary(renderer, false); }
}
function stats(win) {
  const now = performance.now(), f = dbg.t.filter(q => q[0] >= now - win).map(q => q[1]); if (!f.length) return null;
  const s = [...f].sort((a, b) => a - b), avg = f.reduce((a, b) => a + b, 0) / f.length, p = k => s[Math.min(s.length - 1, Math.floor(s.length * k))];
  return { fps: 1000 / avg, avg, p95: p(.95), worst: s.at(-1), n: f.length, slow: f.filter(x => x > 20).length };
}
function gpu(renderer) {
  try { const g = renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER); } catch (e) { return '?'; }
}
function summary(renderer, full) {
  const a = stats(1000), b = stats(10000), r = dbg.ri || {}, c = dbg.ctx || {}, cv = renderer.domElement, f = v => v == null ? '-' : v.toFixed(1);
  const L = [
    `fps ${a ? a.fps.toFixed(0) : '-'}  (10 s: ${b ? b.fps.toFixed(1) : '-'})`,
    `frame ms avg ${f(b?.avg)}  p95 ${f(b?.p95)}  worst ${f(b?.worst)}  >20ms ${b?.slow ?? '-'}/${b?.n ?? '-'}`,
    `draw calls ${r.calls ?? '-'}  triangles ${r.tris?.toLocaleString('en-US') ?? '-'}`,
    `quality ${c.q ?? '-'}  res scale ${c.pr?.toFixed(2) ?? '-'}  canvas ${cv.width}x${cv.height}  css ${innerWidth}x${innerHeight}`,
    `${c.where || ''}`,
    `${buildText}`,
  ];
  if (full) L.push(
    `device ${navigator.userAgent}`, `gpu ${gpu(renderer)}`,
    `screen ${screen.width}x${screen.height} dpr ${devicePixelRatio} standalone ${standalone()} awake ${awake()}`,
    `memory geometries ${r.geo} textures ${r.tex} programs ${r.progs}`, `time ${new Date().toISOString()}`);
  return L.filter(Boolean).join('\n');
}
function setDebug(on, renderer) {
  dbg.on = on; dbg.t = []; store('kev.debug', on ? '1' : null); $('dbg').hidden = !on;
  $('dbgc').onclick = async () => {
    const text = 'K.E.V. Tour debug report\n' + summary(renderer, true), b = $('dbgc');
    try { await navigator.clipboard.writeText(text); } catch (e) { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
    b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy report'; }, 1500);
  };
}

export function initShell(renderer) {
  $('bld').textContent = buildText; tip(); updates();
  const q = new URLSearchParams(location.search).get('debug'); setDebug(q != null ? q === '1' : store('kev.debug') === '1', renderer);
  $('bld').onclick = () => setDebug(!dbg.on, renderer);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) grab(); });
  addEventListener('pointerdown', () => grab(), { capture: true, passive: true });
}
