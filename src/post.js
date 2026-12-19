// Phase 3 item 10: the finish. The scene is drawn into a multisampled half-float target (smooth edges, and
// trees keep their alpha-to-coverage outlines), then one full-screen pass adds a soft glow around the brightest
// light (bloom), blurs the background on close-ups, and applies the film curve and sRGB through OUT.
// Quality 'high' runs the glow and blur at quarter size; 'balanced' skips them and keeps only the smooth edges.
import * as T from 'three';

// Can this browser draw into half-float targets? Probed on a throwaway canvas, because the main canvas's
// antialias setting has to be chosen before its context exists.
export function postOK() {
  try {
    const g = document.createElement('canvas').getContext('webgl2');
    const ok = !!g && !!(g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float'));
    g?.getExtension('WEBGL_lose_context')?.loseContext(); return ok;
  } catch (e) { return false; }
}

const VS = `varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }`;

export function makePost(renderer, OUT) {
  const half = { type: T.HalfFloatType, format: T.RGBAFormat, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter };
  const main = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
  main.depthTexture = new T.DepthTexture(4, 4); main.depthTexture.type = T.UnsignedIntType;
  const q = [0, 1, 2, 3].map(() => new T.WebGLRenderTarget(4, 4, half));   // quarter size: bloom a/b, background blur a/b
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), sc = new T.Scene(), oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; sc.add(quad);
  const px = new T.Vector2(1, 1);
  // 4-tap box down to quarter size; for the glow only light above the knee passes (soft threshold)
  const down = new T.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { tC: { value: null }, uPx: { value: px }, uTh: { value: 1 } },
    fragmentShader: `precision highp float; varying vec2 vU; uniform sampler2D tC; uniform vec2 uPx; uniform float uTh;
void main(){ vec3 c=(texture2D(tC,vU+uPx*vec2(-1,-1)).rgb+texture2D(tC,vU+uPx*vec2(1,-1)).rgb+texture2D(tC,vU+uPx*vec2(-1,1)).rgb+texture2D(tC,vU+uPx*vec2(1,1)).rgb)*.25;
 c=min(c,vec3(24.)); if(uTh>0.){ float l=max(c.r,max(c.g,c.b)), k=uTh*.5, s=clamp(l-uTh+k,0.,2.*k); s=s*s/(4.*k+1e-4); c*=max(s,l-uTh)/max(l,1e-4); }
 gl_FragColor=vec4(c,1.); }` });
  // 9-tap separable Gaussian using linear filtering (5 fetches)
  const blur = new T.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { tC: { value: null }, uD: { value: new T.Vector2() } },
    fragmentShader: `precision highp float; varying vec2 vU; uniform sampler2D tC; uniform vec2 uD;
void main(){ vec3 c=texture2D(tC,vU).rgb*.227; c+=(texture2D(tC,vU+uD*1.385).rgb+texture2D(tC,vU-uD*1.385).rgb)*.316; c+=(texture2D(tC,vU+uD*3.231).rgb+texture2D(tC,vU-uD*3.231).rgb)*.070; gl_FragColor=vec4(c,1.); }` });
  const comp = new T.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false,
    uniforms: { tC: { value: main.texture }, tD: { value: main.depthTexture }, tB: { value: q[0].texture }, tF: { value: q[2].texture }, uBloom: { value: 0 }, uDof: { value: 0 }, uFoc: { value: 10 }, uNF: { value: new T.Vector2(.1, 1000) } },
    fragmentShader: `precision highp float; varying vec2 vU; uniform sampler2D tC,tD,tB,tF; uniform float uBloom,uDof,uFoc; uniform vec2 uNF;
void main(){ vec3 c=texture2D(tC,vU).rgb;
 if(uDof>0.){ float d=texture2D(tD,vU).r, z=uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));   // eye distance
  float k=uDof*smoothstep(uFoc*1.8,uFoc*6.,z); c=mix(c,texture2D(tF,vU).rgb,k); }   // only what lies well behind the subject blurs
 if(uBloom>0.) c+=texture2D(tB,vU).rgb*uBloom;
 gl_FragColor=vec4(c,1.);${OUT}}` });
  let w = 0, h = 0, quality = 'high';
  const P = {
    get quality() { return quality; }, set quality(v) { quality = v; },
    bloom: .4, threshold: .9, dof: 0, focus: 10,
    size(W, H) { if (W === w && H === h) return; w = W; h = H; main.setSize(w, h); const qw = Math.max(1, w >> 2), qh = Math.max(1, h >> 2); q.forEach(t => t.setSize(qw, qh)); },
    // memory of the targets in MB (multisampled colour and depth, the resolved copies, the quarter-size targets)
    mb() { return (w * h * (8 * 4 + 4 * 4 + 8 + 4) + (w >> 2) * (h >> 2) * 8 * 4) / 1048576; },
    render(scene, cam) {
      const r = renderer; r.getDrawingBufferSize(px); P.size(px.x, px.y);
      r.setRenderTarget(main); r.render(scene, cam);
      const fx = quality === 'high', pass = (m, to) => { quad.material = m; r.setRenderTarget(to); r.render(sc, oc); };
      const glow = fx && P.bloom > 0, dof = fx && P.dof > 0;
      const chain = (src, a, b, th) => { px.set(1 / w, 1 / h); down.uniforms.tC.value = src; down.uniforms.uTh.value = th; pass(down, a);
        blur.uniforms.tC.value = a.texture; blur.uniforms.uD.value.set(1 / a.width, 0); pass(blur, b);
        blur.uniforms.tC.value = b.texture; blur.uniforms.uD.value.set(0, 1 / a.height); pass(blur, a); };
      if (glow) chain(main.texture, q[0], q[1], P.threshold);
      if (dof) chain(main.texture, q[2], q[3], 0);
      const u = comp.uniforms; u.uBloom.value = glow ? P.bloom : 0; u.uDof.value = dof ? P.dof : 0; u.uFoc.value = P.focus; u.uNF.value.set(cam.near, cam.far);
      pass(comp, null);
    },
    dispose() { main.dispose(); main.depthTexture.dispose(); q.forEach(t => t.dispose()); },
  };
  return P;
}
