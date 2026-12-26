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
export const PATH = [];
export function pathDist(x, z) { let d = 1e9; for (let i = 0; i < PATH.length - 1; i++) d = Math.min(d, segDist(x, z, ...PATH[i], ...PATH[i + 1])[0]); if (REG.spur) d = Math.min(d, segDist(x, z, REG.spur[0][0], REG.spur[0][1], REG.spur[1][0], REG.spur[1][1])[0]); return d; }
export let REG = null;
// ── 지역마다 다른 땅 ──
const shore = z => -58 + 9 * Math.sin(z * .045) + 5 * Math.sin(z * .11 + 1);
export const riverX = z => 32 + 5 * Math.sin(z * .035 + .6) - 10 * ss(-40, -110, z);
export const riverY = z => mix(.9, 2.6, ss(150, -10, z)) + 3.6 * ss(-14, -54, z) + 13.5 * ss(-56, -63, z) + 5 * ss(-64, -106, z) + 8.5 * ss(-108, -114, z) + 6 * ss(-115, -160, z);
export const hasRiver = () => REG.id === 'valley';
export const FIELD = (x, z) => { const r = Math.hypot(x, z); return ss(27, 30, r) * ss(-44, -40, z) * ss(-100, -96, x) * ss(100, 96, x) * ss(108, 104, z) * ss(2.2, 3.2, pathDist(x, z)); };
export const plot = (x, z) => { const u = x / 17, v = z / 12.5; return [Math.floor(u), Math.floor(v), Math.min((u - Math.floor(u)) * 17, (1 - u + Math.floor(u)) * 17, (v - Math.floor(v)) * 12.5, (1 - v + Math.floor(v)) * 12.5)]; };
export const HEAT = [[40, -36, 215, 12], [-50, -30, 188, 13], [66, 26, 158, 13]];
export const heatAt = (x, z) => REG.id !== 'volcano' ? 28 : 34 + 16 * noise(x * .05, z * .05) + HEAT.reduce((a, [hx, hz, t, s]) => Math.max(a, (t - 34) * Math.exp(-((x - hx) ** 2 + (z - hz) ** 2) / (2 * s * s))), 0);
const rough = (x, z) => (fbm(x * .03, z * .03) - .5) * 5 + (fbm(x * .11, z * .11) - .5) * 1.1;
const SHAPE = {
  coast(x, z, r) {
    let y = 4.2 + rough(x, z); const [rd, rt] = segDist(x, z, 34, -92, 70, 14);
    y += Math.exp(-(rd * rd) / 450) * mix(31, 23, rt) * (.86 + .28 * noise(x * .06 + 4, z * .06)) + 14 * Math.exp(-((x + 44) ** 2 + (z + 52) ** 2) / 450) + ss(92, 158, r) * ss(-60, 20, x) * (18 + 40 * fbm(x * .022 + 9, z * .022));
    return [y, y => mix(-8, y, ss(-5, 11, x - shore(z)))];
  },
  valley(x, z, r) {
    const rx = riverX(z), L = riverY(z), d = Math.abs(x - rx), side = x < rx ? Math.max(0, rx - x - mix(13, 58, ss(-78, -24, z))) : Math.max(0, x - rx - 9), n = fbm(x * .025 + 3, z * .025);
    let y = L + 1.3 + ss(4, 16, d) * .8 + rough(x, z) * .45 + (1 - Math.exp(-side / 40)) * (48 + 34 * n) + side * .12 + (noise(x * .07, z * .07) - .5) * Math.min(7, side * .25);
    const s = ss(24, 12, Math.hypot(x + 66, z + 58)); y = mix(y, 33, s); let bd = 99, bh = 0; for (const L of [REG.ramp, REG.spur]) for (let i = 0; i < L.length - 1; i++) { const [q, t] = segDist(x, z, L[i][0], L[i][1], L[i + 1][0], L[i + 1][1]); if (q < bd) { bd = q; bh = mix(L[i][2], L[i + 1][2], t); } } y = mix(y, bh, 1 - ss(2.6, 10, bd));
    return [y, y => mix(y, L - .95, 1 - ss(2.4, 5.4, d))];
  },
  plain(x, z, r) {
    let y = 4.2 + (fbm(x * .02, z * .02) - .5) * 2.2; y += 15 * Math.exp(-((x + 72) ** 2 + (z + 74) ** 2) / 700) + ss(112, 165, r) * (9 + 30 * fbm(x * .02 + 9, z * .02));
    const f = FIELD(x, z), [i, j, e] = plot(x, z); if (f > 0) { y = mix(y, 4.1 + (hash(i, j) - .5) * .5 + ((1 - ss(.35, .8, e)) * .34), f); } return [y, y => y];
  },
  volcano(x, z, r) {
    const vx = x - 58, vz = z + 112, v = Math.hypot(vx, vz), a = Math.atan2(vz, vx); let y = 4.2 + rough(x, z) * 1.25 + 74 * Math.exp(-v / 44) * (1 + .10 * Math.sin(a * 7 + v * .06)) - 26 * Math.exp(-(v * v) / 130) + ss(98, 158, r) * (14 + 34 * fbm(x * .022 + 2, z * .022)) + 13 * Math.exp(-((x + 80) ** 2 + (z - 18) ** 2) / 420);
    return [y, y => y];
  } };
export function rawH(x, z) { const r = Math.hypot(x, z); let [y, end] = SHAPE[REG.id](x, z, r); y = mix(y, 4.1, (1 - ss(20, 36, r)) * .95); y = mix(y, 4.15, 1 - ss(10, 19, Math.hypot(x - REG.spot[0], z - REG.spot[1]))); y -= .12 * (1 - ss(1.2, 2.6, pathDist(x, z))); return end(y); }
export const H = new Float32Array(N * N);
const at = (i, j) => H[cl(j, 0, N - 1) * N + cl(i, 0, N - 1)];
export function hAt(x, z) {
  const u = cl((x / WORLD + .5) * (N - 1), 0, N - 1.001), v = cl((z / WORLD + .5) * (N - 1), 0, N - 1.001), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j;
  return mix(mix(at(i, j), at(i + 1, j), f), mix(at(i, j + 1), at(i + 1, j + 1), f), g);
}
export const slopeAt = (x, z) => Math.hypot(hAt(x + 1, z) - hAt(x - 1, z), hAt(x, z + 1) - hAt(x, z - 1)) / 2;
export const forest = (x, z) => { const w = REG.wood, r = Math.hypot(x, z), y = hAt(x, z); let f = ss(w[0], w[0] + .16, fbm(x * .035 + 20, z * .035 + 5)) * ss(30, 44, r) * (1 - ss(w[1], w[1] + 8, y)) * ss(4, 7, pathDist(x, z)); if (REG.id === 'coast') f *= ss(-46, -34, x); if (REG.id === 'valley') f *= ss(6, 11, Math.abs(x - riverX(z))) * ss(10, 16, Math.hypot(x + 66, z + 58)); if (REG.id === 'plain') f *= 1 - FIELD(x, z); if (REG.id === 'volcano') f *= 1 - ss(70, 100, heatAt(x, z)); return f; };

// ── 바람: 언덕 위 가속(주변 평균보다 높은 만큼), 숲·마을에서는 감속 ──
const WN = 80, W = new Float32Array(WN * WN);
function calcWind() { for (let j = 0; j < WN; j++) for (let i = 0; i < WN; i++) {
  const x = (i / (WN - 1) - .5) * WORLD, z = (j / (WN - 1) - .5) * WORLD, h = Math.max(0, hAt(x, z)); let m = 0, up = 0;
  for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; m += Math.max(0, hAt(x + Math.cos(a) * 24, z + Math.sin(a) * 24)); }
  for (let k = 1; k < 7; k++) up = Math.max(up, Math.max(0, hAt(x - k * 9, z)) - h);
  const [b, kr, kh, top] = REG.wind, open = REG.id === 'coast' ? 1 - ss(-52, -30, x) : 0;
  W[j * WN + i] = cl(b + (h - m / 12) * kr + h * kh + open * 1.6 - up * .16 - forest(x, z) * 2.6 - (1 - ss(14, 30, Math.hypot(x, z))) * 1.4, 1.2, top);
} }
export function windBase(x, z) {
  const u = cl((x / WORLD + .5) * (WN - 1), 0, WN - 1.01), v = cl((z / WORLD + .5) * (WN - 1), 0, WN - 1.01), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, q = (a, b) => W[b * WN + a];
  return mix(mix(q(i, j), q(i + 1, j), f), mix(q(i, j + 1), q(i + 1, j + 1), f), g);
}
// 풍력 발전기: 3m/s에서 돌기 시작, 12m/s까지 바람 세제곱에 비례, 25m/s 넘으면 멈춰야 한다
export const powerKW = v => v < 3 ? 0 : v >= 25 ? 0 : 2000 * Math.min(1, (v / 12) ** 3);

const C = h => new THREE.Color(h);
const cSand = C('#b9a27c'), cG1 = C('#6f9a3c'), cG2 = C('#93a84a'), cG3 = C('#4d7f3e'), cRock = C('#5f676c'), cRock2 = C('#8c8c84'), cPath = C('#a48a66'), cBed = C('#5b6a5a');
 const cSnow = C('#e4ebf0'), cAsh = C('#33302f'), cWarmG = C('#5c5a3a'), cRice = [C('#a89a3c'), C('#7f9440'), C('#bfa548'), C('#6b8a3c')], cBund = C('#6f7a3a'), cBare = C('#8d8468'), cDk = C('#3c5a34');
export function landColor(x, z, y, sl, out) {
  const id = REG.id, n = fbm(x * .05 + 40, z * .05), n2 = noise(x * .6, z * .6), sn = id === 'volcano';
  out.copy(cG1).lerp(cG2, ss(.4, .68, n)).lerp(cG3, forest(x, z) * .8 + (n2 - .5) * .2); if (id === 'valley') out.lerp(cDk, .45);
  out.lerp(cG2, ss(14, 28, y) * .45); let melt = 0;
  if (id === 'plain') { const f = FIELD(x, z), [i, j, e] = plot(x, z); if (f > 0) { const c = cRice[Math.floor(hash(i * 3.1, j * 1.7) * 4)]; out.lerp(c, f * .9); out.lerp(cBund, f * (1 - ss(.4, .9, e)) * .8); } out.lerp(cBare, ss(-44, -50, z) * ss(-104, -90, z) * ss(-40, -32, x) * ss(92, 80, x) * (.55 + .5 * n2)); }
  const st = noise(y * .9 + n * 5, n2 * .6), r = ss(.98, 1.16, sl + (n2 - .5) * .45 + (n - .5) * .5); landColor.rock = r; out.lerp(st > .5 ? cRock2 : cRock, r * .25); // 바위는 셰이더가 무늬를 입혀 그린다
  if (sn) { melt = ss(72, 118, heatAt(x, z) + (n2 - .5) * 34); out.lerp(cSnow, (1 - melt) * (1 - ss(.75, 1.0, sl + (n2 - .5) * .5) * .9)); out.lerp(cAsh, melt * .55 + ss(.85, 1.1, sl) * .4); out.lerp(cWarmG, melt * .35 * n2); }
  if (id === 'coast') { out.lerp(cSand, 1 - ss(1.1, 2.3, y + (n2 - .5) * .6)); out.lerp(cBed, 1 - ss(-2.5, .2, y)); }
  if (id === 'valley') { const d = Math.abs(x - riverX(z)) + (n2 - .5) * 1.4; out.lerp(cRock2, (1 - ss(3.6, 6.6, d)) * .85); }
  const pd = pathDist(x, z) + (n2 - .5) * .9; const p = Math.max(1 - ss(1.1, 2.1, pd), 1 - ss(5.5, 8.5, Math.hypot(x, z) + (n2 - .5) * 2)); out.lerp(cPath, p * (sn ? .6 : .9));
  out.offsetHSL(0, 0, (n2 - .5) * .035); landColor.bare = sn ? 1 - melt * .5 : id === 'valley' ? 1 - ss(5, 8, Math.abs(x - riverX(z))) : 0; return p;
}
export let heightTex = null;
export function buildTex(TN = 512) {
  const d = new Uint16Array(N * N * 4), e = new Uint8Array(TN * TN * 4), hf = THREE.DataUtils.toHalfFloat, c = new THREE.Color();
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i / (N - 1) - .5) * WORLD, z = (j / (N - 1) - .5) * WORLD, y = at(i, j), sl = slopeAt(x, z), k = (j * N + i) * 4, p = landColor(x, z, y, sl, c);
    const dens = ss(1.6, 2.6, y) * (1 - ss(.7, .95, sl)) * (1 - p) * (1 - landColor.bare) * (REG.id === 'volcano' ? 1 - ss(118, 165, heatAt(x, z)) : 1);
    d[k] = hf(y); d[k + 1] = hf(dens); d[k + 2] = hf(windBase(x, z)); d[k + 3] = hf(p);
  }
  // 색은 두 배 촘촘하게. 네 번째 칸에는 바위가 드러난 정도를 담는다
  for (let j = 0; j < TN; j++) for (let i = 0; i < TN; i++) { const x = ((i + .5) / TN - .5) * WORLD, z = ((j + .5) / TN - .5) * WORLD, k = (j * TN + i) * 4; landColor(x, z, hAt(x, z), slopeAt(x, z), c); c.convertLinearToSRGB(); e[k] = c.r * 255; e[k + 1] = c.g * 255; e[k + 2] = c.b * 255; e[k + 3] = landColor.rock * 255; }
  const mk = (a, n, ty) => { const t = new THREE.DataTexture(a, n, n, THREE.RGBAFormat, ty); if (n === TN) t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  if (heightTex) { heightTex.h.dispose(); heightTex.c.dispose(); } heightTex = { h: mk(d, N, THREE.HalfFloatType), c: mk(e, TN, THREE.UnsignedByteType) };
}
export function setRegion(reg) { REG = reg; PATH.length = 0; PATH.push(...reg.path); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = rawH((i / (N - 1) - .5) * WORLD, (j / (N - 1) - .5) * WORLD); calcWind(); }
