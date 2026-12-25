// 땅의 모양과 바람. 바람의 세기는 땅 모양에서 계산한다(높고 트인 곳은 세고, 숲 뒤와 골짜기는 약하다).
import * as THREE from 'three';
export const WORLD = 320, N = 256, VILLAGE = new THREE.Vector2(0, 0);
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
export const ss = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}
export const fbm = (x, y) => noise(x, y) * .5 + noise(x * 2.1 + 7, y * 2.1) * .27 + noise(x * 4.3, y * 4.3 + 3) * .15 + noise(x * 8.7, y * 8.7) * .08;
export function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, t = cl(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz), 0, 1);
  return [Math.hypot(px - ax - dx * t, pz - az - dz * t), t];
}
export const PATH = [[14, 74], [9, 52], [3, 34], [2, 16], [0, 0], [13, -15], [25, -13], [32, -24], [40, -20], [45, -31], [51, -37]];
export function pathDist(x, z) { let d = 1e9; for (let i = 0; i < PATH.length - 1; i++) d = Math.min(d, segDist(x, z, ...PATH[i], ...PATH[i + 1])[0]); return d; }
const shore = z => -58 + 9 * Math.sin(z * .045) + 5 * Math.sin(z * .11 + 1);
export function rawH(x, z) {
  let y = 4.2 + (fbm(x * .03, z * .03) - .5) * 5 + (fbm(x * .11, z * .11) - .5) * 1.1;
  const [rd, rt] = segDist(x, z, 34, -92, 70, 14);
  const ridge = Math.exp(-(rd * rd) / (2 * 15 * 15)) * mix(31, 23, rt) * (.86 + .28 * noise(x * .06 + 4, z * .06));
  const hd = Math.hypot(x + 44, z + 52); const head = 14 * Math.exp(-(hd * hd) / (2 * 15 * 15));
  const r = Math.hypot(x, z);
  const far = ss(92, 158, r) * ss(-60, 20, x) * (18 + 40 * fbm(x * .022 + 9, z * .022));
  y += ridge + head + far;
  const flat = 1 - ss(20, 36, r); y = mix(y, 4.1, flat * .95);
  const pd = pathDist(x, z); y -= .12 * (1 - ss(1.2, 2.6, pd));
  const land = ss(-5, 11, x - shore(z)); return mix(-8, y, land);
}
export const H = new Float32Array(N * N);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = rawH((i / (N - 1) - .5) * WORLD, (j / (N - 1) - .5) * WORLD);
const at = (i, j) => H[cl(j, 0, N - 1) * N + cl(i, 0, N - 1)];
export function hAt(x, z) {
  const u = cl((x / WORLD + .5) * (N - 1), 0, N - 1.001), v = cl((z / WORLD + .5) * (N - 1), 0, N - 1.001), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j;
  return mix(mix(at(i, j), at(i + 1, j), f), mix(at(i, j + 1), at(i + 1, j + 1), f), g);
}
export const slopeAt = (x, z) => Math.hypot(hAt(x + 1, z) - hAt(x - 1, z), hAt(x, z + 1) - hAt(x, z - 1)) / 2;
export const forest = (x, z) => ss(.5, .66, fbm(x * .035 + 20, z * .035 + 5)) * ss(30, 44, Math.hypot(x, z)) * (1 - ss(17, 24, hAt(x, z))) * ss(-46, -34, x) * ss(4, 7, pathDist(x, z));

// ── 바람: 언덕 위 가속(주변 평균보다 높은 만큼), 숲·마을에서는 감속 ──
const WN = 80, W = new Float32Array(WN * WN);
for (let j = 0; j < WN; j++) for (let i = 0; i < WN; i++) {
  const x = (i / (WN - 1) - .5) * WORLD, z = (j / (WN - 1) - .5) * WORLD, h = Math.max(0, hAt(x, z)); let m = 0, up = 0;
  for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; m += Math.max(0, hAt(x + Math.cos(a) * 24, z + Math.sin(a) * 24)); }
  for (let k = 1; k < 7; k++) up = Math.max(up, Math.max(0, hAt(x - k * 9, z)) - h);
  const open = 1 - ss(-52, -30, x);
  let v = 5.2 + (h - m / 12) * .42 + h * .075 + open * 1.6 - up * .16 - forest(x, z) * 2.6 - (1 - ss(14, 30, Math.hypot(x, z))) * 1.4;
  W[j * WN + i] = cl(v, 1.6, 13);
}
export function windBase(x, z) {
  const u = cl((x / WORLD + .5) * (WN - 1), 0, WN - 1.01), v = cl((z / WORLD + .5) * (WN - 1), 0, WN - 1.01), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, q = (a, b) => W[b * WN + a];
  return mix(mix(q(i, j), q(i + 1, j), f), mix(q(i, j + 1), q(i + 1, j + 1), f), g);
}
// 풍력 발전기: 3m/s에서 돌기 시작, 12m/s까지 바람 세제곱에 비례, 25m/s 넘으면 멈춰야 한다
export const powerKW = v => v < 3 ? 0 : v >= 25 ? 0 : 2000 * Math.min(1, (v / 12) ** 3);
export const NEED = 1500;

const C = h => new THREE.Color(h);
const cSand = C('#b9a27c'), cG1 = C('#5f7a34'), cG2 = C('#75803f'), cG3 = C('#3f5f33'), cRock = C('#4f5356'), cRock2 = C('#7b7a74'), cPath = C('#a48a66'), cBed = C('#5b6a5a');
export function landColor(x, z, y, sl, out) {
  const n = fbm(x * .05 + 40, z * .05), n2 = noise(x * .6, z * .6);
  out.copy(cG1).lerp(cG2, ss(.4, .68, n)).lerp(cG3, forest(x, z) * .8 + (n2 - .5) * .2);
  out.lerp(cG2, ss(14, 28, y) * .45);
  const st = noise(y * .9 + n * 5, n2 * .6), r = ss(.98, 1.16, sl + (n2 - .5) * .45 + (n - .5) * .5); if (r > 0) out.lerp(st > .5 ? cRock2 : cRock, r);
  out.lerp(cSand, 1 - ss(1.1, 2.3, y + (n2 - .5) * .6)); out.lerp(cBed, 1 - ss(-2.5, .2, y));
  const pd = pathDist(x, z) + (n2 - .5) * .9; const p = Math.max(1 - ss(1.1, 2.1, pd), 1 - ss(5.5, 8.5, Math.hypot(x, z) + (n2 - .5) * 2)); out.lerp(cPath, p * .9);
  out.offsetHSL(0, 0, (n2 - .5) * .035); return p;
}
export const heightTex = (() => {
  const d = new Uint16Array(N * N * 4), e = new Uint16Array(N * N * 4), hf = THREE.DataUtils.toHalfFloat, c = new THREE.Color();
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i / (N - 1) - .5) * WORLD, z = (j / (N - 1) - .5) * WORLD, y = at(i, j), sl = slopeAt(x, z), k = (j * N + i) * 4;
    const p = landColor(x, z, y, sl, c);
    const dens = ss(1.6, 2.6, y) * (1 - ss(.7, .95, sl)) * (1 - p) * (1 - ss(8, 0, Math.min(8, Math.hypot(x, z))) * .0);
    d[k] = hf(y); d[k + 1] = hf(dens); d[k + 2] = hf(windBase(x, z)); d[k + 3] = hf(1);
    e[k] = hf(c.r); e[k + 1] = hf(c.g); e[k + 2] = hf(c.b); e[k + 3] = hf(1);
  }
  const mk = a => { const t = new THREE.DataTexture(a, N, N, THREE.RGBAFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  return { h: mk(d), c: mk(e) };
})();
