// Trees (PLAN.md Phase 3 item 1). Everything here is drawn by code at load time: no tree pictures are downloaded.
// Under R0 metres each tree is full 3D (trunk, branches, needle or leaf clusters, bark, wind). Out to R1 a lighter 3D
// version. Beyond, a picture baked at load time from 8 angles, with normals, so the sun side is right from any side.
// Neighbouring levels cross-fade over 2M metres. Species and their crown sizes come from species.js, as the physics does.
import * as T from 'three';
import { SPECIES, NS, crownAt } from './species.js';

const R0 = 60, R1 = 160, M = 8, ANG = 8, CW = 160, CH = 320, E = .06;   // E: empty margin round each baked picture, so neighbours never bleed in

function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash = (x, z, k) => { const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };

// ---- the atlas: 4 x 4 cells of 256 px. Row 0: pine tufts A, B, pine clump (lighter level), young pine. Row 1: leaf
// clusters (oak, upright hardwood), magnolia, dogwood in flower. Rows 2-3: pine bark (left), grey hardwood bark (right).
function atlas() {
  const S = 1024, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'), r = rng(7);
  const rgb = (c, k) => `rgb(${c[0] * k | 0},${c[1] * k | 0},${c[2] * k | 0})`;
  function tuft(ox, oy, n, rad, len, pal, twig) {
    // a branch end: twigs, a dark core so the cluster reads solid, then many short needle brushes, lit from above
    const C = []; for (let i = 0; i < n; i++) { const a = r() * 6.283, d = rad * Math.sqrt(r()); C.push([ox + 128 + Math.cos(a) * d, oy + 120 + Math.sin(a) * d * .72]); }
    C.sort((a, b) => b[1] - a[1]); x.lineCap = 'round';
    if (twig) { x.strokeStyle = '#4a3524'; for (const c of C) { if (r() < .6) continue; x.lineWidth = 2; x.beginPath(); x.moveTo(ox + 128 + (c[0] - ox - 128) * .3, oy + 236); x.quadraticCurveTo(ox + 128 + (c[0] - ox - 128) * .6, oy + 180, c[0], c[1]); x.stroke(); } }
    for (const [cx, cy] of C) { x.fillStyle = rgb(pal[3] || pal[0], .62); x.beginPath(); x.ellipse(cx, cy, len * .55, len * .42, 0, 0, 6.283); x.fill(); }
    for (const [cx, cy] of C) {
      const top = 1 - (cy - oy) / 256, nn = 40;
      for (let k = 0; k < nn; k++) {
        const a = -Math.PI / 2 + (r() - .5) * 4.4, l = len * (.5 + .5 * r()), up = -Math.sin(a), lit = (.6 + .4 * top) * (.78 + .3 * up + .18 * r()) * (k < nn * .45 ? .8 : 1.05);
        const sx = cx + (r() - .5) * 6, sy = cy + (r() - .5) * 5; x.strokeStyle = rgb(pal[r() * 3 | 0], lit); x.lineWidth = 1.3 + r() * .8; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + Math.cos(a) * l, sy + Math.sin(a) * l * .85); x.stroke();
      }
    }
  }
  function leaves(ox, oy, n, rad, w, h, pal, under) {
    const L = []; for (let i = 0; i < n; i++) { const a = r() * 6.283, d = rad * Math.pow(r(), .6); L.push([ox + 128 + Math.cos(a) * d, oy + 128 + Math.sin(a) * d * .85, d / rad]); }
    L.sort((a, b) => a[2] - b[2] || b[1] - a[1]);
    for (const [cx, cy, d] of L) {
      const top = 1 - (cy - oy) / 256, lit = (.55 + .3 * d + .3 * top) * (.85 + .3 * r()), c = under && r() < under ? [138, 104, 58] : pal[r() * pal.length | 0];
      x.save(); x.translate(cx, cy); x.rotate(r() * 6.283); x.fillStyle = rgb(c, lit); x.beginPath(); x.ellipse(0, 0, w * (.7 + .5 * r()), h * (.7 + .5 * r()), 0, 0, 6.283); x.fill();
      if (w > 15) { x.strokeStyle = rgb(c, lit * 1.35); x.lineWidth = 1.2; x.beginPath(); x.moveTo(-w * .8, 0); x.lineTo(w * .8, 0); x.stroke(); } x.restore();
    }
  }
  function flowers(ox, oy, n, rad) {
    for (let i = 0; i < n; i++) {
      const a = r() * 6.283, d = rad * Math.pow(r(), .55), cx = ox + 128 + Math.cos(a) * d, cy = oy + 128 + Math.sin(a) * d * .85, s = 6 + r() * 3, k = .82 + .2 * (1 - (cy - oy) / 256) + .08 * r(), rot = r() * 6.283;
      for (let p = 0; p < 4; p++) { x.save(); x.translate(cx, cy); x.rotate(rot + p * Math.PI / 2); x.fillStyle = rgb([246, 242, 232], k); x.beginPath(); x.ellipse(s * .75, 0, s * .8, s * .55, 0, 0, 6.283); x.fill(); x.restore(); }
      x.fillStyle = '#9aa846'; x.beginPath(); x.arc(cx, cy, 1.8, 0, 6.283); x.fill();
    }
  }
  const PINE = [[46, 74, 31], [58, 88, 36], [72, 104, 42], [38, 62, 28]], PINE2 = [[40, 66, 34], [52, 80, 40], [64, 94, 46], [34, 56, 30]], YOUNG = [[66, 104, 42], [80, 118, 48], [56, 90, 38]];
  tuft(0, 0, 30, 80, 24, PINE, true); tuft(256, 0, 28, 78, 26, PINE2, true); tuft(512, 0, 70, 104, 22, PINE, false); tuft(768, 0, 30, 82, 20, YOUNG, true);
  leaves(0, 256, 190, 104, 12, 7, [[58, 92, 34], [70, 104, 40], [50, 80, 30]]); leaves(256, 256, 190, 100, 11, 7, [[78, 112, 44], [92, 124, 50], [66, 98, 38]]);
  leaves(512, 256, 70, 98, 26, 11, [[30, 58, 24], [40, 70, 30], [26, 50, 22]], .18); leaves(768, 256, 80, 100, 11, 7, [[70, 108, 40], [82, 118, 46]]); flowers(768, 256, 115, 106);
  // bark, tiling both ways
  x.save(); x.beginPath(); x.rect(0, 512, 512, 512); x.clip(); x.fillStyle = '#3a281d'; x.fillRect(0, 512, 512, 512);
  for (let xx = 0; xx < 512;) { const ww = 22 + r() * 30; for (let y = r() * 60; y < 512 + 60;) { const hh = 40 + r() * 70, k = .72 + .45 * r(), j = (r() - .5) * 8;
    x.fillStyle = rgb([128, 88, 64], k); for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { x.beginPath(); x.moveTo(xx + dx + 3 + j, 512 + y + dy + 2); x.lineTo(xx + dx + ww - 3, 512 + y + dy + 5 + r() * 6); x.lineTo(xx + dx + ww - 4 + j, 512 + y + dy + hh - 3); x.lineTo(xx + dx + 4, 512 + y + dy + hh - 6 - r() * 6); x.closePath(); x.fill(); }
    y += hh; } xx += ww; }
  x.restore(); x.save(); x.beginPath(); x.rect(512, 512, 512, 512); x.clip(); x.fillStyle = '#625e55'; x.fillRect(512, 512, 512, 512);
  for (let i = 0; i < 90; i++) { const x0 = r() * 512, w = 1.5 + r() * 4, k = r() < .3 ? 1.35 : .62; x.strokeStyle = rgb([98, 94, 86], k); x.lineWidth = w; for (const dx of [-512, 0, 512]) { x.beginPath(); let px = x0 + dx; x.moveTo(512 + px, 512); for (let y = 0; y <= 512; y += 32) { px += (r() - .5) * 8; x.lineTo(512 + px, 512 + y); } x.stroke(); } }
  x.restore();
  const id = x.getImageData(0, 0, S, S), d = id.data;
  for (let cy = 0; cy < 2; cy++) for (let cx = 0; cx < 4; cx++) {   // foliage cells: give empty pixels the cell's mean colour, so mipmaps do not darken edges
    let s0 = 0, s1 = 0, s2 = 0, n = 0; for (let y = cy * 256; y < cy * 256 + 256; y++) for (let xx = cx * 256; xx < cx * 256 + 256; xx++) { const k = (y * S + xx) * 4; if (d[k + 3] > 200) { s0 += d[k]; s1 += d[k + 1]; s2 += d[k + 2]; n++; } }
    for (let y = cy * 256; y < cy * 256 + 256; y++) for (let xx = cx * 256; xx < cx * 256 + 256; xx++) { const k = (y * S + xx) * 4; if (d[k + 3] < 8) { d[k] = s0 / n; d[k + 1] = s1 / n; d[k + 2] = s2 / n; d[k + 3] = 0; } }
  }
  for (let k = 512 * S * 4; k < d.length; k += 4) d[k + 3] = 255;
  const t = new T.DataTexture(d, S, S, T.RGBAFormat); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 4; t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t;
}
const cellRect = i => [(i % 4) * .25 + .002, (i >> 2) * .25 + .002, .246, .246];   // v measured from the top of the image
const BARK = [[0, .5, .5, .5], [.5, .5, .5, .5]];

// ---- geometry
class Geo {
  constructor() { this.p = []; this.n = []; this.u = []; this.r = []; this.x = []; this.i = []; }
  v(p, n, u, v, rect, x) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.u.push(u, v); this.r.push(...rect); this.x.push(...x); return this.p.length / 3 - 1; }
  build() {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('aR', new T.Float32BufferAttribute(this.r, 4)); g.setAttribute('aX', new T.Float32BufferAttribute(this.x, 3)); g.setIndex(this.i); return g;
  }
}
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => Math.hypot(a[0], a[1], a[2]);
const nrm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const windAt = p => Math.min(1.6, p[1] * p[1] * .8 + Math.hypot(p[0], p[2]) * 4);

function tube(G, pts, rad, sides, rect, base) {
  let v = 0; const rows = [];
  for (let i = 0; i < pts.length; i++) {
    const t = nrm(sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)])), a = nrm(cross(t, Math.abs(t[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), b = cross(t, a);
    if (i) v += len(sub(pts[i], pts[i - 1])) / (6.283 * base); const row = [];
    for (let j = 0; j <= sides; j++) { const th = j / sides * 6.283, d = add([a[0] * Math.cos(th), a[1] * Math.cos(th), a[2] * Math.cos(th)], b, Math.sin(th)), p = add(pts[i], d, rad[i]); row.push(G.v(p, d, j / sides, v, rect, [windAt(pts[i]) * .7, .55 + .45 * Math.min(1, pts[i][1] * 1.6), 1])); }
    rows.push(row);
  }
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < sides; j++) { const a = rows[i][j], b = rows[i][j + 1], c = rows[i + 1][j], d = rows[i + 1][j + 1]; G.i.push(a, c, b, b, c, d); }
}
// two crossed cards around c, size s, facing roughly outward; n is the crown normal (soft, round lighting)
function card(G, c, s, rect, n, ao, r, tilt = .35) {
  const ph = r() * 6.283, w = windAt(c);
  for (let q = 0; q < 2; q++) {
    const a = ph + q * Math.PI / 2, h = [Math.cos(a) * s / 2, 0, Math.sin(a) * s / 2], tl = (r() - .5) * tilt, up = [-Math.sin(a) * tl * s / 2, s / 2, Math.cos(a) * tl * s / 2];
    const P = [add(sub(c, h), up, -1), add(add(c, h), up, -1), add(add(c, h), up), add(sub(c, h), up)], UV = [[rect[0], rect[1] + rect[3]], [rect[0] + rect[2], rect[1] + rect[3]], [rect[0] + rect[2], rect[1]], [rect[0], rect[1]]];
    const k = P.map((p, i) => G.v(p, nrm(add(n, sub(p, c), 1.2 / s * .35)), UV[i][0], UV[i][1], rect, [w, ao * (i < 2 ? .9 : 1), 0])); G.i.push(k[0], k[1], k[2], k[0], k[2], k[3]);
  }
}
function crownN(p, cc, rx, ry) { return nrm([(p[0] - cc[0]) / rx, (p[1] - cc[1]) / ry * .8 + .25, (p[2] - cc[2]) / rx]); }
function crownAO(p, cc, rx, ry, base) { const e = Math.hypot((p[0] - cc[0]) / rx, (p[1] - cc[1]) / ry, (p[2] - cc[2]) / rx); return Math.min(1, .3 + .7 * e) * (.78 + .22 * Math.min(1, Math.max(0, (p[1] - base) / (1 - base)))); }

function pine(s, lod) {
  const G = new Geo(), r = rng(s.seed * 7 + lod), la = r() * 6.283, young = s.base < .3, ph = r() * 6.283;
  const axis = y => [Math.cos(la) * s.lean * y * y * 4 + Math.sin(y * 7 + ph) * .002, y, Math.sin(la) * s.lean * y * y * 4 + Math.cos(y * 6 + ph) * .002];
  const n = lod ? 4 : 10, pts = [], rad = []; for (let i = 0; i <= n; i++) { const y = i / n * .985; pts.push(axis(y)); rad.push(s.trunk * (1 - .82 * Math.pow(y, .8)) * (i === 0 ? 1.25 : 1)); }
  tube(G, pts, rad, lod ? 5 : 9, BARK[s.bark], s.trunk);
  const cc = axis(s.base + (1 - s.base) * .55), ry = (1 - s.base) * .5, leaf = cellRect(lod ? (young ? 3 : 2) : s.leaf), tufts = lod ? 1 : (young ? 4 : 6);
  for (let i = 0; i < s.nb; i++) {
    const y = s.base + (1 - s.base) * (i + .2 + r() * .6) / s.nb; if (r() < s.gap) continue;
    const a = i * 2.39996 + r() * .7, L = crownAt(s, y) * (.7 + .55 * r()) * (y > 1 - .08 * s.flat ? 1 + s.flat * .3 : 1); if (L < .01) continue;
    const t0 = (y - s.base) / (1 - s.base), up = s.up * (.7 + .6 * r()) - (1 - t0) * .22 - (young ? .05 : 0), st = axis(y), dir = nrm([Math.cos(a), up, Math.sin(a)]);
    const end = add(st, dir, L), mid = add(add(st, dir, L * .5), [0, -L * .06, 0]); end[1] += L * .05;
    if (!lod) { const rb = Math.max(.0012, s.trunk * .32 * Math.min(1.4, L / s.r)); tube(G, [st, mid, end], [rb, rb * .6, rb * .2], 4, BARK[s.bark], s.trunk); }
    const k = lod ? 1 : tufts + (r() * 3 | 0);
    for (let j = 0; j < k; j++) {
      const t = lod ? .62 : .3 + .7 * (j + r()) / k, p = t < .5 ? add(st, sub(mid, st), t * 2) : add(mid, sub(end, mid), t * 2 - 1);
      const q = lod ? p : add(p, [(r() - .5) * L * .3, (r() - .3) * L * .25, (r() - .5) * L * .3]), sz = lod ? L * 1.35 + .06 : (young ? .085 : .075) * (.75 + .5 * r()) * (s.r / .125 * .5 + .5);
      card(G, q, sz, leaf, crownN(q, cc, s.r, ry), crownAO(q, cc, s.r, ry, s.base), r, lod ? .2 : .6);
    }
  }
  const top = axis(1); for (let j = 0; j < (lod ? 1 : 5); j++) { const q = add(top, [(r() - .5) * s.r * .5, -r() * .05, (r() - .5) * s.r * .5]); card(G, q, lod ? s.r * 1.3 : .06, leaf, crownN(q, cc, s.r, ry), 1, r); }
  return G.build();
}
function broad(s, lod) {
  const G = new Geo(), r = rng(s.seed * 7 + lod), fork = Math.max(.05, s.base * .82), cc = [0, s.base + (1 - s.base) * .5, 0], ry = (1 - s.base) * .5, leaf = cellRect(s.leaf);
  const tp = [], tr = []; for (let i = 0; i <= 4; i++) { const y = fork * i / 4; tp.push([Math.sin(y * 9 + s.seed) * .006, y, Math.cos(y * 7) * .006]); tr.push(s.trunk * (1 - .3 * i / 4) * (i === 0 ? 1.2 : 1)); }
  tube(G, tp, tr, lod ? 5 : 9, BARK[s.bark], s.trunk);
  const st = tp[4];
  for (let i = 0; i < s.nb; i++) {
    const a = i / s.nb * 6.283 + r() * .8, tgt = [Math.cos(a) * s.r * (.45 + .3 * r()), cc[1] + ry * (.1 + .5 * r()), Math.sin(a) * s.r * (.45 + .3 * r())], mid = add(add(st, sub(tgt, st), .5), [0, ry * .15, 0]);
    tube(G, [st, mid, tgt], [s.trunk * .6, s.trunk * .4, s.trunk * .15], lod ? 3 : 5, BARK[s.bark], s.trunk);
  }
  const N = lod ? Math.round(s.cards * .16) : s.cards, sz0 = lod ? .2 : (s.leaf === 6 ? .085 : s.leaf === 7 ? .1 : .075);
  for (let i = 0; i < N; i++) {
    let d = nrm([r() * 2 - 1, r() * 2 - 1, r() * 2 - 1]); const u = Math.pow(r(), .35);
    let p = [cc[0] + d[0] * u * s.r, cc[1] + d[1] * u * ry, cc[2] + d[2] * u * s.r];
    if (s.leaf === 7) { const tier = Math.floor(r() * 3); p[1] = s.base + (1 - s.base) * (tier + .45) / 3 + (r() - .5) * .14; const w = s.r * (1 - tier * .22) * Math.sqrt(r()), a = r() * 6.283; p[0] = Math.cos(a) * w; p[2] = Math.sin(a) * w; }
    const rr = crownAt(s, p[1]); if (Math.hypot(p[0], p[2]) > rr * 1.05 && s.leaf !== 7) { const k = rr / Math.hypot(p[0], p[2]); p[0] *= k; p[2] *= k; }
    card(G, p, sz0 * (.75 + .5 * r()) * (s.r / .22), leaf, crownN(p, cc, s.r, ry), crownAO(p, cc, s.r, ry, s.base), r, s.leaf === 7 ? 1.2 : .7);
  }
  return G.build();
}

// ---- shaders
// linear light (AMB, SUNL from world.js FOG); sh: live shadow on this point. Leaves let some light through from behind.
const LIGHT = `vec3 treeLit(vec3 a,vec3 N,float k,float leaf,vec3 V,float sh){ float d=dot(N,uSun); float w=mix(max(d,0.),max((d+.45)/1.45,0.),leaf)*(1.-sh*.85);
 return a*k*k*(AMB*1.25+SUNL*.9*w)+a*leaf*SUNL*.4*(1.-sh)*pow(max(dot(V,uSun),0.),4.); }`;
const meshVS = `attribute vec4 aR; attribute vec3 aX; attribute vec4 iP; attribute vec4 iQ; uniform float uTime; uniform vec2 uWind;
varying vec2 vU; varying vec4 vR; varying vec3 vN,vP; varying float vAO,vLeaf,vT,vD;
void main(){ float h=iP.w,c=cos(iQ.x),s=sin(iQ.x); vec3 q=position; q.xz*=iQ.y; vec3 p=vec3(c*q.x+s*q.z,q.y,-s*q.x+c*q.z)*h;
 vN=vec3(c*normal.x+s*normal.z,normal.y,-s*normal.x+c*normal.z); float wm=length(uWind); vec2 wd=wm>.01?uWind/wm:vec2(1.,0.); float ph=iQ.w*6.2832;
 float g=sin(uTime*(.7+.04*wm)+ph)*.5+sin(uTime*1.9+ph*1.3)*.22+.4; p.xz+=wd*aX.x*h*(.002+.0009*wm)*g;
 vLeaf=1.-aX.z; p+=vN*vLeaf*aX.x*sin(uTime*(5.+.3*wm)+dot(position,vec3(31.,17.,23.))*20.+ph)*.0011*h*(1.+.12*wm);
 vec3 w=iP.xyz+p; vP=w; vD=length(w-cameraPosition); vU=uv; vR=aR; vAO=aX.y; vT=iQ.z; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
const meshFS = (fog, out) => `precision highp float; ${fog} ${LIGHT} uniform sampler2D tT; uniform vec4 uF; uniform float uBake;
varying vec2 vU; varying vec4 vR; varying vec3 vN,vP; varying float vAO,vLeaf,vT,vD;
void main(){ vec4 t; if(vLeaf<.5){ vec2 g=vU; t=textureGrad(tT,vR.xy+fract(g)*vR.zw,dFdx(g)*vR.zw,dFdy(g)*vR.zw); t.a=1.; } else t=texture2D(tT,vU,-.5);
 vec3 N=normalize(vN); if(vLeaf<.5&&!gl_FrontFacing) N=-N; float k=mix(.5,1.08,vAO);
 if(uBake>.5){ if(t.a<.5) discard; gl_FragColor=uBake>2.5?vec4(1.):uBake>1.5?vec4(N*.5+.5,1.):vec4(t.rgb*k*k,1.); return; }   // 1 albedo, 2 normal, 3 shadow depth
 float a=t.a*(1.+min(vD*.002,.6)); a=(a-.5)/max(fwidth(a),.05)+.5; a*=smoothstep(uF.x,uF.y,vD)*(1.-smoothstep(uF.z,uF.w,vD))*smoothstep(2.5,7.,vD); if(a<.02)discard;
 vec3 V=normalize(vP-cameraPosition); float lw,ls=liveSh(vP+N*.25,.35*uShP.z,lw); vec3 c=treeLit(t.rgb*(.9+.2*vT),N,k,vLeaf,V,ls*lw*.8); gl_FragColor=vec4(fogged(c,vD,V),clamp(a,0.,1.));${out}}`;
const impVS = `attribute vec4 iP; attribute vec4 iQ; attribute vec3 iS; uniform float uTime; uniform vec2 uWind;
varying vec2 vU0,vU1; varying float vK,vD,vT,vRo; varying vec3 vP;
void main(){ vec2 tc=cameraPosition.xz-iP.xz; float A=atan(tc.x,tc.y); vec3 rt=vec3(cos(A),0.,-sin(A)); float h=iP.w;
 vec3 p=iP.xyz+rt*position.x*2.*iS.y*(1.+${E})*iQ.y*h+vec3(0.,(position.y*(1.+2.*${E})-${E})*iS.z*h,0.); float wm=length(uWind); vec2 wd=wm>.01?uWind/wm:vec2(1.,0.);
 p.xz+=wd*position.y*position.y*h*(.002+.0009*wm)*(sin(uTime*.7+iQ.w*6.28)*.5+.4);
 float f=mod((A-iQ.x)/6.28318*${ANG}.+${ANG * 4}.,${ANG}.); float i0=floor(f); vK=f-i0; float i1=mod(i0+1.,${ANG}.);
 vec2 cu=vec2(position.x+.5,position.y); vU0=(vec2(i0,iS.x)+cu)/vec2(${ANG}.,${NS}.); vU1=(vec2(i1,iS.x)+cu)/vec2(${ANG}.,${NS}.);
 vRo=iQ.x; vT=iQ.z; vP=p; vD=length(p-cameraPosition); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const impFS = (fog, out) => `precision highp float; ${fog} ${LIGHT} uniform sampler2D tA,tN; uniform vec4 uF; varying vec2 vU0,vU1; varying float vK,vD,vT,vRo; varying vec3 vP;
void main(){ vec4 a0=texture2D(tA,vU0),a1=texture2D(tA,vU1); float al=mix(a0.a,a1.a,vK); vec3 col=(a0.rgb*a0.a*(1.-vK)+a1.rgb*a1.a*vK)/max(al,.001);
 vec3 n=mix(texture2D(tN,vU0).xyz,texture2D(tN,vU1).xyz,vK)*2.-1.; float c=cos(vRo),s=sin(vRo); vec3 N=normalize(vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z)+1e-4);
 float a=al*(1.+min(vD*.0016,.8)); a=(a-.5)/max(fwidth(a),.05)+.5; a*=smoothstep(uF.x,uF.y,vD); if(a<.02)discard;
 vec3 V=normalize(vP-cameraPosition); vec3 cc=treeLit(col*(.9+.2*vT),N,1.,.85,V,0.); gl_FragColor=vec4(fogged(cc,vD,V),clamp(a,0.,1.));${out}}`;

// ---- the forest
export function makeTrees(list, com, FOG, OUT) {
  const tA = atlas(), blend = { side: T.DoubleSide, alphaToCoverage: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.ZeroFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };
  const wind = { uWind: com.uWind };
  const mat = f => new T.ShaderMaterial({ vertexShader: meshVS, fragmentShader: meshFS(FOG, OUT), uniforms: { ...com, ...wind, tT: { value: tA }, uF: { value: new T.Vector4(...f) }, uBake: { value: 0 } }, ...blend });
  const m0 = mat([-1, 0, R0 - M, R0 + M]), m1 = mat([R0 - M, R0 + M, R1 - M, R1 + M]);
  const geo = [0, 1].map(l => SPECIES.map(s => (s.pine ? pine : broad)(s, l)));
  const ext = SPECIES.map((s, i) => { const p = geo[0][i].attributes.position.array; let w = 0, t = 0; for (let k = 0; k < p.length; k += 3) { w = Math.max(w, Math.hypot(p[k], p[k + 2])); t = Math.max(t, p[k + 1]); } return [w * 1.03, t * 1.02]; });
  for (const t of list) { t.rot = hash(t.x, t.z, 1) * 6.283; t.w = .88 + .24 * hash(t.x, t.z, 2); t.tint = hash(t.x, t.z, 3); t.ph = hash(t.x, t.z, 4); }
  const count = SPECIES.map((_, i) => list.filter(t => t.t === i).length), group = new T.Group(), sets = [];
  for (let l = 0; l < 2; l++) for (let i = 0; i < NS; i++) {
    const cap = Math.max(1, Math.min(count[i], l ? 1400 : 360)), g = new T.InstancedBufferGeometry(), b = geo[l][i];
    for (const k in b.attributes) g.setAttribute(k, b.attributes[k]); g.setIndex(b.index);
    const iP = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4), iQ = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); iP.setUsage(T.DynamicDrawUsage); iQ.setUsage(T.DynamicDrawUsage);
    g.setAttribute('iP', iP); g.setAttribute('iQ', iQ); g.instanceCount = 0; const m = new T.Mesh(g, l ? m1 : m0); m.frustumCulled = false; m.layers.enable(2); group.add(m); sets.push({ l, i, cap, g, iP, iQ, tris: b.index.count / 3 });
  }
  // baked pictures beyond R1
  const rtA = new T.WebGLRenderTarget(CW * ANG, CH * NS, { colorSpace: T.SRGBColorSpace, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: true });
  const rtN = new T.WebGLRenderTarget(CW * ANG / 2, CH * NS / 2, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: true });
  const ig = new T.InstancedBufferGeometry(); ig.setAttribute('position', new T.BufferAttribute(new Float32Array([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0]), 3)); ig.setIndex([0, 1, 2, 0, 2, 3]);
  const nT = list.length, jP = new T.InstancedBufferAttribute(new Float32Array(nT * 4), 4), jQ = new T.InstancedBufferAttribute(new Float32Array(nT * 4), 4), jS = new T.InstancedBufferAttribute(new Float32Array(nT * 3), 3);
  ig.setAttribute('iP', jP); ig.setAttribute('iQ', jQ); ig.setAttribute('iS', jS); ig.instanceCount = 0;
  const im = new T.Mesh(ig, new T.ShaderMaterial({ vertexShader: impVS, fragmentShader: impFS(FOG, OUT), uniforms: { ...com, ...wind, tA: { value: rtA.texture }, tN: { value: rtN.texture }, uF: { value: new T.Vector4(R1 - M, R1 + M, 0, 0) } }, ...blend }));
  im.frustumCulled = false; im.visible = false; group.add(im);

  function bake(renderer) {
    const sc = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, 0, .1, 10), bm = mat([-1, 0, 1e9, 1e9]); bm.alphaToCoverage = false; bm.blending = T.NoBlending; bm.uniforms.uBake.value = 1;
    const mesh = new T.Mesh(geo[0][0], bm); sc.add(mesh); const was = renderer.getRenderTarget(), ac = renderer.autoClear, cc = renderer.getClearColor(new T.Color()), ca = renderer.getClearAlpha(); renderer.autoClear = false;
    for (const [rt, mode, k] of [[rtA, 1, 1], [rtN, 2, .5]]) {
      renderer.setRenderTarget(rt); renderer.setClearColor(mode === 1 ? new T.Color().setRGB(.2, .3, .13, T.SRGBColorSpace) : new T.Color(.5, .75, .5), 0); renderer.clear(); bm.uniforms.uBake.value = mode;
      for (let i = 0; i < NS; i++) {
        const one = new T.InstancedBufferGeometry(), b = geo[0][i]; for (const k in b.attributes) one.setAttribute(k, b.attributes[k]); one.setIndex(b.index);
        one.setAttribute('iP', new T.InstancedBufferAttribute(new Float32Array([0, 0, 0, 1]), 4)); one.setAttribute('iQ', new T.InstancedBufferAttribute(new Float32Array([0, 1, .5, 0]), 4)); one.instanceCount = 1;
        mesh.geometry = one; mesh.frustumCulled = false; const [hw, top] = ext[i]; cam.left = -hw * (1 + E); cam.right = hw * (1 + E); cam.top = top * (1 + E); cam.bottom = -top * E; cam.updateProjectionMatrix();
        for (let a = 0; a < ANG; a++) { const th = a / ANG * 6.2832; cam.position.set(Math.sin(th) * 4, 0, Math.cos(th) * 4); cam.lookAt(0, 0, 0); rt.viewport.set(a * CW * k, i * CH * k, CW * k, CH * k); rt.scissor.copy(rt.viewport); rt.scissorTest = true; renderer.setRenderTarget(rt); renderer.render(sc, cam); }
      }
      rt.scissorTest = false;
    }
    renderer.setRenderTarget(was); renderer.autoClear = ac; renderer.setClearColor(cc, ca); bm.dispose(); im.visible = true;
  }

  const last = new T.Vector3(1e9, 0, 0); let b0 = [], b1 = [];
  function rebucket(c) {
    last.copy(c); b0 = []; b1 = []; let n = 0;
    for (const t of list) {
      const d = Math.hypot(t.x - c.x, t.z - c.z); if (d < R0 + M) b0.push(t); if (d > R0 - M && d < R1 + M) b1.push(t);
      if (d > R1 - M) { jP.setXYZW(n, t.x, t.y, t.z, t.h); jQ.setXYZW(n, t.rot, t.w, t.tint, t.ph); jS.setXYZ(n, t.t, ext[t.t][0], ext[t.t][1]); n++; }
    }
    ig.instanceCount = n; jP.needsUpdate = jQ.needsUpdate = jS.needsUpdate = true;
  }
  const fr = new T.Frustum(), pm = new T.Matrix4(), sph = new T.Sphere(), lp = new T.Vector3();
  // cam: a camera to cull against, or a point (everything around it, for the reflection capture). at: for the sun's view
  // in the shadow pass, the player's camera position, which picks each tree's level; each tree is then drawn once.
  function view(cam, force, at) {
    const c = at || (cam.isCamera ? cam.position : cam); if (force || last.distanceToSquared(c) > 9) rebucket(c);
    if (cam.isCamera) fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const s of sets) s.n = 0; let tris = 0;
    for (let l = 0; l < 2; l++) for (const t of l ? b1 : b0) {
      if (at && (Math.hypot(t.x - c.x, t.z - c.z) < R0) !== !l) continue;
      if (cam.isCamera) { sph.center.set(t.x, t.y + t.h * .55, t.z); sph.radius = t.h * .62; if (!fr.intersectsSphere(sph)) continue; }
      const s = sets[l * NS + t.t]; if (s.n >= s.cap) continue; s.iP.setXYZW(s.n, t.x, t.y, t.z, t.h); s.iQ.setXYZW(s.n, t.rot, t.w, t.tint, t.ph); s.n++;
    }
    for (const s of sets) { s.g.instanceCount = s.n; s.iP.needsUpdate = s.iQ.needsUpdate = true; tris += s.n * s.tris; }
    if (!at) view.tris = tris + ig.instanceCount * 2; else view.shTris = tris; lp.copy(c);
  }
  const shadow = on => { m0.uniforms.uBake.value = m1.uniforms.uBake.value = on ? 3 : 0; };
  return { group, bake, view, shadow, debug: { tA, rtA, rtN, sets, im }, tris: SPECIES.map((_, i) => [geo[0][i].index.count / 3, geo[1][i].index.count / 3]) };
}
