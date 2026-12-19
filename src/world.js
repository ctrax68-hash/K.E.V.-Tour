// World: terrain, surfaces, trees, water, sky, props. Light is worked out on linear values, then film-style tone mapped
// to the screen (PLAN.md Phase 3 item 2). Surface colours are still chosen in sRGB, as a painter would, and decoded first.
import * as T from 'three';
import { makeTrees } from './trees.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const W = { half: 704, N: 1024, M: 2048 };
const C = (W.half * 2) / W.N, Q = (W.half * 2) / W.M;
let HT, GX, GZ, SF = {};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

async function bitmap(url, tick) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
  const b = await r.blob(); tick(b.size);
  try { return await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }
  catch (e) { const i = new Image(); i.src = URL.createObjectURL(b); await i.decode(); return i; }
}
function pixels(img) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
  return x.getImageData(0, 0, c.width, c.height).data;
}
// The terrain files hold measurements, so they are unpacked byte for byte. Reading them back through a
// canvas can change values slightly in browsers that guard against fingerprinting.
async function data(url, tick) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); const buf = await r.arrayBuffer(); tick(buf.byteLength);
  if (typeof DecompressionStream === 'undefined') { const i = new Image(); i.src = URL.createObjectURL(new Blob([buf], { type: 'image/png' })); await i.decode(); return { w: i.width, h: i.height, d: pixels(i) }; }
  const v = new DataView(buf), parts = []; let w = 0, h = 0; for (let o = 8; o < buf.byteLength;) { const n = v.getUint32(o), t = v.getUint32(o + 4); if (t === 0x49484452) { w = v.getUint32(o + 8); h = v.getUint32(o + 12); } else if (t === 0x49444154) parts.push(new Uint8Array(buf, o + 8, n)); o += n + 12; }
  const raw = new Uint8Array(await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), S = w * 3, d = new Uint8Array(w * h * 4); let cur = new Uint8Array(S), up = new Uint8Array(S), p = 0, q = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[p++]; for (let x = 0; x < S; x++) { const a = x > 2 ? cur[x - 3] : 0, b = up[x]; let k = 0; if (f === 1) k = a; else if (f === 2) k = b; else if (f === 3) k = (a + b) >> 1; else if (f === 4) { const c = x > 2 ? up[x - 3] : 0, e = a + b - c, A = Math.abs(e - a), B = Math.abs(e - b), D = Math.abs(e - c); k = A <= B && A <= D ? a : B <= D ? b : c; } cur[x] = raw[p++] + k; }
    for (let x = 0; x < S; x += 3) { d[q++] = cur[x]; d[q++] = cur[x + 1]; d[q++] = cur[x + 2]; d[q++] = 255; } const t = up; up = cur; cur = t;
  }
  return { w, h, d };
}
function dtex(i, aniso) { const t = new T.DataTexture(i.d instanceof Uint8Array ? i.d : new Uint8Array(i.d.buffer), i.w, i.h, T.RGBAFormat); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t; }
function tex(img, o = {}) {
  const t = new T.Texture(img); t.flipY = false; t.generateMipmaps = o.mip !== false;
  t.minFilter = o.mip === false ? T.LinearFilter : T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter;
  t.anisotropy = o.aniso || 4; if (o.wrap) t.wrapS = t.wrapT = T.RepeatWrapping; t.needsUpdate = true; return t;
}

// ---------- sampling used by both the mesh and the physics
export function hAt(x, z) {
  const N = W.N; let u = clamp((x + W.half) / C - .5, 0, N - 1.001), v = clamp((z + W.half) / C - .5, 0, N - 1.001);
  const i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * N + i;
  const a = HT[k], b = HT[k + 1], c = HT[k + N], d = HT[k + N + 1];
  return f + g < 1 ? a + (b - a) * f + (c - a) * g : d + (c - d) * (1 - f) + (b - d) * (1 - g);
}
function bil(A, x, z, N, s) {
  let u = clamp((x + W.half) / s - .5, 0, N - 1.001), v = clamp((z + W.half) / s - .5, 0, N - 1.001);
  const i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * N + i;
  return (A[k] * (1 - f) + A[k + 1] * f) * (1 - g) + (A[k + N] * (1 - f) + A[k + N + 1] * f) * g;
}
export const grad = (x, z) => [bil(GX, x, z, W.N, C), bil(GZ, x, z, W.N, C)];
export const sd = (n, x, z) => (bil(SF[n], x, z, W.M, Q) - 127.5) / 127.5 * 8;
export function lie(x, z) {
  if (sd('water', x, z) > 0) return 'water'; if (sd('bunk', x, z) > .1) return 'bunker';
  const g = sd('green', x, z); if (g > 0) return 'green'; if (g > -.9) return 'collar'; if (sd('fair', x, z) > 0) return 'fairway';
  return sd('wood', x, z) > 1 || bil(SF.bed, x, z, W.M, Q) > 128 ? 'straw' : 'rough';   // pine straw under the trees and the azalea beds
}

// ---------- shaders
// Shared by every lit shader: sky light AMB and sun light SUNL (linear), PRE for things that are not lit (sky, water,
// markings), the fog, and the live shadow map (tSh, drawn each frame round the player; uShP: on, texel, 1/depth range).
export const FOG = `uniform vec3 uFog,uSun,uAmb,uSunL,uSkyH,uSkyZ; uniform float uTime,uFogK; uniform highp sampler2D tSh; uniform mat4 uShM; uniform vec4 uShP;
#define AMB uAmb
#define SUNL uSunL
const float PRE=1.75;
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
vec3 fogged(vec3 c,float d,vec3 v){float f=1.-exp(-pow(d*.00115*uFogK,1.35)); float s=pow(max(dot(v,uSun),0.),6.); return mix(c,uFog+vec3(.10,.05,.0)*s,f*.78);}
float liveSh(vec3 p,float b,out float w){ w=0.; if(uShP.x<.5) return 0.; vec3 s=(uShM*vec4(p,1.)).xyz*.5+.5; vec2 e=min(s.xy,1.-s.xy); w=smoothstep(0.,.1,min(e.x,e.y))*step(s.z,1.); if(w<=0.) return 0.;
 // 3 x 3 texel box, weighted between texels so the edge is smooth even close up (16 taps)
 float z=s.z-b,o=0.,t=uShP.y; vec2 tc=s.xy/t-.5,f=fract(tc),bs=(floor(tc)+.5)*t;
 for(int i=-1;i<3;i++){ float wx=i==-1?1.-f.x:i==2?f.x:1.; for(int j=-1;j<3;j++){ float wy=j==-1?1.-f.y:j==2?f.y:1.; o+=wx*wy*step(texture2D(tSh,bs+vec2(i,j)*t).r,z); } } return o/9.; }`;
export const OUT = `
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;

const groundVS = `varying vec3 vP; void main(){vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
const groundFS = `precision highp float; varying vec3 vP; ${FOG}
uniform sampler2D tA,tB,tS,tN,tR; uniform samplerCube tC; uniform float uCube,uGrid,uPR,uHn; uniform vec4 uAim,uBall; uniform vec3 uPin; uniform vec2 uHp[6]; uniform vec4 uRing; uniform vec2 uBr[3];
const float H=704.;
float dec(float v){return (v*255.-127.5)/127.5*8.;}
void main(){
 vec2 uv=(vP.xz+H)/(2.*H); float dist=length(cameraPosition-vP); vec3 V=(vP-cameraPosition)/dist;
 vec4 A=texture2D(tA,uv),B=texture2D(tB,uv);
 vec3 N=normalize(texture2D(tN,uv).xyz*2.-1.);
 vec4 n0=texture2D(tR,vP.xz*.9),n1=texture2D(tR,vP.xz*.11),n2=texture2D(tR,vP.xz*.013+.3),n3=texture2D(tR,vP.xz*.031+.7);
 float near=exp(-dist*.05), mid=exp(-dist*.012);
 float wob=(n1.r-.5)*.5+(n0.r-.5)*.25*near;
 float fair=dec(A.r)+wob*.5, gre=dec(A.g)+wob*.12, bun=dec(A.b)+(n1.r-.5)*.45+(n0.r-.5)*.06*near, wat=dec(B.r)+wob*.35, wood=dec(B.g)+(n1.g-.5)*3.;
 #define E(s) smoothstep(-.06-fwidth(s),.06+fwidth(s),s)
 float kF=E(fair),kG=E(gre),kB=E(bun),kW=E(wat),kP=smoothstep(-.5,2.2,wood);
 float big=(n2.g-.5)+(n3.g-.5)*.6;
 // rough clumps, a second cut round the fairway, the fairway, a tighter approach and collar cut, the green
 vec3 rough=vec3(.215,.385,.118)*(1.+big*.32+(n0.r-.5)*.85*near+(n1.r-.5)*.38*mid+(n0.g-.5)*.3*near);
 vec3 cut2=vec3(.27,.46,.145)*(1.+big*.22+(n0.r-.5)*.55*near+(n1.r-.5)*.2*mid);
 vec3 fw=vec3(.315,.515,.165)*(1.+big*.18+(n0.r-.5)*.30*near+(n1.r-.5)*.12*mid);
 vec3 gr=vec3(.395,.605,.235)*(1.+big*.08+(n0.r-.5)*.10*near);
 // mowing: fairways are mown from the green toward the tee, so the grain leans toward the tee. Looking against it (from the
 // tee) the grass reads darker, with it lighter. Each pass of the mower differs a little. Shown along the hole being played.
 vec2 md=vec2(1.,0.); float mdd=1e9; for(int i=0;i<5;i++){ if(float(i)>=uHn-1.) break; vec2 a=uHp[i],ab=uHp[i+1]-a; float t=clamp(dot(vP.xz-a,ab)/dot(ab,ab),0.,1.); float d=length(vP.xz-a-ab*t); if(d<mdd){mdd=d; md=normalize(ab);} }
 float mw=smoothstep(90.,50.,mdd), pass=dot(vP.xz,vec2(-md.y,md.x))/4.4, pid=floor(pass), pe=abs(fract(pass)-.5);
 float sheen=dot(normalize(V.xz+1e-5),-md), pv=fract(sin(pid*91.7)*437.6)-.5;
 fw*=1.+mw*(.2*sheen+.05*pv+.03*smoothstep(.47,.5,pe)*near);
 float app=smoothstep(42.,28.,length(vP.xz-uPin.xz)); fw=mix(fw,vec3(.335,.545,.175)*(1.+big*.1+(n0.r-.5)*.16*near)*(1.+mw*.09*sheen),app);
 vec3 col=vec3(.36,.565,.20)*(1.+big*.1+(n0.r-.5)*.14*near);
 vec3 straw=mix(vec3(.50,.335,.205),vec3(.345,.215,.13),n1.b)*(1.+(n0.b-.5)*.9*near+big*.3);
 float k2=smoothstep(-2.6,-2.1,fair+wob*.3)*(1.-kF);
 kP=max(kP,smoothstep(.35,.6,B.b+(n1.g-.5)*.25)*(1.-kF));
 vec3 c=mix(rough,straw,kP*(1.-kF)); c=mix(c,cut2,k2*(1.-kP)); c=mix(c,fw,kF);
 float kC=smoothstep(-1.05,-.8,gre)*(1.-kG); c=mix(c,col,kC); c*=1.-.07*smoothstep(-.2,-.02,gre)*(1.-kG); c=mix(c,gr,kG);
 // bunker: lip then sand
 // bunkers: turf rolls over the lip, then a short sand face, then bright white sand raked in furrows
 float lip=smoothstep(-.85,-.1,bun)*(1.-kB); c=mix(c,c*.6+vec3(.015,.025,0.),lip*.8);
 vec3 sand=vec3(.92,.905,.87)*(1.+(n0.r-.5)*.07*near+(n1.g-.5)*.04);
 if(kB>.001){
  float e=1./2048.; vec2 gb=vec2(dec(texture2D(tA,uv+vec2(e,0.)).b)-dec(texture2D(tA,uv-vec2(e,0.)).b),dec(texture2D(tA,uv+vec2(0.,e)).b)-dec(texture2D(tA,uv-vec2(0.,e)).b));
  vec2 out_=-normalize(gb+1e-5); float face=smoothstep(.55,.05,bun);
  sand=mix(sand,vec3(.74,.69,.60)*(1.+(n0.r-.5)*.15*near),face*.55);
  // the lip shades the sand below it on the side away from the sun (lip about 0.4 m high, sun 40 degrees up)
  float ls=smoothstep(.55*max(dot(out_,normalize(uSun.xz)),0.)+.02,0.,bun-.03)*step(0.,dot(out_,uSun.xz)); sand*=1.-.45*ls;
  // rake lines: furrows about 14 cm apart, their direction wandering from bunker to bunker, lit across by the sun
  float ra=(n2.g+n3.g)*3.2; vec2 rd=vec2(cos(ra),sin(ra)); float ph=dot(vP.xz,rd)*44.9+(n1.r-.5)*3.;
  float rk=near*smoothstep(.15,.9,bun); sand*=1.+rk*(.09*cos(ph)*dot(vec2(-rd.y,rd.x),normalize(uSun.xz))+.03*sin(ph));
 }
 c=mix(c,sand,kB); c=lin(c);
 float dif=max(dot(N,uSun),0.), rel=min(mix(1.,dif/max(uSun.y,.55),.95),2.);   // a low sun lights level ground less
 // tree shadow: live near the player, baked further out; woods darken from their distance inside the tree line
 float lw,ls=liveSh(vP,.10*uShP.z,lw); float tsh=mix(texture2D(tS,uv).r,ls,lw), ao=clamp((dec(B.g)+2.)/10.,0.,1.)*.35;
 float sv=(1.-tsh*.92)*(1.-ao*.8), shade=1.-sv;
 c*=AMB*(.72+.28*N.y)*(1.-ao*.5)+SUNL*rel*sv;
 // sheen when looking toward the light
 float bl=pow(max(dot(V,uSun*vec3(1,0,1)),0.),2.); c+=vec3(.012,.018,.002)*bl*sv*(1.-kB)*(1.-kW)*(kF*.6+kG);
 // banks: damp, darker grass running down to a muddy edge; dressed stone near the three bridges (extent estimated)
 float bank=smoothstep(-1.8,-.2,wat)*(1.-kW); c*=1.-.28*bank; c=mix(c,lin(vec3(.30,.25,.17))*(1.+(n0.r-.5)*.3*near),smoothstep(-.5,-.05,wat)*(1.-kW)*.7);
 float nb=1e9; for(int i=0;i<3;i++) nb=min(nb,length(vP.xz-uBr[i])); float stn=smoothstep(32.,22.,nb)*smoothstep(-.55,-.4,wat)*smoothstep(.25,.1,wat);
 if(stn>.001){ vec2 bq=vP.xz*vec2(2.6,4.2); bq.x+=floor(bq.y)*.5; vec2 bf=abs(fract(bq)-.5); float mort=smoothstep(.40,.47,max(bf.x,bf.y)); vec3 sc=lin(vec3(.58,.55,.49)*(.85+.3*fract(sin(dot(floor(bq),vec2(7.1,3.7)))*91.3)))*(1.-.45*mort);
  c=mix(c,sc*(AMB+SUNL*rel*sv),stn); }
 if(kW>.001){
  vec2 q=vP.xz; float t=uTime; vec2 r=(texture2D(tR,q*.07+vec2(t*.010,t*.006)).rg+texture2D(tR,q*.19-vec2(t*.014,t*.009)).rg-1.)*.11*smoothstep(0.,1.5,wat);
  r*=mix(.8,.12,smoothstep(15.,170.,dist));
  // rings spreading from where a ball went in
  if(uRing.w>0.){ vec2 rv=q-uRing.xy; float rr=length(rv),ra=uRing.z*1.3; float wv=sin((rr-ra)*18.)*smoothstep(.9,0.,abs(rr-ra*.8)-ra*.25)*exp(-uRing.z*.9)*uRing.w; r+=rv/max(rr,.01)*wv*.35; } vec3 wn=normalize(vec3(r.x,1.,r.y)); float nv=max(dot(-V,wn),0.02); vec3 R=reflect(V,wn); R.y=abs(R.y);
  vec3 sky=PRE*lin(mix(uSkyH,uSkyZ,smoothstep(0.,.7,R.y))); float tr=smoothstep(.20,.46,R.y+(n2.r-.5)*.16);
  vec3 re=mix(PRE*lin(vec3(.10,.16,.07)),sky,tr); if(uCube>.5) re=textureCube(tC,vec3(R.x,R.y+.015,R.z)).rgb;
  float F=.06+.94*pow(1.-nv,4.); vec3 deep=PRE*lin(mix(mix(vec3(.30,.27,.17),vec3(.16,.20,.12),smoothstep(0.,.9,wat)),vec3(.04,.085,.085),smoothstep(.9,4.,wat)));
  vec3 w=mix(deep,re,clamp(F+.12,0.,1.)); w+=SUNL*pow(max(dot(R,uSun),0.),260.)*4.*sv; w*=1.-.4*shade;
  w=mix(PRE*lin(vec3(.20,.17,.11)),w,smoothstep(0.,.45,wat)); c=mix(c,w,kW);
 }
 // ball shadow
 float bs=length(vP.xz-uBall.xy-uBall.z*vec2(.9,-.48)*1.); c*=1.-uBall.w*.6*smoothstep(uBall.z*.02+.055*max(1.,dist*.03),0.,bs);
 // putting grid
 if(uGrid>.01&&gre>-1.){ vec2 q=vP.xz; vec2 ce=floor(q)+.5; vec3 cn=texture2D(tN,(ce+H)/(2.*H)).xyz*2.-1.; vec2 gd=cn.xz; float s=length(gd)+1e-5; vec2 dir=gd/s;
  vec2 f=abs(fract(q)-.5); vec2 fw2=fwidth(q); float ln=max(smoothstep(.5-fw2.x*1.3,.5,f.x),smoothstep(.5-fw2.y*1.3,.5,f.y));
  float tt=fract(uTime*(.15+s*9.)+fract(dot(ce,vec2(.37,.71)))); vec2 bp=dir*(tt-.5)*.9; float bd=length(fract(q)-.5-bp);
  float rr=.05+max(fw2.x,fw2.y)*.6; float dot_=smoothstep(rr,rr*.55,bd)*sin(tt*3.1416); vec3 sc=mix(vec3(1.),mix(vec3(1.,.86,.1),vec3(.95,.15,.1),smoothstep(.028,.05,s)),smoothstep(.008,.028,s));
  float fd=uGrid*smoothstep(-1.,.3,gre)*smoothstep(34.,18.,length(q-uPin.xz)); c=mix(c,vec3(PRE),ln*.20*fd); c=mix(c,PRE*lin(sc),dot_*fd); }
 // cup
 float cd=length(vP.xz-uPin.xz); float cf=fwidth(cd); c=mix(c,vec3(PRE*.93),smoothstep(.068+cf,.068,cd)); c=mix(c,vec3(.002,.003,.002),smoothstep(.055+cf,.055,cd));
 // landing ring
 if(uAim.w>.01){ float ad=length(vP.xz-uAim.xy),aw=max(uAim.z*.07,fwidth(ad)*1.6); float rg=smoothstep(aw,aw*.35,abs(ad-uAim.z))+smoothstep(aw*1.5,aw*.7,ad); c=mix(c,PRE*lin(vec3(1.,.96,.55)),clamp(rg,0.,1.)*uAim.w); }
 gl_FragColor=vec4(fogged(c,dist,V),1.);${OUT}}`;

const treeVS = `attribute vec4 iP; attribute vec2 iT; uniform vec2 uCell; uniform float uAsp,uTime; varying vec2 vU; varying float vD,vR,vY; varying vec3 vP;
void main(){ float h=iP.w; vec3 b=iP.xyz; vec3 to=b-cameraPosition; vec2 r=normalize(vec2(viewMatrix[0][0],viewMatrix[2][0])+1e-5);
 float rnd=fract(sin(dot(b.xz,vec2(12.9,78.2)))*43758.5); float fl=rnd>.5?1.:-1.; float sw=sin(uTime*.9+b.x*.2+b.z*.13)*.006*h*position.y*position.y;
 vec3 p=b+vec3(r.x,0.,r.y)*(position.x*h*uAsp*fl+sw)+vec3(0.,position.y*h-.15,0.); vP=p; vD=length(to); vR=rnd; vY=position.y;
 vec2 u=vec2(position.x+.5,1.-position.y); u=mix(vec2(.006),vec2(.994),u); vU=(vec2(mod(iT.x,uCell.x),floor(iT.x/uCell.x))+u)/uCell;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const treeFS = `precision highp float; varying vec2 vU; varying float vD,vR,vY; varying vec3 vP; ${FOG} uniform sampler2D tT; uniform float uBright;
void main(){ vec4 t=texture2D(tT,vU,-.6); float a=t.a*(1.+min(vD*.0022,.9)); a=(a-.5)/max(fwidth(a),.06)+.5; a*=smoothstep(3.,9.,vD); if(a<.1)discard;
 vec3 V=normalize(vP-cameraPosition); float tw=dot(normalize(V.xz),normalize(uSun.xz)); vec3 c=t.rgb*uBright*(.84+.32*vR)*mix(1.16,.74,smoothstep(-.9,.9,tw));
 c*=mix(.62,1.08,smoothstep(0.,.75,vY)); c*=mix(vec3(1.),vec3(1.06,1.,.88),vR); float lw,ls=liveSh(vP,.25*uShP.z,lw); c=lin(c)*PRE*(1.-.55*ls*lw); gl_FragColor=vec4(fogged(c,vD,V),clamp(a,0.,1.));${OUT}}`;

// sky: colours from the light chosen (uSkyH horizon, uSkyZ overhead, sRGB), clouds lit from the sun's side with bright edges
// toward it, a distant tree line, the sun's disc
const skyFS = `precision highp float; varying vec3 vP; uniform sampler2D tR; uniform vec3 uSun,uSunL,uSkyH,uSkyZ; uniform float uTime,uCloud;
float fbm(vec2 q){ return texture2D(tR,q).g*.5+texture2D(tR,q*2.03+.31).g*.27+texture2D(tR,q*4.1+.57).g*.15+texture2D(tR,q*8.3+.11).r*.08; }
void main(){ vec3 d=normalize(vP); float y=max(d.y,0.),s=max(dot(d,uSun),0.); vec3 sc=uSunL/max(max(uSunL.r,uSunL.g),uSunL.b);
 vec3 c=mix(uSkyH,uSkyZ,pow(smoothstep(0.,.75,y),.55)); c=mix(c,uSkyH*mix(vec3(1.),sc,.35)*1.08,pow(s,3.)*.4*(1.-smoothstep(.1,.6,y)));
 vec2 q=d.xz/(d.y+.10), w=vec2(uTime*.0007,uTime*.00025); float n=fbm(q*.045+w), cv=mix(.72,.52,uCloud), dens=smoothstep(cv,cv+.17,n)*smoothstep(.0,.2,d.y);
 float nl=fbm(q*.045+w+uSun.xz*.03), lit=clamp(1.-(nl-n)*7.-.05,0.,1.);
 vec3 cl=mix(mix(uSkyZ,vec3(.62,.64,.70),.6),vec3(1.)*mix(vec3(1.),sc,.3),lit); cl+=sc*pow(s,7.)*(1.-smoothstep(.0,.6,dens))*1.2;
 c=mix(c,cl,dens*.92);
 float an=atan(d.z,d.x); float tl=.030+.016*texture2D(tR,vec2(an*1.9,.2)).g+.010*texture2D(tR,vec2(an*9.,.6)).r; vec3 tc=mix(vec3(.24,.34,.22),mix(uSkyH,vec3(.40,.50,.46),.6),smoothstep(-.02,tl,d.y)); c=mix(tc,c,smoothstep(tl-.003,tl+.003,d.y));
 c=pow(c,vec3(2.2))*1.5; c+=uSunL*(pow(s,900.)*9.+pow(s,10.)*.24)*(1.-dens*.85); gl_FragColor=vec4(c,1.);${OUT}}`;

// azalea pictures, drawn at load: 4 x 2 cells of 256 px. Cell 2k and 2k+1 share course.json's colour group k (hot pink,
// red, white, light pink), in two bush shapes. Leaves first, then flower trusses lit from above.
function azaleas() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const x = cv.getContext('2d'); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const PAL = [[[236, 64, 150], [214, 40, 128], [246, 104, 172]], [[214, 30, 58], [190, 22, 48], [232, 70, 84]], [[250, 248, 244], [238, 232, 236], [252, 236, 242]], [[246, 150, 182], [236, 122, 160], [252, 182, 204]]];
  const rgb = (c, k) => `rgb(${Math.min(255, c[0] * k) | 0},${Math.min(255, c[1] * k) | 0},${Math.min(255, c[2] * k) | 0})`;
  for (let i = 0; i < 8; i++) {
    const ox = (i % 4) * 256, oy = (i >> 2) * 256, P = PAL[i >> 1], wide = i % 2 ? .48 : .40, tall = i % 2 ? .62 : .82, inside = (u, v) => { const dx = (u - .5) / wide, dy = (1 - v) / tall; return dx * dx + dy * dy * (dy > 0 ? 1 : 9) < 1 && v < .99; };
    for (let n = 0; n < 900; n++) { const u = r(), v = r(); if (!inside(u, v)) continue; const k = .55 + .35 * (1 - v) + .2 * r(); x.fillStyle = rgb([44, 78, 34], k); x.beginPath(); x.ellipse(ox + u * 256, oy + v * 256, 6, 3.5, r() * 3, 0, 6.283); x.fill(); }
    for (let n = 0; n < 1400; n++) { const u = r(), v = r(); if (!inside(u, v) || r() < (v - .2) * .55) continue; const k = .7 + .35 * (1 - v) + .15 * r(), c = P[r() * 3 | 0], cx = ox + u * 256, cy = oy + v * 256, sz = 3.2 + r() * 2.4;
      for (let p = 0; p < 5; p++) { const a = p * 1.2566 + r() * .3; x.fillStyle = rgb(c, k * (p < 2 ? 1.08 : .95)); x.beginPath(); x.ellipse(cx + Math.cos(a) * sz * .6, cy + Math.sin(a) * sz * .6, sz * .62, sz * .45, a, 0, 6.283); x.fill(); } }
  }
  const id = x.getImageData(0, 0, 1024, 512), d = id.data;   // empty pixels take their cell's mean colour, so smaller mipmaps do not darken the edges
  for (let i = 0; i < 8; i++) { const ox = (i % 4) * 256, oy = (i >> 2) * 256; let m = [0, 0, 0, 0];
    for (let y = oy; y < oy + 256; y++) for (let xx = ox; xx < ox + 256; xx++) { const k = (y * 1024 + xx) * 4; if (d[k + 3] > 200) { m[0] += d[k]; m[1] += d[k + 1]; m[2] += d[k + 2]; m[3]++; } }
    for (let y = oy; y < oy + 256; y++) for (let xx = ox; xx < ox + 256; xx++) { const k = (y * 1024 + xx) * 4; if (d[k + 3] < 8) { d[k] = m[0] / m[3]; d[k + 1] = m[1] / m[3]; d[k + 2] = m[2] / m[3]; d[k + 3] = 0; } } }
  return id;
}

// tileable multi-octave noise: R fine, G cloud-like, B straw streaks
function noiseTex() {
  const n = 256, d = new Uint8Array(n * n * 4); let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const lat = p => { const g = new Float32Array(p * p).map(R); return (x, y) => { const u = x * p / n, v = y * p / n, i = u | 0, j = v | 0; let f = u - i, h = v - j; f = f * f * (3 - 2 * f); h = h * h * (3 - 2 * h); const a = g[(j % p) * p + i % p], b = g[(j % p) * p + (i + 1) % p], c = g[((j + 1) % p) * p + i % p], e = g[((j + 1) % p) * p + (i + 1) % p]; return (a + (b - a) * f) * (1 - h) + (c + (e - c) * f) * h; }; };
  const o = [4, 8, 16, 32, 64, 128].map(lat), o2 = [4, 8, 16, 32, 64].map(lat), st = lat(128), st2 = lat(16);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const k = (y * n + x) * 4; const fine = o[5](x, y) * .5 + o[4](x, y) * .3 + R() * .2; let fb = 0, a = .5; for (const q of o2) { fb += q(x, y) * a; a *= .5; }
    d[k] = clamp((fine - .5) * 1.5 + .5, 0, 1) * 255; d[k + 1] = clamp((fb / .97 - .5) * 1.7 + .5, 0, 1) * 255; d[k + 2] = clamp((st((x * 1 + y * 2) % n, (y * 2) % n) * .6 + st2(x, y) * .4 - .5) * 1.6 + .5, 0, 1) * 255; d[k + 3] = 255;
  }
  const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// The three lights offered (PLAN.md Phase 3 item 8). sun: course.json suns key. Colours are design choices (sRGB for the sky and
// fog, linear for the light); the sun positions are computed by the bake for Masters week.
export const LIGHTS = {
  day: { name: 'Afternoon', file: 'shade.webp', amb: [.21, .26, .36], sun: [1.46, 1.42, 1.26], skyH: [.74, .85, .95], skyZ: [.20, .43, .79], fog: [.66, .77, .88], fogI: 1.45, fogK: 1, cloud: .5, exp: .72 },
  am: { name: 'Morning', file: 'shade_am.webp', amb: [.20, .25, .36], sun: [1.42, 1.24, .96], skyH: [.86, .87, .88], skyZ: [.30, .50, .80], fog: [.80, .83, .87], fogI: 1.35, fogK: 1.45, cloud: .32, exp: .8 },
  pm: { name: 'Late Sunday', file: 'shade_pm.webp', amb: [.15, .17, .27], sun: [1.75, 1.16, .64], skyH: [.97, .80, .60], skyZ: [.24, .38, .68], fog: [.86, .74, .62], fogI: 1.25, fogK: 1.15, cloud: .58, exp: .82 },
};
export async function loadWorld(onProgress, opts = {}) {
  const total = 4.0e6; let got = 0; const tick = b => { got += b; onProgress(Math.min(1, got / total)); };
  const [course, hi, a, b, s] = await Promise.all([
    fetch('course/course.json').then(r => r.json()).then(j => (tick(2.2e5), j)), data('course/height.png', tick), data('course/surf.png', tick), data('course/surf2.png', tick), bitmap('course/' + (LIGHTS[opts.light] || LIGHTS.day).file, tick)]); const az = azaleas();
  // surfaces, then heights. Softer greens scales each green's height about its mean (course.json greens: x, z, r, mean, k).
  const pa = a.d, pb = b.d, M = W.M; for (const n of ['fair', 'green', 'bunk', 'water', 'wood', 'bed']) SF[n] = new Uint8Array(M * M);
  for (let i = 0, k = 0; i < M * M; i++, k += 4) { SF.fair[i] = pa[k]; SF.green[i] = pa[k + 1]; SF.bunk[i] = pa[k + 2]; SF.water[i] = pb[k]; SF.wood[i] = pb[k + 1]; SF.bed[i] = pb[k + 2]; }
  const N = W.N, p = hi.d, span = course.hi - course.lo, HR = new Float32Array(N * N); HT = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) HR[i] = course.lo + (p[i * 4] * 256 + p[i * 4 + 1]) / 65535 * span;
  GX = new Float32Array(N * N); GZ = new Float32Array(N * N); const nm = new Uint8Array(N * N * 4);
  const tN = new T.DataTexture(nm, N, N, T.RGBAFormat); tN.magFilter = T.LinearFilter; tN.minFilter = T.LinearMipmapLinearFilter; tN.generateMipmaps = true; tN.anisotropy = 4;
  function heights(soft) {
    HT.set(HR);
    if (soft) for (const [gx, gz, r, mean, k] of course.greens) {
      const R2 = r + 8, i0 = Math.max(0, Math.floor((gx - R2 + W.half) / C)), i1 = Math.min(N - 1, Math.ceil((gx + R2 + W.half) / C)), j0 = Math.max(0, Math.floor((gz - R2 + W.half) / C)), j1 = Math.min(N - 1, Math.ceil((gz + R2 + W.half) / C));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = (i + .5) * C - W.half, z = (j + .5) * C - W.half; if ((x - gx) ** 2 + (z - gz) ** 2 > R2 * R2) continue;
        let t = clamp((sd('green', x, z) + 8) / 8, 0, 1); t = t * t * (3 - 2 * t); const q = j * N + i; HT[q] = HR[q] + t * (k - 1) * (HR[q] - mean);
      }
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i, l = j * N + Math.max(i - 1, 0), r = j * N + Math.min(i + 1, N - 1), u = Math.max(j - 1, 0) * N + i, d = Math.min(j + 1, N - 1) * N + i;
      const gx = (HT[r] - HT[l]) / (2 * C), gz = (HT[d] - HT[u]) / (2 * C); GX[k] = gx; GZ[k] = gz; const m = 1 / Math.hypot(gx, 1, gz);
      nm[k * 4] = (-gx * m * .5 + .5) * 255; nm[k * 4 + 1] = (m * .5 + .5) * 255; nm[k * 4 + 2] = (-gz * m * .5 + .5) * 255; nm[k * 4 + 3] = 255;
    }
    tN.needsUpdate = true;
  }
  let soft = !!opts.softGreens; heights(soft);
  const sun = new T.Vector3(...course.sun).normalize(); let light = LIGHTS[opts.light] ? opts.light : 'day';
  const black = new T.CubeTexture(Array(6).fill(0).map(() => { const c = document.createElement('canvas'); c.width = c.height = 1; return c; })); black.needsUpdate = true;
  const tR = noiseTex();
  const com = { uFog: { value: new T.Color() }, uSun: { value: sun }, uAmb: { value: new T.Color() }, uSunL: { value: new T.Color() }, uSkyH: { value: new T.Color() }, uSkyZ: { value: new T.Color() }, uFogK: { value: 1 }, uCloud: { value: .5 }, uTime: { value: 0 }, uWind: { value: new T.Vector2() }, tSh: { value: null }, uShM: { value: new T.Matrix4() }, uShP: { value: new T.Vector4() } };
  const U = { ...com, tA: { value: dtex(a, 8) }, tB: { value: dtex(b, 8) }, tS: { value: tex(s, { aniso: 8 }) }, tN: { value: tN }, tR: { value: tR }, tC: { value: black }, uHp: { value: Array.from({ length: 6 }, () => new T.Vector2()) }, uHn: { value: 0 }, uRing: { value: new T.Vector4() }, uBr: { value: [0, 1, 2].map(i => new T.Vector2(...(course.bridges[i] ? [course.bridges[i].x, course.bridges[i].z] : [9e3, 9e3]))) }, uCube: { value: 0 }, uGrid: { value: 0 }, uPR: { value: 1 }, uAim: { value: new T.Vector4(0, 0, 1, 0) }, uBall: { value: new T.Vector4(0, 0, 0, 0) }, uPin: { value: new T.Vector3(0, 0, 0) } };
  const scene = new T.Scene(), ground = new T.ShaderMaterial({ vertexShader: groundVS, fragmentShader: groundFS, uniforms: U });

  // terrain: 8 x 8 chunks of 176 m with 4 levels of detail and skirts (bigger chunks keep the draw calls down)
  const K = 128, side = K + 1, idx = [1, 2, 4, 8].map(st => {
    const I = [], at = (i, j) => j * side + i; for (let j = 0; j < K; j += st) for (let i = 0; i < K; i += st) { const a = at(i, j), b = at(i + st, j), c = at(i, j + st), d = at(i + st, j + st); I.push(a, c, b, b, c, d); }
    const sk = side * side, edge = (f, o, flip) => { for (let i = 0; i < K; i += st) { const a = f(i), b = f(i + st), A = sk + o * side + i, B = sk + o * side + i + st; flip ? I.push(a, b, A, b, B, A) : I.push(a, A, b, b, A, B); } };
    edge(i => at(i, 0), 0, true); edge(i => at(i, K), 1, false); edge(i => at(0, i), 2, false); edge(i => at(K, i), 3, true); return new T.BufferAttribute(new Uint16Array(I), 1);
  });
  const chunks = [], terrain = new T.Group();
  function fill(c) {
    const { P, ci, cj } = c; let lo = 1e9, hi2 = -1e9;
    const put = (k, i, j, dy) => { i = Math.min(ci * K + i, N - 1); j = Math.min(cj * K + j, N - 1); const y = HT[j * N + i]; P[k * 3] = (i + .5) * C - W.half; P[k * 3 + 1] = y - dy; P[k * 3 + 2] = (j + .5) * C - W.half; lo = Math.min(lo, y); hi2 = Math.max(hi2, y); };
    for (let j = 0; j <= K; j++) for (let i = 0; i <= K; i++) put(j * side + i, i, j, 0);
    for (let i = 0; i <= K; i++) { const o = side * side; put(o + i, i, 0, 2.5); put(o + side + i, i, K, 2.5); put(o + side * 2 + i, 0, i, 2.5); put(o + side * 3 + i, K, i, 2.5); }
    const cx = (ci + .5) * K * C - W.half, cz = (cj + .5) * K * C - W.half; c.c.set(cx, (lo + hi2) / 2, cz); for (const g of c.gs) g.boundingSphere.set(c.c, K * C * .72 + (hi2 - lo)); c.at.needsUpdate = true;
  }
  for (let cj = 0; cj < N / K; cj++) for (let ci = 0; ci < N / K; ci++) {
    const P = new Float32Array((side * side + side * 4) * 3), at = new T.BufferAttribute(P, 3);
    const gs = idx.map(ix => { const g = new T.BufferGeometry(); g.setAttribute('position', at); g.setIndex(ix); g.boundingSphere = new T.Sphere(); return g; });
    const m = new T.Mesh(gs[0], ground); m.matrixAutoUpdate = false; terrain.add(m); const c = { m, gs, at, P, ci, cj, c: new T.Vector3() }; fill(c); chunks.push(c);
  }
  // switch Softer greens in place: heights, slopes, shading and the mesh change together, so the physics still matches what is drawn
  function setGreens(on) { on = !!on; if (on === soft) return; soft = on; heights(soft); for (const c of chunks) fill(c); }
  scene.add(terrain);
  const apron = new T.Mesh(new T.RingGeometry(700, 2600, 64).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x5f7a52 })); apron.position.y = 52; scene.add(apron);

  // trees and azaleas
  const quad = () => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
  const treeMat = (img, cell, asp, br) => new T.ShaderMaterial({ vertexShader: treeVS, fragmentShader: treeFS, uniforms: { ...com, tT: { value: tex(img, { aniso: 2 }) }, uCell: { value: new T.Vector2(...cell) }, uAsp: { value: asp }, uBright: { value: br } }, side: T.DoubleSide, alphaToCoverage: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.ZeroFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
  const TR = course.trees, nT = TR.length / 4, trees = []; for (let i = 0; i < nT; i++) { const x = TR[i * 4], z = TR[i * 4 + 1]; trees.push({ x, z, y: hAt(x, z), t: TR[i * 4 + 2], h: TR[i * 4 + 3] }); }
  const F = makeTrees(trees, com, FOG, OUT); scene.add(F.group);   // src/trees.js: 3D near, lighter 3D further, baked pictures far
  const sortTrees = (cx, cz) => F.view(new T.Vector3(cx, hAt(cx, cz), cz), true);
  // azaleas: each bush in course.json gets two smaller companions round it, so beds read full (positions estimated)
  const AZ = course.az, n0 = AZ.length / 4, nA = n0 * 3, ag = quad(), aP = new Float32Array(nA * 4), aT = new Float32Array(nA * 2);
  for (let i = 0, n = 0; i < n0; i++) { const x = AZ[i * 4], z = AZ[i * 4 + 1], k = AZ[i * 4 + 2], h = AZ[i * 4 + 3];
    for (let j = 0; j < 3; j++) { const r = (u => u - Math.floor(u))(Math.sin(x * 12.9 + z * 78.2 + j * 37.7) * 43758.5), a = r * 6.283, d = j ? h * (.45 + .25 * r) : 0, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
      aP.set([px, hAt(px, pz), pz, h * (j ? .65 + .25 * r : 1)], n * 4); aT[n * 2] = k * 2 + (j === 1 ? 1 : r > .5 ? 1 : 0); n++; } }
  ag.setAttribute('iP', new T.InstancedBufferAttribute(aP, 4)); ag.setAttribute('iT', new T.InstancedBufferAttribute(aT, 2)); ag.instanceCount = nA; const am = new T.Mesh(ag, treeMat(az, [4, 2], 1.25, 1.0)); am.material.uniforms.tT.value = Object.assign(new T.DataTexture(az.data, 1024, 512, T.RGBAFormat), { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, anisotropy: 2, needsUpdate: true }); am.material.uniforms.tT.value.colorSpace = T.SRGBColorSpace; am.frustumCulled = false; scene.add(am);
  const hash = new Map(); for (const t of trees) { const k = (t.x >> 3) + ',' + (t.z >> 3); (hash.get(k) || hash.set(k, []).get(k)).push(t); }
  const nearTrees = (x, z) => { const o = [], i = x >> 3, j = z >> 3; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const c = hash.get((i + a) + ',' + (j + b)); if (c) o.push(...c); } return o; };

  // sky
  const sky = new T.Mesh(new T.SphereGeometry(2400, 32, 20), new T.ShaderMaterial({ vertexShader: `varying vec3 vP; void main(){vP=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww;}`, fragmentShader: skyFS, uniforms: { ...com, tR: { value: tR } }, side: T.BackSide, depthWrite: false })); sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);

  // stone bridges, clubhouse
  // the same sky and sun as the shaders (FOG's AMB and SUNL), in three's units: a white surface facing up shows AMB + SUNL
  const hl = new T.HemisphereLight(0xffffff, 0xffffff, 1), dl = new T.DirectionalLight(0xffffff, 1); scene.add(hl, dl);
  // dressed stone, 256 px for 2 m: courses of varied blocks in pale mortar, each block weathered
  const sc = document.createElement('canvas'); sc.width = sc.height = 256; const sx = sc.getContext('2d'); sx.fillStyle = '#8d877b'; sx.fillRect(0, 0, 256, 256); let sr = 5; const rr = () => (sr = (sr * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < 256;) { const hh = 22 + (rr() * 14 | 0); for (let x = -rr() * 40; x < 256;) { const ww = 30 + rr() * 46, v = 112 + rr() * 52; for (const dx of [0, 256, -256]) { sx.fillStyle = `rgb(${v + 10 | 0},${v + 3 | 0},${v - 12 | 0})`; sx.fillRect(x + dx + 2, y + 2, ww - 3, hh - 3);
        for (let k = 0; k < 10; k++) { sx.fillStyle = `rgba(${rr() < .5 ? '40,38,30' : '220,214,200'},${.05 + rr() * .08})`; sx.fillRect(x + dx + 2 + rr() * (ww - 8), y + 2 + rr() * (hh - 8), 3 + rr() * 8, 2 + rr() * 5); } } x += ww; } y += hh; }
  const stone = new T.MeshLambertMaterial({ map: Object.assign(new T.CanvasTexture(sc), { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, colorSpace: T.SRGBColorSpace, anisotropy: 4 }) }), turf = new T.MeshLambertMaterial({ color: 0x5f8f35 });
  const statics = [];   // merged into one mesh per material below, to keep draw calls down
  // a stone arch bridge: each side wall cut from one profile with the arch through it, a turf deck along the curve, parapets
  // with cap stones. Spans and widths from the map; arch sizes estimated.
  const capM = new T.MeshLambertMaterial({ color: 0xb3ab9a });
  function bridge(x, z, dx, dz, L, w) {
    const g = new T.Group(), l = Math.hypot(dx, dz); dx /= l; dz /= l; const h0 = hAt(x - dx * L / 2, z - dz * L / 2), h1 = hAt(x + dx * L / 2, z + dz * L / 2), rise = L * .07, n = 24;
    let low = 1e9; for (let i = 0; i <= 8; i++) { const t = i / 8 - .5; low = Math.min(low, hAt(x + dx * L * t, z + dz * L * t)); }
    const top = t => h0 + (h1 - h0) * (t + .5) + rise * (1 - 4 * t * t), bot = low - 1.2, sh = new T.Shape(), uv = 1 / 2;
    sh.moveTo(-L / 2, bot); sh.lineTo(L / 2, bot); for (let i = n; i >= 0; i--) { const t = i / n - .5; sh.lineTo(t * L, top(t)); }
    const span = L * .34, ah = Math.max(.8, top(0) - bot - .75), hole = new T.Path(); hole.moveTo(-span, bot); for (let i = 0; i <= 20; i++) { const a = Math.PI * (1 - i / 20); hole.lineTo(Math.cos(a) * span, bot + Math.sin(a) * ah); } sh.holes.push(hole);
    const wall = new T.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }); wall.translate(0, 0, -w / 2);
    { const p = wall.attributes.position, u = wall.attributes.uv; for (let i = 0; i < p.count; i++) { const nz = Math.abs(p.getZ(i)) > w / 2 - .01; u.setXY(i, (nz ? p.getX(i) : p.getX(i) + p.getZ(i)) * uv, p.getY(i) * uv); } }
    g.add(new T.Mesh(wall, stone));
    for (let i = 0; i < n; i++) { const t0 = i / n - .5, t1 = (i + 1) / n - .5, tm = (t0 + t1) / 2, y = top(tm), sl = Math.atan2(top(t1) - top(t0), L / n), len = L / n / Math.cos(sl) + .02;
      const tp = new T.Mesh(new T.BoxGeometry(len, .06, w - .56), turf); tp.position.set(tm * L, y + .03, 0); tp.rotation.z = sl; g.add(tp);
      for (const q of [-1, 1]) { const r = new T.Mesh(new T.BoxGeometry(len, .5, .26), stone); r.position.set(tm * L, y + .25, q * (w / 2 - .13)); r.rotation.z = sl; g.add(r); const c = new T.Mesh(new T.BoxGeometry(len, .07, .32), capM); c.position.set(tm * L, y + .535, q * (w / 2 - .13)); c.rotation.z = sl; g.add(c); } }
    g.position.set(x, 0, z); g.rotation.y = -Math.atan2(dz, dx); scene.add(g); statics.push(g);
  }
  for (const b of course.bridges) bridge(b.x, b.z, b.dx, b.dz, b.len, b.w); // Hogan, Nelson and Sarazen, placed from the course data
  { const g = new T.Group(), wh = new T.MeshLambertMaterial({ color: 0xf7f6f1 }), rf = new T.MeshLambertMaterial({ color: 0x6c6f70 }), dk = new T.MeshLambertMaterial({ color: 0x39473f }); const box = (w, h, d, x, y, z, m) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); };
    // white painted walls with tall windows and dark green shutters (drawn here; window counts estimated)
    const facade = (cols, rows) => { const c = document.createElement('canvas'); c.width = cols * 64; c.height = rows * 96; const q = c.getContext('2d'); q.fillStyle = '#f4f2ea'; q.fillRect(0, 0, c.width, c.height); q.fillStyle = 'rgba(0,0,0,.05)'; for (let y = 0; y < c.height; y += 6) q.fillRect(0, y, c.width, 1);
      for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { const x0 = k * 64 + 20, y0 = r * 96 + 18; q.fillStyle = '#2b3a33'; q.fillRect(x0, y0, 24, 56); q.fillStyle = '#5d6f74'; for (const [a, b] of [[2, 2], [13, 2], [2, 29], [13, 29]]) q.fillRect(x0 + a, y0 + b, 9, 25); q.fillStyle = '#1f4a33'; q.fillRect(x0 - 11, y0, 9, 56); q.fillRect(x0 + 26, y0, 9, 56); q.fillStyle = '#e8e4d8'; q.fillRect(x0 - 3, y0 - 5, 30, 4); }
      return new T.MeshLambertMaterial({ map: Object.assign(new T.CanvasTexture(c), { colorSpace: T.SRGBColorSpace, anisotropy: 4 }) }); };
    const fM = facade(6, 2), fW = facade(8, 1);
    box(24, 8, 15, 0, 4, 0, fM); box(30, .5, 21, 0, 4.1, 0, wh); box(30, .4, 21, 0, 7.9, 0, wh); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) box(.5, 8, .5, -14.4 + i * 3.6, 4, s * 10, wh);
    for (let i = 0; i < 34; i++) for (const s of [-1, 1]) box(.06, .9, .06, -14.6 + i * .88, 4.85, s * 10.2, wh); for (const s of [-1, 1]) box(29.4, .07, .08, 0, 5.3, s * 10.2, wh);   // upper porch rail
    for (const s of [-1, 1]) box(1.4, 3.6, 1.4, s * 8.5, 12, 3, wh);   // chimneys
    const r = new T.Mesh(new T.ConeGeometry(19, 4.6, 4, 1).rotateY(Math.PI / 4), rf); r.scale.set(1.12, 1, .78); r.position.y = 10.4; g.add(r); box(3.4, 2.6, 3.4, 0, 12.6, 0, wh); for (const [a, b] of [[1.71, 0], [-1.71, 0], [0, 1.71], [0, -1.71]]) box(a ? .04 : 1.4, 1.5, a ? 1.4 : .04, a, 12.7, b, dk);   // cupola windows const c2 = new T.Mesh(new T.ConeGeometry(3, 1.8, 4).rotateY(Math.PI / 4), rf); c2.position.y = 14.8; g.add(c2); for (const s of [-1, 1]) { box(34, 5, 11, s * 30, 2.5, 0, fW); box(35, .8, 12, s * 30, 5.3, 0, rf); }
    const hs = course.house; g.position.set(hs.x, hAt(hs.x, hs.z) - .3, hs.z); g.rotation.y = hs.rot; scene.add(g); statics.push(g); }

  // scoreboards from the map (positions and facing from OpenStreetMap; sizes estimated). Plain boards, no marks.
  // Our own lettering: hole numbers, par, and the player's round as it is played (red under par, as boards of this kind do).
  const bc = document.createElement('canvas'); bc.width = 1024; bc.height = 320; const bTex = Object.assign(new T.CanvasTexture(bc), { colorSpace: T.SRGBColorSpace, anisotropy: 4 });
  function board(scores = []) {
    const bx = bc.getContext('2d'), F = n => `600 ${n}px "Barlow Condensed", "Arial Narrow", sans-serif`, cw = 46, x0 = 120; bx.fillStyle = '#1f4a33'; bx.fillRect(0, 0, 1024, 320);
    bx.fillStyle = '#f2f1ea'; bx.font = F(40); bx.textAlign = 'center'; bx.textBaseline = 'middle'; bx.fillText('LEADERS', 512, 30);
    const rows = [['HOLE', i => String(i + 1)], ['PAR', i => String(course.holes[i].par)], ['YOU', i => scores[i] ? String(scores[i]) : ''], ['', () => ''], ['', () => '']];
    rows.forEach(([lab, f], r) => { const y = 64 + r * 50; bx.fillStyle = '#f2f1ea'; bx.font = F(30); bx.textAlign = 'left'; bx.fillText(lab, 18, y + 20); bx.textAlign = 'center';
      for (let i = 0; i < 18; i++) { const x = x0 + i * cw; bx.fillStyle = r < 2 ? '#1f4a33' : '#f2f1ea'; bx.fillRect(x + 3, y, cw - 6, 40); const t = f(i); if (!t) continue; const v = +t, par = course.holes[i].par;
        bx.fillStyle = r < 2 ? '#f2f1ea' : v < par ? '#c8202a' : '#1d1d1d'; bx.font = F(r < 2 ? 26 : 32); bx.fillText(t, x + cw / 2, y + 21); }
      if (r === 2) { const done = scores.map((v, i) => v ? v - course.holes[i].par : 0).reduce((a, b) => a + b, 0), x = x0 + 18 * cw; bx.fillStyle = '#f2f1ea'; bx.fillRect(x + 3, y, 60, 40); bx.fillStyle = done < 0 ? '#c8202a' : '#1d1d1d'; bx.font = F(32); bx.fillText(scores.some(v => v) ? (done ? (done > 0 ? '+' : '') + done : 'E') : '', x + 33, y + 21); } });
    bTex.needsUpdate = true;
  }
  board(); document.fonts?.load?.('600 32px "Barlow Condensed"').then(() => board(), () => { });
  { const face = new T.MeshLambertMaterial({ map: bTex, emissive: 0xffffff, emissiveMap: bTex, emissiveIntensity: .35 }), frame = new T.MeshLambertMaterial({ color: 0x1a3d2a });
    for (const [x, z, dir, main] of course.boards || []) {
      const w = main ? 16 : 6, h = main ? 5 : 2.4, up = main ? 2 : 1, g = new T.Group(), y = hAt(x, z), a = dir * Math.PI / 180;
      const b = new T.Mesh(new T.BoxGeometry(w, h, .35), frame); b.position.y = up + h / 2; g.add(b); const f = new T.Mesh(new T.PlaneGeometry(w - .1, h - .1), face); f.position.set(0, up + h / 2, .177); g.add(f);
      for (const s of [-1, 1]) { const p = new T.Mesh(new T.BoxGeometry(.3, up + h, .3), frame); p.position.set(s * (w / 2 - .4), (up + h) / 2, -.3); g.add(p); }
      g.position.set(x, y, z); g.rotation.y = -a + Math.PI; scene.add(g); statics.push(g);
    } }
  { const by = new Map(); for (const g of statics) { g.updateMatrixWorld(true); g.traverse(o => { if (!o.isMesh) return; const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); q.applyMatrix4(o.matrixWorld); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); (by.get(o.material) || by.set(o.material, []).get(o.material)).push(q); }); scene.remove(g); }
    for (const [m, list] of by) { const o = new T.Mesh(mergeGeometries(list), m); o.layers.enable(2); scene.add(o); } }   // layer 2: casts live shadows

  // grass blades around the player
  const BN = 16000, bg = new T.InstancedBufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(new Float32Array([-.5, 0, 0, .5, 0, 0, 0, 1, 0]), 3)); const bP = new T.InstancedBufferAttribute(new Float32Array(BN * 4), 4), bC = new T.InstancedBufferAttribute(new Float32Array(BN * 3), 3); bg.setAttribute('iP', bP); bg.setAttribute('iC', bC); const bS = new T.InstancedBufferAttribute(new Float32Array(BN), 1); bg.setAttribute('iS', bS);
  const bm = new T.Mesh(bg, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: com, vertexShader: `attribute vec4 iP; attribute vec3 iC; attribute float iS; uniform float uTime; varying vec3 vC,vP; varying float vS; void main(){ float r=fract(sin(dot(iP.xz,vec2(12.9,78.2)))*43758.5); float a=r*6.28; vec2 d=vec2(cos(a),sin(a)); vec3 p=iP.xyz; p.xz+=d*position.x*iP.w*.10; p.y+=position.y*iP.w; p.xz+=vec2(-d.y,d.x)*position.y*iP.w*(.35+.12*sin(uTime*2.+iP.x)); vC=iC*(.72+.5*position.y); vP=p; vS=iS; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: `precision highp float; varying vec3 vC,vP; varying float vS; ${FOG}
void main(){ float lw,ls=liveSh(vP,.12*uShP.z,lw); float s=mix(vS,ls,lw); gl_FragColor=vec4(lin(vC)*(AMB+SUNL*(1.-s*.92)),1.);${OUT}}` })); bm.frustumCulled = false; scene.add(bm);
  let ps = pixels(s); const shadeAt = (x, z) => ps[(clamp(((z + W.half) / Q) | 0, 0, M - 1) * M + clamp(((x + W.half) / Q) | 0, 0, M - 1)) * 4] / 255;
  function grass(x, z) {
    let n = 0; for (let i = 0; i < BN; i++) { const a = Math.random() * 6.283, r = .05 + 7.5 * Math.pow(Math.random(), 1.15), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, l = lie(px, pz); const len = { rough: .062, fairway: .018, straw: .05, collar: .011 }[l]; if (!len || (r < .2 && l !== 'rough')) continue;
      const k = .8 + Math.random() * .45, c = l === 'fairway' ? [.36, .58, .19] : l === 'collar' ? [.40, .62, .22] : l === 'rough' ? [.27, .46, .14] : [.56, .37, .21]; bP.setXYZW(n, px, hAt(px, pz), pz, len * (.6 + Math.random() * .8)); bC.setXYZ(n, c[0] * k, c[1] * k, c[2] * k); bS.setX(n, shadeAt(px, pz)); n++; }
    bP.needsUpdate = bC.needsUpdate = bS.needsUpdate = true; bg.instanceCount = n;
  }
  function lod(cam) { for (const c of chunks) { const d = Math.hypot(c.c.x - cam.x, c.c.z - cam.z); const g = c.gs[d < 210 ? 0 : d < 420 ? 1 : d < 700 ? 2 : 3]; if (c.m.geometry !== g) c.m.geometry = g; } }
  // one reflection capture per hole, taken just above the water
  const crt = new T.WebGLCubeRenderTarget(256, { generateMipmaps: false, colorSpace: T.SRGBColorSpace }), cc = new T.CubeCamera(.5, 900, crt);
  function reflect(renderer, x, z) { U.uCube.value = 0; U.tC.value = black; U.uShP.value.x = 0; const g = bm.visible; bm.visible = false; cc.position.set(x, hAt(x, z) + .6, z); lod(cc.position); F.view(cc.position, true); cc.update(renderer, scene); bm.visible = g; U.tC.value = crt.texture; U.uCube.value = 1; }

  // live shadows: each frame the trees, buildings and flagstick near the player are drawn from the sun into a depth map
  // SR metres either side of a point ahead of the camera. Texel-snapped so edges do not crawl as the camera moves.
  const SR = 85, SM = 2048, shRT = new T.WebGLRenderTarget(SM, SM, { depthBuffer: true, depthTexture: new T.DepthTexture(SM, SM), generateMipmaps: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
  shRT.depthTexture.minFilter = shRT.depthTexture.magFilter = T.NearestFilter;
  const shCam = new T.OrthographicCamera(-SR, SR, SR, -SR, 1, 701); shCam.layers.set(2); shCam.position.copy(sun).multiplyScalar(350); shCam.lookAt(0, 0, 0);
  let qI = shCam.quaternion.clone().invert(); const fwd = new T.Vector3(), fo = new T.Vector3(), tx = 2 * SR / SM;
  U.tSh.value = shRT.depthTexture; U.uShP.value.set(0, 1 / SM, 1 / 700, 0);
  function shadows(renderer, cam) {
    cam.getWorldDirection(fwd); fwd.y = 0; if (fwd.lengthSq() < 1e-6) fwd.set(1, 0, 0); fwd.normalize();
    fo.copy(cam.position).addScaledVector(fwd, SR * .55); fo.y = hAt(fo.x, fo.z); fo.applyQuaternion(qI); fo.x = Math.round(fo.x / tx) * tx; fo.y = Math.round(fo.y / tx) * tx; fo.applyQuaternion(shCam.quaternion);
    shCam.position.copy(fo).addScaledVector(sun, 350); shCam.updateMatrixWorld(); U.uShM.value.multiplyMatrices(shCam.projectionMatrix, shCam.matrixWorldInverse);
    F.view(shCam, false, cam.position); F.shadow(true); U.tSh.value = null;   // never sample the map while drawing into it
    const was = renderer.getRenderTarget(); renderer.setRenderTarget(shRT); renderer.clear(); renderer.render(scene, shCam); renderer.setRenderTarget(was); F.shadow(false);
    U.tSh.value = shRT.depthTexture; U.uShP.value.x = 1;
  }
  // the hole being played: its line orients the mowing grain
  function setHole(p) { p.slice(0, 6).forEach((q, i) => U.uHp.value[i].set(q[0], q[1])); U.uHn.value = Math.min(6, p.length); }
  // the water reflection stays live: one side of the capture is redrawn each frame (not the downward one) while the camera
  // is within 380 m, so clouds, wind in the trees and the flag move in it. Never sampled while being drawn into.
  let face = 0, ringT = -1;
  function reflectTick(renderer, at) {
    if (!U.uCube.value || at.distanceTo(cc.position) > 380) return; if (face === 3) face = 4;
    const g = bm.visible; bm.visible = false; U.tC.value = black; U.uCube.value = 0; const was = renderer.getRenderTarget();
    for (const c of chunks) c.m.visible = Math.hypot(c.c.x - cc.position.x, c.c.z - cc.position.z) < 300;   // near ground only: keeps the draw calls down
    renderer.setRenderTarget(crt, face); renderer.render(scene, cc.children[face]); renderer.setRenderTarget(was); for (const c of chunks) c.m.visible = true; U.tC.value = crt.texture; U.uCube.value = 1; bm.visible = g; face = (face + 1) % 6;
  }
  function ring(x, z) { U.uRing.value.set(x, z, 0, 1); ringT = 0; }
  function step(dt) { if (ringT >= 0) { ringT += dt; U.uRing.value.z = ringT; if (ringT > 4) { ringT = -1; U.uRing.value.w = 0; } } }
  // switch the light: sun direction and colour, sky, fog, the matching baked shadows (fetched once, then kept)
  const maps = { [light]: { t: U.tS.value, ps } };
  async function setLight(k) {
    const L = LIGHTS[k] || LIGHTS.day; k = LIGHTS[k] ? k : 'day';
    if (!maps[k]) { const img = await bitmap('course/' + L.file, () => { }); maps[k] = { t: tex(img, { aniso: 8 }), ps: pixels(img) }; }
    light = k; U.tS.value = maps[k].t; ps = maps[k].ps; sun.set(...(course.suns?.[k] || course.sun)).normalize();
    U.uAmb.value.setRGB(...L.amb); U.uSunL.value.setRGB(...L.sun); U.uSkyH.value.setRGB(...L.skyH); U.uSkyZ.value.setRGB(...L.skyZ); U.uFog.value.setRGB(...L.fog, T.SRGBColorSpace).multiplyScalar(L.fogI); U.uFogK.value = L.fogK; U.uCloud.value = L.cloud;
    hl.color.setRGB(...L.amb).multiplyScalar(Math.PI); hl.groundColor.copy(hl.color).multiplyScalar(.44); dl.color.setRGB(...L.sun).multiplyScalar(Math.PI / Math.max(.55, sun.y)); dl.position.copy(sun);
    shCam.position.copy(sun).multiplyScalar(350); shCam.lookAt(0, 0, 0); qI = shCam.quaternion.clone().invert(); return L;
  }
  setLight(light);
  return { scene, U, course, sun, shadows, setHole, board, setLight, light: () => light, reflectTick, ring, step, shadowMap: shRT, setGreens, softGreens: () => soft, sortTrees, treesView: F.view, bakeTrees: F.bake, treeDebug: F.debug, treeTris: F.tris, nearTrees, grass, lod, reflect, noReflect: () => { U.uCube.value = 0; U.tC.value = black; }, shadeAt };
}
