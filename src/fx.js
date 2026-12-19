// Splashes (PLAN.md Phase 3 items 4 and 5): sand thrown up by a bunker shot or a landing, spray where a ball hits water.
// One small particle cloud, stepped on the game clock, drawn as soft points.
import * as T from 'three';

const N = 400;
export function makeFx(scene, OUT) {
  const P = new Float32Array(N * 3), C = new Float32Array(N * 4), V = new Float32Array(N * 3), L = new Float32Array(N), S = new Float32Array(N);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('col', new T.BufferAttribute(C, 4).setUsage(T.DynamicDrawUsage)); g.setAttribute('sz', new T.BufferAttribute(S, 1).setUsage(T.DynamicDrawUsage));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uScale: { value: 400 } },
    vertexShader: `attribute vec4 col; attribute float sz; uniform float uScale; varying vec4 vC; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vC=col; gl_PointSize=max(1.5,sz*uScale/-mv.z); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `precision mediump float; varying vec4 vC; void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard; gl_FragColor=vec4(vC.rgb,vC.a*smoothstep(.5,.2,d));${OUT}}` });
  const pts = new T.Points(g, m); pts.frustumCulled = false; scene.add(pts); let n = 0, live = 0;
  const lin = c => c.map(v => v ** 2.2 * 1.6);
  const KIND = { sand: { c: lin([.9, .87, .8]), up: 3.2, out: 1.6, sz: [.025, .07], life: 1.1, g: 9.8 }, water: { c: lin([.85, .92, 1]), up: 4.5, out: 1.1, sz: [.02, .06], life: .9, g: 9.8 } };
  function burst(x, y, z, kind, count = 120, dx = 0, dz = 0) {
    const k = KIND[kind];
    for (let i = 0; i < count; i++) {
      const j = n++ % N, a = Math.random() * 6.283, r = Math.random() * k.out;
      P.set([x + (Math.random() - .5) * .15, y + .02, z + (Math.random() - .5) * .15], j * 3);
      V.set([Math.cos(a) * r + dx * (.4 + Math.random()), k.up * (.4 + Math.random() * .8), Math.sin(a) * r + dz * (.4 + Math.random())], j * 3);
      C.set([...k.c, .95], j * 4); S[j] = k.sz[0] + Math.random() * (k.sz[1] - k.sz[0]); L[j] = k.life * (.6 + Math.random() * .6);
    }
    live = Math.min(N, live + count); pts.visible = true;
  }
  function step(dt, ground, px) {
    if (!live) return; let any = 0; m.uniforms.uScale.value = px;
    for (let j = 0; j < N; j++) {
      if (L[j] <= 0) { C[j * 4 + 3] = 0; continue; } any = 1; L[j] -= dt; V[j * 3 + 1] -= 9.8 * dt; const f = Math.exp(-dt * 1.6); V[j * 3] *= f; V[j * 3 + 2] *= f;
      P[j * 3] += V[j * 3] * dt; P[j * 3 + 1] += V[j * 3 + 1] * dt; P[j * 3 + 2] += V[j * 3 + 2] * dt;
      const h = ground(P[j * 3], P[j * 3 + 2]); if (P[j * 3 + 1] < h) { P[j * 3 + 1] = h; V[j * 3] = V[j * 3 + 1] = V[j * 3 + 2] = 0; L[j] = Math.min(L[j], .25); }
      C[j * 4 + 3] = Math.min(.95, L[j] * 3);
    }
    if (!any) { live = 0; pts.visible = false; } for (const k of ['position', 'col', 'sz']) g.attributes[k].needsUpdate = true;
  }
  pts.visible = false;
  return { burst, step };
}
