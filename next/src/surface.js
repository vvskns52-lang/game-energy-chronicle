// 땅의 살결. 바위와 흙 무늬를 규칙으로 만들어 색·기울기·높이를 한 장에 담고, 구석 어둠 지도와 섬 둘레의 먼 산을 만든다.
import * as THREE from 'three';
import { WORLD, N, H, REG, hAt, fbm, noise, ss, mix } from './land.js';
const h = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
// 이어 붙여도 이음매가 없는 노이즈(p칸마다 되풀이)
const pn = (x, y, p) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), q = (a, b) => h(((a % p) + p) % p + p * 3, ((b % p) + p) % p); return mix(mix(q(i, j), q(i + 1, j), u), mix(q(i, j + 1), q(i + 1, j + 1), u), v); };
// 칸마다 점을 하나씩 두고 가까운 점과 둘째로 가까운 점을 찾는다(깨진 바위와 자갈)
const cell = (x, y, p, sx = 1) => { const i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9, id = [0, 0], dx = 0, dy = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const ci = ((i + u) % p + p) % p, cj = ((j + v) % p + p) % p, ex = i + u + h(ci + 9, cj) - x, ey = j + v + h(ci, cj + 17) - y, d = Math.hypot(ex * sx, ey); if (d < a) { b = a; a = d; id = [ci, cj]; dx = ex; dy = ey; } else if (d < b) b = d; } return [a, b, h(id[0] * 1.3, id[1] * 2.1), h(id[0] + 31, id[1]), dx, dy]; };
// 한 장에 담는 것: R 밝기, G·B 기울기(노멀), A 높이
function pack(S, f, k) {
  const e = new Float32Array(S * S), l = new Float32Array(S * S), d = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const [a, b] = f(x / S, y / S); e[y * S + x] = a; l[y * S + x] = b; }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, gx = e[y * S + (x + 1) % S] - e[y * S + (x + S - 1) % S], gy = e[((y + 1) % S) * S + x] - e[((y + S - 1) % S) * S + x], q = i * 4, c = v => Math.max(0, Math.min(255, v * 255)); d[q] = c(l[i]); d[q + 1] = c(.5 - gx * k); d[q + 2] = c(.5 - gy * k); d[q + 3] = c(e[i]); }
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
let rockT, soilT, ripT;
// 바위: 비스듬히 깨진 면이 층층이 쌓인 모양
export const rockTex = () => rockT ??= pack(256, (u, v) => { const w = (pn(u * 4, v * 4, 4) - .5) * .9, [a, b, r, s, dx, dy] = cell(u * 4 + w, v * 9 + w * .8, 36, 1.5), [a2, b2, r2] = cell(u * 13 + w, v * 17, 221); const crack = ss(0, .16, b - a), e = .30 + r * .34 + dx * (s - .5) * .55 + dy * (r - .35) * .5 + r2 * .07 + (pn(u * 24, v * 24, 24) - .5) * .05; return [e * (.68 + .32 * crack), .42 + r * .30 + (s - .5) * .14 + (r2 - .5) * .14 - (1 - crack) * .12 - (1 - ss(0, .12, b2 - a2)) * .05]; }, 2.6);
// 흙: 잔자갈이 박힌 다져진 흙
export const soilTex = () => soilT ??= pack(256, (u, v) => { const [a, b, r, s] = cell(u * 14, v * 14, 14), on = r > .62 ? ss(.46, .2, a) * (.4 + s * .6) : 0, n = pn(u * 6, v * 6, 6) * .6 + pn(u * 22, v * 22, 22) * .4; return [n * .35 + on * .45, .42 + n * .26 + on * (.10 + s * .22)]; }, 2.2);

// 땅에 얹는 얼룩용 난수 그림. 계산으로 만들던 노이즈를 한 번 읽는 것으로 바꾼다
let nT; export const noiseTex = () => { if (nT) return nT; const d = new Uint8Array(65536); let s = 4711; for (let i = 0; i < 65536; i++) d[i] = (s = (s * 48271) % 2147483647) >> 8 & 255; nT = new THREE.DataTexture(d, 256, 256, THREE.RedFormat); nT.wrapS = nT.wrapT = THREE.RepeatWrapping; nT.magFilter = nT.minFilter = THREE.LinearFilter; nT.needsUpdate = true; return nT; };
// 물결: 아래로 길게 늘어난 잔물결. 흐름 지도를 따라 흘려보낸다
export const rippleTex = () => ripT ??= pack(256, (u, v) => { const w = pn(u * 4 + 1, v * 4, 4) * .8, n = pn(u * 7 + w, v * 5 + w, 35) * .55 + pn(u * 16 + w * 2, v * 11, 176) * .3 + pn(u * 34, v * 23, 782) * .15; return [n, n]; }, 3.2);
// 돌·콘크리트처럼 한 가지 색이던 재질에 바위 무늬를 입힌다. 보는 위치가 아니라 땅 위의 자리로 무늬를 정한다
export function rocky(m, sc = .3, k = 1) { const old = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { old?.call(m, s, r); s.uniforms.rT = { value: rockTex() }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D rT;').replace('#include <lights_physical_fragment>', `#ifdef USE_FOG\n{vec3 gn=inverseTransformDirection(normal,viewMatrix),ga=abs(gn);vec3 q=vFogP*${sc.toFixed(3)};vec4 a=ga.y>max(ga.x,ga.z)?texture2D(rT,q.xz):ga.x>ga.z?texture2D(rT,q.zy):texture2D(rT,q.xy);diffuseColor.rgb*=mix(1.,.42+a.r*1.12,${k.toFixed(2)});normal=normalize(normal+(viewMatrix*vec4((ga.x>ga.z?vec3(0.,a.b-.5,a.g-.5):vec3(a.g-.5,a.b-.5,0.))*${(k * 1.2).toFixed(2)},0.)).xyz);}\n#endif\n#include <lights_physical_fragment>`); }; m.customProgramCacheKey = () => 'rocky' + sc + k; return m; }

// ── 구석 어둠: 둘레보다 움푹한 곳과, 집·담·나무·바위가 땅에 닿는 곳을 어둡게 한다 ──
const AN = 512; let aoD, aoT;
export const aoTex = () => aoT;
export function makeAO() {
  aoD = new Float32Array(AN * AN); const low = new Float32Array(N * N), at = (i, j) => H[Math.max(0, Math.min(N - 1, j)) * N + Math.max(0, Math.min(N - 1, i))];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let o = 0; for (const [r, w] of [[2, .45], [5, .55]]) { let s = 0; for (let k = 0; k < 8; k++) { const a = k * .785; s += Math.max(0, Math.min(1.2, (at(i + Math.round(Math.cos(a) * r), j + Math.round(Math.sin(a) * r)) - at(i, j)) / (r * 1.25))); } o += s / 8 * w; } low[j * N + i] = 1 - Math.min(.55, o * .95); }
  for (let j = 0; j < AN; j++) for (let i = 0; i < AN; i++) { const u = (i + .5) / AN * (N - 1), v = (j + .5) / AN * (N - 1), a = Math.floor(u), b = Math.floor(v), f = u - a, g = v - b, q = (x, y) => low[Math.min(N - 1, y) * N + Math.min(N - 1, x)]; aoD[j * AN + i] = mix(mix(q(a, b), q(a + 1, b), f), mix(q(a, b + 1), q(a + 1, b + 1), f), g); }
  aoT?.dispose(); aoT = new THREE.DataTexture(new Uint8Array(AN * AN), AN, AN, THREE.RedFormat); aoT.unpackAlignment = 1; aoT.magFilter = aoT.minFilter = THREE.LinearFilter; bake(); return aoT;
}
const bake = () => { const a = aoT.image.data; for (let i = 0; i < a.length; i++) a[i] = Math.max(0, Math.min(1, aoD[i])) * 255; aoT.needsUpdate = true; };
// list: solid.js의 동그라미와 돌린 네모, 또는 [x, z, 반지름]
export function touchAO(list, k = .5, wide = 1.7) {
  const m = WORLD / AN; for (const s of list) { const p = s.length ? { x: s[0], z: s[1], r: s[2], R: s[2] } : s, R = p.R + wide, i0 = Math.max(0, Math.floor((p.x - R) / m + AN / 2)), i1 = Math.min(AN - 1, Math.ceil((p.x + R) / m + AN / 2)), j0 = Math.max(0, Math.floor((p.z - R) / m + AN / 2)), j1 = Math.min(AN - 1, Math.ceil((p.z + R) / m + AN / 2));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = (i + .5 - AN / 2) * m - p.x, dz = (j + .5 - AN / 2) * m - p.z; let d; if (p.w === undefined) d = Math.hypot(dx, dz) - p.r; else { const u = Math.abs(dx * p.c - dz * p.s) - p.w, v = Math.abs(dx * p.s + dz * p.c) - p.d; d = Math.hypot(Math.max(0, u), Math.max(0, v)); } const e = k * (1 - ss(-.2, wide, d)); if (e > 0) aoD[j * AN + i] = Math.min(aoD[j * AN + i], (aoD[j * AN + i] * .35 + .65) * (1 - e)); } }
  bake();
}

// ── 먼 산: 놀이판 가장자리에서 끊기지 않고 이어지는 노이즈 지형 ──
export function makeFar(scene) {
  const id = REG.id, A = 176, D = [0, 6, 16, 30, 50, 76, 108, 146, 190, 240, 300, 370, 450], P = [], K = [], I = [], c = new THREE.Color(), hw = WORLD / 2 - .7;
  const pal = { coast: ['#5f8f45', '#7d9a55', '#77786f'], valley: ['#41663c', '#5d7f4a', '#73796f'], plain: ['#6f9446', '#8aa354', '#7f8176'], volcano: ['#c9d6de', '#dfe8ee', '#69707a'] }[id].map(q => new THREE.Color(q)), amp = { coast: 62, valley: 120, plain: 46, volcano: 96 }[id];
  const peak = (x, z) => { const r1 = 1 - Math.abs(2 * noise(x * .0085 + 3, z * .0085 + 8) - 1), r2 = 1 - Math.abs(2 * noise(x * .021 + 9, z * .021) - 1); return r1 * r1 * .62 + r1 * r2 * .3 + fbm(x * .03, z * .03) * .16; };
  for (let j = 0; j < D.length; j++) for (let i = 0; i < A; i++) {
    const a = i / A * 6.28319, u = Math.cos(a), v = Math.sin(a), q = Math.max(Math.abs(u), Math.abs(v)), ex = u / q * hw, ez = v / q * hw, x = ex + u * D[j], z = ez + v * D[j], e = hAt(ex, ez); let y = e, sea = id === 'coast' ? ss(20, -70, x - Math.abs(z) * .12) : 0;
    const k = ss(0, id === 'plain' ? 170 : 90, D[j]), fall = 1 - ss(260, 450, D[j]) * .45; let m = (id === 'plain' ? 8 : 18) + amp * peak(x, z) * fall; if (sea) { const isle = ss(.60, .78, noise(x * .012 + 40, z * .012)) * ss(110, 200, D[j]); m = mix(m, -12 + isle * 46 * (.5 + fbm(x * .03, z * .03)), sea); } if (j) y = mix(e, m, k);
    P.push(x, y, z);
  }
  for (let j = 0; j < D.length - 1; j++) for (let i = 0; i < A; i++) { const a = j * A + i, b = j * A + (i + 1) % A, d = a + A, e = b + A; I.push(a, b, d, b, e, d); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) { const y = P[i * 3 + 1], up = n.getY(i), f = noise(P[i * 3] * .05, P[i * 3 + 2] * .05); c.copy(pal[0]).lerp(pal[1], f).lerp(pal[2], ss(.80, .62, up + (f - .5) * .1)); if (y < 1) c.lerp(new THREE.Color('#a8956f'), .6); K.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })); o.frustumCulled = false; scene.add(o); return o;
}
