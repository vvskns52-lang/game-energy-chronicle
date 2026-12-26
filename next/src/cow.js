// 들판의 소. 거리장으로 몸통·목·머리를 이음매 없이 빚고, 얼룩은 겉면을 따라 감긴다.
import * as THREE from 'three';
import { El, Cap, U, sculpt, tube } from './bossart.js';
import { mk, std } from './build3d.js';
export const COW = { cell: .052 }; // 겉면 칸 크기(m). 태블릿에서는 main.js가 키운다
const { abs, sin, cos, min, max, hypot } = Math, cl = (v, a = 0, b = 1) => max(a, min(b, v)), ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const W = [1, 1, 1], PINK = [.93, .62, .56], HOOF = [.2, .16, .14], mx = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
// 털빛: [바탕, 얼룩]. 세로 칸마다 한 털빛, 마지막 칸은 뿔·눈처럼 칠한 색을 그대로 쓰는 흰 칸
const COAT = [['#f3ede2', '#3b2c28'], ['#b08a60', '#8a603c'], ['#f1e6d6', '#a65a34'], ['#ffffff', '#ffffff']], row = i => (i + .5) / COAT.length;
let mat; const coatM = () => { if (mat) return mat; const c = document.createElement('canvas'); c.width = 128; c.height = 4; const x = c.getContext('2d'); COAT.forEach(([a, b], i) => { x.fillStyle = a; x.fillRect(0, 3 - i, 64, 1); x.fillStyle = b; x.fillRect(64, 3 - i, 64, 1); }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return mat = std('#fff', .92, { map: t, vertexColors: true }); };
// 다리: 앞다리는 곧고, 뒷다리는 무릎 뒤로 꺾인다
const foreleg = (x, y, z) => U(Cap(x, y, z, [.23, 1, .56, .15], [.24, .52, .6, .088]), Cap(x, y, z, [.24, .52, .6, .088], [.24, .1, .58, .066]), .06);
const hindleg = (x, y, z) => U(U(Cap(x, y, z, [.24, 1.08, -.62, .22], [.26, .66, -.58, .12]), Cap(x, y, z, [.26, .66, -.58, .11], [.25, .47, -.8, .08]), .1), Cap(x, y, z, [.25, .47, -.8, .076], [.25, .1, -.74, .066]), .05);
const trunk = (x, y, z) => { let d = El(x, y - 1.13, z + .06, .45, .45, .84); d = U(d, El(x - .16, y - 1.16, z - .52, .24, .42, .32), .16); d = U(d, El(x - .19, y - 1.22, z + .66, .23, .34, .32), .16); d = U(d, El(x - .25, y - 1.47, z + .56, .08, .07, .13), .12); d = U(d, Cap(x, y, z, [0, 1.52, .5, .1], [0, 1.5, -.86, .09]), .12); return U(d, El(x, y - .86, z - .7, .16, .22, .22), .18); };
const udder = (x, y, z) => U(El(x, y - .68, z + .34, .19, .15, .22), min(Cap(x, y, z, [.08, .6, -.25, .034], [.085, .5, -.25, .026]), Cap(x, y, z, [.08, .6, -.44, .034], [.085, .5, -.44, .026])), .05);
const stand = (X, y, z) => { const x = abs(X); return U(U(trunk(x, y, z), min(foreleg(x, y, z), hindleg(x, y, z)), .13), udder(x, y, z), .07); };
// 엎드린 소: 몸통이 땅에 닿아 퍼지고, 다리는 접어 배 밑에 둔다
const LIE = .72, lie = (X, y, z) => { const x = abs(X); let d = trunk(x * .94, y + LIE, z); d = U(d, El(x, y - .22, z + .1, .5, .24, .8), .16); d = U(d, U(Cap(x, y, z, [.3, .34, .5, .15], [.36, .12, .92, .085]), Cap(x, y, z, [.36, .12, .92, .08], [.27, .08, .56, .062]), .05), .09); return U(d, U(El(x - .38, y - .32, z + .56, .2, .27, .36), Cap(x, y, z, [.5, .13, -.3, .1], [.52, .09, -.78, .065]), .08), .09); };
// 목과 머리. 원점은 어깨 앞, 앞쪽이 +z
const head = (X, y, z) => { const x = abs(X); let d = U(Cap(x, y, z, [0, 0, -.07, .26], [0, .36, .44, .165]), El(x, y - .06, z - .2, .05, .24, .24), .12); d = U(d, El(x, y - .44, z - .62, .165, .17, .2), .1); d = U(d, Cap(x, y, z, [0, .42, .7, .135], [0, .25, 1.02, .108]), .08); d = U(d, El(x - .1, y - .5, z - .74, .07, .05, .08), .05); d = U(d, El(x, y - .22, z - 1.07, .142, .105, .1), .05); return U(d, El(x, y - .14, z - .98, .1, .06, .13), .05); };
// 씨앗마다 다른 얼룩 자리
const field = s => { const r = i => { const v = sin(s * 91.7 + i * 47.3) * 43758.5453; return v - Math.floor(v); }, P = Array.from({ length: 9 }, (_, i) => [(i % 2 ? 1 : -1) * (.25 + r(i) * .3), .75 + r(i + 20) * .8, .95 - i * .235 + r(i + 40) * .12, .2 + r(i + 60) * .2]); return (x, y, z) => { let d = 9; for (const p of P) d = U(d, hypot(x - p[0], (y - p[1]) * .85, z - p[2]) - p[3], .14); return -d + .035 * sin(x * 11 + z * 7 + s) * sin(y * 9 - z * 5) + .02 * sin(z * 19 + y * 13); }; };
const uvOf = (g, coat, f) => { const p = g.attributes.position, n = p.count, u = new Float32Array(n * 2); for (let i = 0; i < n; i++) { u[i * 2] = cl(.5 + f(p.getX(i), p.getY(i), p.getZ(i)) * 1.6, .02, .98); u[i * 2 + 1] = row(coat); } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g; };
const solid = (g, c) => { const n = g.attributes.position.count, C = new THREE.Color(c), a = new Float32Array(n * 3), u = new Float32Array(n * 2).fill(row(3)); for (let i = 0; i < n; i++) { a.set([C.r, C.g, C.b], i * 3); u[i * 2] = .2; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g; };
const join = L => { const K = { position: 3, normal: 3, uv: 2, color: 3 }, o = {}, ix = []; let b = 0; for (const k in K) o[k] = []; for (const g of L) { const n = g.attributes.position.count; for (const k in K) for (const v of g.attributes[k].array) o[k].push(v); if (g.index) for (const i of g.index.array) ix.push(i + b); else for (let i = 0; i < n; i++) ix.push(i + b); b += n; } const h = new THREE.BufferGeometry(); for (const k in K) h.setAttribute(k, new THREE.Float32BufferAttribute(o[k], K[k])); h.setIndex(ix); return h; };
const G = {}, base = k => G[k] ??= (() => { const s = COW.cell;
  if (k === 'head') return sculpt(head, [-.45, -.5, -.45], [.45, .8, 1.3], s * .82, (x, y, z) => { const c = mx(W, PINK, ss(.95, 1.02, z - y * .12)); return [c, c]; });
  const lying = k === 'lie'; return sculpt(lying ? lie : stand, [-.75, -.06, -1.15], [.75, 1.75, 1.15], s, (x, y, z) => { let c = W; if (!lying) { if (y < .15) c = HOOF; else c = mx(W, PINK, cl(ss(.03, -.01, udder(abs(x), y, z)) * ss(.78, .7, y))); } return [c, c]; }); })();
function headG(coat, f, calf) {
  const L = [uvOf(base('head').clone(), coat, (x, y, z) => { return max(f(x, y + 1.25, z + .7), coat === 1 ? -1 : .16 - hypot(abs(x) - .17, (y - .5) * .8, (z - .66) * .7)) - ss(.72, .92, z) * .7; })], sk = COAT[coat][coat === 1 ? 0 : 1];
  for (const e of [-1, 1]) {
    // 눈: 짙은 눈알, 반짝임, 처진 속눈썹
    L.push(solid(new THREE.SphereGeometry(.036, 12, 9).scale(.7, 1.1, 1).translate(e * .142, .465, .8), '#1a1210'), solid(new THREE.SphereGeometry(.011, 6, 5).translate(e * .166, .487, .815), '#ffffff'), solid(new THREE.SphereGeometry(.05, 12, 5, 0, 6.3, 0, 1.15).scale(.75, .9, 1).rotateZ(-e * .5).translate(e * .139, .468, .795), coat ? sk : '#6a5248'));
    L.push(solid(new THREE.SphereGeometry(.026, 8, 6).scale(1, .72, .5).rotateY(e * .45).translate(e * .066, .255, 1.158), '#6b3a38'));
    // 귀: 잎 모양, 안쪽은 분홍
    const ear = (c, a, b, d, z, o) => solid(new THREE.SphereGeometry(1, 12, 8).scale(a, b, d).translate(o, 0, z).rotateZ(-.2).rotateY(e > 0 ? .25 : Math.PI - .25).translate(e * .13, .5, .57), c); L.push(ear(sk, .15, .068, .034, 0, .1275), ear('#e0a294', .108, .044, .02, e * .022, .13));
    if (!calf) L.push(solid(tube([[e * .08, .57, .56, .036], [e * .155, .615, .56, .031], [e * .195, .675, .59, .02], [e * .19, .73, .615, .004]], 10, 7), '#e4d6b4')); }
  L.push(solid(tube([[-.05, .175, 1.165, .006], [0, .163, 1.172, .008], [.05, .175, 1.165, .006]], 6, 5), '#7a4540')); // 입
  for (const [a, b, l] of [[-.05, -.075, .6], [.045, .07, .585], [0, .012, .54]]) L.push(solid(tube([[a, .585, .5, .05], [(a + b) / 2, .628, .62, .046], [b, l, .735, .008]], 8, 8), sk)); // 앞머리
  return join(L); }
const tails = {}, tailG = c => tails[c] ??= join([solid(tube([[0, 0, 0, .042], [0, -.03, -.09, .036], [0, -.25, -.14, .026], [0, -.6, -.11, .02]], 12, 7), COAT[c][0]), solid(tube([[0, -.56, -.112, .02], [0, -.68, -.105, .055], [0, -.8, -.1, .04], [0, -.9, -.1, .004]], 8, 7), COAT[c][1])]);
// kind: 'stand' | 'lie', p: 움직임이 어긋나는 정도
export function makeCow({ coat = 0, seed = 1, kind = 'stand', calf = false, p = 0 }) {
  const g = new THREE.Group(), m = coatM(), low = kind === 'lie', dy = low ? LIE : 0, f = coat === 1 ? (x, y, z) => (y - 1.36) * .9 + .05 * sin(z * 5 + seed) + .03 * sin(x * 9) : field(seed);
  g.add(mk(uvOf(base(kind).clone(), coat, (x, y, z) => f(x, y + dy, z)), m)); const n = new THREE.Group(), t = new THREE.Group(); n.position.set(0, 1.21 - dy, .74); n.add(mk(headG(coat, f, calf), m)); if (calf) n.scale.setScalar(1.18); t.position.set(0, 1.5 - dy, -.88); t.add(mk(tailG(coat), m)); g.add(n, t); if (low) t.rotation.set(.35, 0, .5);
  // 고개: 풀을 뜯다가 이따금 들어 둘레를 보며 되새김질한다
  const pose = t0 => { const k = low ? 0 : ss(-.35, .1, sin(t0 * .16 + p * 2.1)); n.rotation.set(k * (1.31 + .07 * sin(t0 * 2.2 + p)) + (1 - k) * .03 * sin(t0 * 3.1 + p), (1 - k) * .42 * sin(t0 * .37 + p) + k * .14 * sin(t0 * .8 + p), 0); if (!low) t.rotation.z = .3 * sin(t0 * 1.3 + p) * ss(-.2, .7, sin(t0 * .31 + p * 1.7)); }; pose(0);
  return { g, pose }; }
