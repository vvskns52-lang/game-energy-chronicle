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
// 걸음 한 바퀴(0 = 발이 땅에 닿는 순간)의 관절 각도. [때, 도] 점을 부드럽게 잇는다
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const loop = pts => { const n = pts.length, T = new Float32Array(129); for (let i = 0; i <= 128; i++) { const u = i / 128; let k = 0; while (k < n - 1 && pts[k + 1][0] <= u) k++; const g = j => { const w = Math.floor(j / n), q = pts[((j % n) + n) % n]; return [q[0] + w, q[1]]; }, a = g(k - 1), b = g(k), c = g(k + 1), d = g(k + 2), h = c[0] - b[0], t = (u - b[0]) / h, m = (c[1] - a[1]) / (c[0] - a[0]) * h, o = (d[1] - b[1]) / (d[0] - b[0]) * h, t2 = t * t, t3 = t2 * t; T[i] = ((2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m + (3 * t2 - 2 * t3) * c[1] + (t3 - t2) * o) * Math.PI / 180; } return u => { const x = u * 128, i = Math.min(127, Math.floor(x)); return T[i] + (T[i + 1] - T[i]) * (x - i); }; };
const WALK = { hip: loop([[0, 24], [.3, 4], [.5, -14], [.62, -8], [.78, 20], [.9, 27]]), knee: loop([[0, 4], [.12, 15], [.35, 6], [.5, 12], [.62, 38], [.73, 58], [.88, 20]]), foot: loop([[0, -16], [.1, 0], [.38, 3], [.6, 42], [.76, 24], [.9, -10]]) };
const RUN = { hip: loop([[0, 36], [.15, 12], [.3, -20], [.4, -18], [.55, 18], [.7, 50], [.85, 51]]), knee: loop([[0, 18], [.13, 38], [.3, 16], [.45, 72], [.58, 104], [.72, 74], [.88, 24]]), foot: loop([[0, -6], [.08, 0], [.2, 4], [.3, 38], [.42, 70], [.6, 62], [.8, 12], [.92, -10]]) };
const V = (v, s = 1) => new THREE.Vector3(v[0] * s, v[2], -v[1]).multiplyScalar(.001);
export function makePerson(name, tint, key = name) {
  const r = data.people[name].rig, at = { hips: [0, 0, r.H[2] + 30], spine: [0, 0, r.H[2] + 130], chest: [0, 0, r.S[2] - 200], head: [0, 14, r.neck], armR: r.S, foreR: r.E, handR: r.W, legR: r.H, shinR: r.K, footR: r.A }, par = { spine: 'hips', chest: 'spine', head: 'chest', armR: 'chest', foreR: 'armR', handR: 'foreR', armL: 'chest', foreL: 'armL', handL: 'foreL', legR: 'hips', shinR: 'legR', footR: 'shinR', legL: 'hips', shinL: 'legL', footL: 'shinL' };
  const w = {}, B = {}; for (const b of data.bones) { w[b] = b.endsWith('L') ? V(at[b.slice(0, -1) + 'R'], -1) : V(at[b]); B[b] = new THREE.Bone(); } const g = new THREE.Group(), root = B.hips; for (const b of data.bones) { if (par[b]) { B[b].position.copy(w[b]).sub(w[par[b]]); B[par[b]].add(B[b]); } else B[b].position.copy(w[b]); }
  const lod = geos(name, tint, key).map(x => { const m = new THREE.SkinnedMesh(x, mat(name)); m.castShadow = m.receiveShadow = true; g.add(m); return m; }); g.add(root); g.updateMatrixWorld(true); const sk = new THREE.Skeleton(data.bones.map(b => B[b])); lod.forEach(m => m.bind(sk, new THREE.Matrix4())); lod[1].visible = false; const hy = root.position.y; let ph = Math.random() * 6, sw = 0, id = Math.random() * 9;
  const L1 = (r.H[2] - r.K[2]) / 1000, L2 = (r.K[2] - r.A[2]) / 1000; let rn = 0, sp = 0, lean = 0, ry0 = 0; ph = Math.random();
  return { g, B, name, height: r.top / 1000, far(f) { lod[0].visible = !f; lod[1].visible = f; }, pose: 'idle',
    update(dt, speed = 0, t = 0, wind = 0, look = 0) {
      const far = Math.max(0, speed); sw += (Math.min(1, far / .8) - sw) * Math.min(1, dt * 9); rn += (ss(1.9, 3.4, far) - rn) * Math.min(1, dt * 7); sp += (ss(5, 7.4, far) - sp) * Math.min(1, dt * 5); const lg = (L1 + L2) / .67;
      ph = (ph + dt * (rn * (1.55 + .1 * far) + (1 - rn) * (.35 + far * 1.02)) / Math.sqrt(lg) * (far > .02 ? 1 : 0)) % 1; const br = Math.sin(t * 1.5 + id), P = this.pose, W = 1 - sw, big = sw * (1 + .16 * sp * rn), at2 = (k, u) => WALK[k](u) * (1 - rn) + RUN[k](u) * rn;
      // 다리: 엉덩이와 무릎은 걸음 곡선대로, 발바닥은 땅에 닿아 있는 동안 평평하게
      for (const [c, u] of [['R', ph], ['L', (ph + .5) % 1]]) { const h = at2('hip', u) * big, n = Math.max(.03, at2('knee', u) * big), f = at2('foot', u) * sw; B['leg' + c].rotation.set(-h - .10 * rn * sw, 0, 0); B['shin' + c].rotation.x = n; B['foot' + c].rotation.x = Math.max(-.62, Math.min(.85, f + h - n)); }
      // 몸 높이: 걸을 때는 디딘 다리 길이만큼, 뛸 때는 디딤에서 가라앉고 두 발이 뜬 사이에 솟는다
      const drop = u => { const h = WALK.hip(u) * sw, n = WALK.knee(u) * sw; return L1 + L2 - L1 * Math.cos(h) - L2 * Math.cos(h - n); }, wy = -Math.min(drop(ph), drop((ph + .5) % 1)), ry = -.062 * lg + (.040 + .012 * sp) * lg * (1 + Math.cos(12.566 * (ph - .40)));
      const s = Math.sin(6.283 * (ph + .06)), k = Math.cos(6.283 * (ph - .15)), tr = Math.atan2(Math.sin(g.rotation.y - ry0), Math.cos(g.rotation.y - ry0)) / Math.max(dt, .001); ry0 = g.rotation.y; lean += (Math.max(-.22, Math.min(.22, -tr * .05)) * rn - lean) * Math.min(1, dt * 6);
      root.position.y = hy + (wy * (1 - rn) + ry * rn) * sw; root.position.x = -k * .012 * sw; root.rotation.set(.04 * rn * sw, k * (.07 + .07 * rn) * sw, k * -.02 * sw + lean); const fw = (.02 + .15 * rn + .13 * sp) * sw;
      B.spine.rotation.set(fw * .55, -k * (.08 + .10 * rn) * sw, k * .02 * sw); B.chest.rotation.set(fw * .45 + br * .008 + .02, -k * (.07 + .13 * rn) * sw, 0); B.head.rotation.set(-fw * .75 + (P === 'talk' ? Math.sin(t * 3.1 + id) * .05 : br * .015), k * (.08 + .14 * rn) * sw + look + W * Math.sin(t * .37 + id) * .16, W * Math.sin(t * .23 + id * 2) * .03 - lean * .6);
      // 팔: 반대쪽 다리와 함께 나간다. 뛸 때는 팔꿈치를 굽히고, 뒤로 갈 때 조금 편다
      const down = .27, set = (c, q, x, z, fx, y = 0, fz = -.05) => { B['arm' + c].rotation.set(x, y * q, -q * z); B['fore' + c].rotation.set(fx, 0, q * fz); };
      for (const [c, q] of [['R', 1], ['L', -1]]) { const f = -k * q, x = (-f * (.36 + .36 * rn + .16 * sp) + .16 * rn) * sw, el = -.12 - (.16 + .10 * f) * sw * (1 - rn) - (1.42 + .26 * f) * sw * rn; set(c, q, x + br * .01 * q, down - .05 * rn * sw, el, -.30 * rn * sw * (.6 + .4 * f), -.05); }
      if (P === 'carry') { set('R', 1, -.95, .30, -.75); set('L', -1, -.95, .30, -.75); } else if (P === 'talk') { set('R', 1, -.35 + Math.sin(t * 2.3 + id) * .16, .2, -1.05 + Math.sin(t * 3.7 + id) * .25); } else if (P === 'cheer') { const e = Math.sin(t * 7 + id) * .18; set('R', 1, -2.75 + e, .1, -.35); set('L', -1, -2.75 - e, .1, -.35); root.position.y += Math.abs(Math.sin(t * 5 + id)) * .07; } else if (P === 'worry') { set('R', 1, -.75, -.05, -2.0); set('L', -1, -.35, -.15, -1.45); B.head.rotation.x += .16; } else if (P === 'hips') { set('R', 1, .28, -.22, -.25); set('L', -1, .28, -.22, -.25); B.foreR.rotation.z = -1.5; B.foreL.rotation.z = 1.5; } else if (P === 'glide') { set('R', 1, -2.86, .16, -.2); set('L', -1, -2.86, .16, -.2); const q = Math.sin(t * 2.1) * .06; root.position.y = hy; root.rotation.set(.34, 0, 0); B.spine.rotation.set(-.08, 0, 0); B.chest.rotation.set(-.1, 0, 0); B.head.rotation.set(-.2, look, 0); for (const [c, d] of [['R', q], ['L', -q]]) { B['leg' + c].rotation.set(.16 + d, 0, 0); B['shin' + c].rotation.x = .42 - d; B['foot' + c].rotation.x = .45; } } else if (P === 'ride') { const q = Math.sin(t * 5) * .03; set('R', 1, -.95 + q, .1, -.55); set('L', -1, -.95 - q, .1, -.55); root.position.y = hy - .05; root.rotation.set(.1, 0, 0); for (const [c, d] of [['R', -.32], ['L', .02]]) { B['leg' + c].rotation.set(-.22 + d * .4, 0, c === 'R' ? -.12 : .12); B['shin' + c].rotation.x = .42; B['foot' + c].rotation.x = -.28; } } else if (P === 'jump') { set('R', 1, -.5, .5, -.9); set('L', -1, .35, .5, -.7); root.position.y = hy; B.legR.rotation.x = -.75; B.shinR.rotation.x = .95; B.legL.rotation.x = .2; B.shinL.rotation.x = .6; B.footR.rotation.x = B.footL.rotation.x = .3; } else if (P === 'point') { set('R', 1, -1.45, .25, -.05); }
    } };
}
