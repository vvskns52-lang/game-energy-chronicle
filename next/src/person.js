// 3D Builds로 빚은 사람 모형을 뼈대에 붙여 움직인다.
import * as THREE from 'three';
import data from '../people/people.json';
import { U } from './env.js';
import { paintFace, paintCloth, CLOTH } from './paint.js';
const dec = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
// rgh 값으로 재질을 알아보고 얼굴 그림, 옷 무늬, 뜨개코, 머리 윤기, 가장자리 빛을 얹는다(convert.mjs의 KIND 참고)
const mats = {}, mat = name => mats[name] ??= (() => { const r = data.people[name].rig, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: .8 }), fT = { value: paintFace(name) }, cT = { value: paintCloth(name) }, fR = { value: new THREE.Vector4(r.c / 1000, .18 * r.hs, r.h, r.S[0] / 1000) };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { fT, cT, fR, sunV: U.sunDir });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float rgh;varying float vR;varying vec3 vB,vBN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=rgh;vB=position;vBN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vR;varying vec3 vB,vBN;uniform sampler2D fT,cT;uniform vec4 fR;uniform vec3 sunV;
float is(float v){return 1.-step(.018,abs(vR-v));}
float fadeBy(vec2 q){vec2 w=fwidth(q);return 1.-smoothstep(.25,.7,max(w.x,w.y));}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vR,.3,1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{vec3 VV=normalize(vViewPosition);float side=abs(vBN.x)>abs(vBN.z)?vB.z:vB.x;float ndv=saturate(dot(normal,VV));
float knit=is(.96),hair=is(.55),skin=is(.6)+is(.7),cloth=is(.9)+is(.86);
if(is(.7)>.5&&vB.z>.0){vec2 q=vec2(vB.x,vB.y-fR.x)/fR.y+vec2(.5,.6667);vec4 f=texture2D(fT,q);diffuseColor.rgb=diffuseColor.rgb*(1.-f.a)+f.rgb;}
if(is(.86)>.5){vec4 f=texture2D(cT,vec2(atan(vB.x,vB.z)/6.2832+.5,(vB.y*1000./fR.z-${CLOTH[0]}.)/${CLOTH[1] - CLOTH[0]}.));f*=1.-smoothstep(fR.w*.84,fR.w*.88,abs(vB.x));diffuseColor.rgb=diffuseColor.rgb*(1.-f.a)+f.rgb;}
vec2 k=vec2(side*78.,vB.y*92.);float row=abs(fract(k.x)-.5);float st=sin((k.y+row*1.5)*6.283)*.5+.5;diffuseColor.rgb*=1.+knit*(st*.6+smoothstep(.0,.16,row)*.5-.6)*fadeBy(k)*.38;
vec3 Ls=(viewMatrix*vec4(sunV,0.)).xyz;float nh=dot(normal,normalize(normalize(Ls+vec3(0.,.6,0.))+VV));float an=atan(vB.x,vB.z);float jag=sin(an*38.)*.012+sin(an*91.)*.007;
diffuseColor.rgb*=1.+hair*(smoothstep(.945,.955,nh+jag)*.38-.10*smoothstep(.55,.4,ndv));
float rim=smoothstep(.60,.72,1.-ndv)*smoothstep(-.35,.35,dot(normal,Ls)+normal.y*.4);diffuseColor.rgb*=1.+rim*(.55*cloth+.6*knit+.7*hair+.28*skin+.4*is(.8));
toonEdge=skin*vec3(.34,.07,.03);toonSpec=vR<.45?.8:.12;}`); };
  m.customProgramCacheKey = () => 'person'; return m; })();
const cache = {}, LC = new THREE.Color(), LB = new THREE.Color();
// tint: { 옷 이름: 새 색 } 같은 모형에 다른 옷을 입힌다
function geos(name, tint, key) { return cache[key] ??= data.people[name].lod.map(o => { const g = new THREE.BufferGeometry(), p = dec(o.p, Int16Array), P = new Float32Array(p.length), c = dec(o.c, Uint8Array), n = c.length / 4, C = new Float32Array(n * 3), R = new Float32Array(n); for (let i = 0; i < p.length; i++) P[i] = p[i] / 1e4; for (let i = 0; i < n; i++) { for (let e = 0; e < 3; e++) { const v = c[i * 4 + e] / 255; C[i * 3 + e] = v * v; } R[i] = c[i * 4 + 3] / 255; }
  if (tint) o.k.forEach(([k, a, base], q) => { const own = k.replace(/[23]$/, ''); if (!tint[own]) return; LC.set(tint[own]); if (own !== k) LC.multiplyScalar(.52); LB.set(base); const b = o.k[q + 1]?.[1] ?? n; for (let i = a; i < b; i++) { C[i * 3] *= LC.r / LB.r; C[i * 3 + 1] *= LC.g / LB.g; C[i * 3 + 2] *= LC.b / LB.b; } });
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(dec(o.n, Int8Array), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('rgh', new THREE.BufferAttribute(R, 1)); g.setAttribute('skinIndex', new THREE.BufferAttribute(dec(o.s, Uint8Array), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(dec(o.w, Uint8Array), 4, true)); g.setIndex(new THREE.BufferAttribute(dec(o.i, Uint16Array), 1)); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.3; return g; }); }
const V = (v, s = 1) => new THREE.Vector3(v[0] * s, v[2], -v[1]).multiplyScalar(.001);
export function makePerson(name, tint, key = name) {
  const r = data.people[name].rig, at = { hips: [0, 0, r.H[2] + 30], spine: [0, 0, r.H[2] + 130], chest: [0, 0, r.S[2] - 200], head: [0, 14, r.neck], armR: r.S, foreR: r.E, handR: r.W, legR: r.H, shinR: r.K, footR: r.A }, par = { spine: 'hips', chest: 'spine', head: 'chest', armR: 'chest', foreR: 'armR', handR: 'foreR', armL: 'chest', foreL: 'armL', handL: 'foreL', legR: 'hips', shinR: 'legR', footR: 'shinR', legL: 'hips', shinL: 'legL', footL: 'shinL' };
  const w = {}, B = {}; for (const b of data.bones) { w[b] = b.endsWith('L') ? V(at[b.slice(0, -1) + 'R'], -1) : V(at[b]); B[b] = new THREE.Bone(); } const g = new THREE.Group(), root = B.hips; for (const b of data.bones) { if (par[b]) { B[b].position.copy(w[b]).sub(w[par[b]]); B[par[b]].add(B[b]); } else B[b].position.copy(w[b]); }
  const lod = geos(name, tint, key).map(x => { const m = new THREE.SkinnedMesh(x, mat(name)); m.castShadow = m.receiveShadow = true; g.add(m); return m; }); g.add(root); g.updateMatrixWorld(true); const sk = new THREE.Skeleton(data.bones.map(b => B[b])); lod.forEach(m => m.bind(sk, new THREE.Matrix4())); lod[1].visible = false; const hy = root.position.y; let ph = Math.random() * 6, sw = 0, id = Math.random() * 9;
  // 팔은 벌린 자세로 빚었으니 내려 준다
  const down = .27;
  return { g, B, name, height: r.top / 1000, far(f) { lod[0].visible = !f; lod[1].visible = f; }, pose: 'idle',
    update(dt, speed = 0, t = 0, wind = 0, look = 0) {
      ph += speed * dt * (1.75 / (r.H[2] / 880)); sw += (Math.min(1, speed / 2.6) - sw) * Math.min(1, dt * 8); const run = Math.min(1, Math.max(0, speed - 4.5) / 3.5), am = sw * (.5 + .38 * run), s = Math.sin(ph), k = Math.cos(ph), br = Math.sin(t * 1.5 + id), P = this.pose, W = 1 - sw;
      B.legR.rotation.x = -s * am; B.legL.rotation.x = s * am; B.shinR.rotation.x = Math.max(.04, (.5 + .5 * Math.cos(ph)) * am * (1.35 + run * .5)); B.shinL.rotation.x = Math.max(.04, (.5 - .5 * Math.cos(ph)) * am * (1.35 + run * .5)); B.footR.rotation.x = -B.shinR.rotation.x * .25 + s * am * .3; B.footL.rotation.x = -B.shinL.rotation.x * .25 - s * am * .3;
      root.position.y = hy + (Math.abs(k) - .7) * .035 * sw - .018 * run * sw; root.rotation.y = s * .10 * sw; root.rotation.z = k * .025 * sw; B.spine.rotation.set(.03 * sw + .10 * run, -s * .10 * sw, 0); B.chest.rotation.set(.02 + .05 * run + br * .008, -s * .10 * sw, 0); B.head.rotation.set(-.05 * sw - .1 * run + (P === 'talk' ? Math.sin(t * 3.1 + id) * .05 : br * .015), s * .1 * sw + look + W * Math.sin(t * .37 + id) * .16, W * Math.sin(t * .23 + id * 2) * .03);
      const set = (c, q, x, z, fx, y = 0) => { B['arm' + c].rotation.set(x, y * q, -q * z); B['fore' + c].rotation.set(fx, 0, -q * .05); }; const a = am * .85;
      set('R', 1, s * a + br * .01, down, -.12 - am * (.35 + run * 1.1)); set('L', -1, -s * a - br * .01, down, -.12 - am * (.35 + run * 1.1));
      if (P === 'carry') { set('R', 1, -.95, .30, -.75); set('L', -1, -.95, .30, -.75); } else if (P === 'talk') { set('R', 1, -.35 + Math.sin(t * 2.3 + id) * .16, .2, -1.05 + Math.sin(t * 3.7 + id) * .25); } else if (P === 'cheer') { const e = Math.sin(t * 7 + id) * .18; set('R', 1, -2.75 + e, .1, -.35); set('L', -1, -2.75 - e, .1, -.35); root.position.y += Math.abs(Math.sin(t * 5 + id)) * .07; } else if (P === 'worry') { set('R', 1, -.75, -.05, -2.0); set('L', -1, -.35, -.15, -1.45); B.head.rotation.x += .16; } else if (P === 'hips') { set('R', 1, .28, -.22, -.25); set('L', -1, .28, -.22, -.25); B.foreR.rotation.z = -1.5; B.foreL.rotation.z = 1.5; } else if (P === 'point') { set('R', 1, -1.45, .25, -.05); }
    } };
}
