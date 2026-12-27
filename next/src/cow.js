// 들판의 소. 거리장으로 몸통·목·머리를 이음매 없이 빚고, 얼룩은 겉면을 따라 감긴다.
import * as THREE from 'three';
import { El, Cap, U, sculpt, tube } from './bossart.js';
import { mk, std } from './build3d.js'; import { slab } from './solid.js';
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
// 목과 머리. 원점은 어깨 앞, 앞쪽이 +z
const head = (X, y, z) => { const x = abs(X); let d = U(Cap(x, y, z, [0, 0, -.07, .26], [0, .36, .44, .165]), El(x, y - .06, z - .2, .05, .24, .24), .12); d = U(d, El(x, y - .44, z - .62, .165, .17, .2), .1); d = U(d, Cap(x, y, z, [0, .42, .7, .135], [0, .25, 1.02, .108]), .08); d = U(d, El(x - .1, y - .5, z - .74, .07, .05, .08), .05); d = U(d, El(x, y - .22, z - 1.07, .142, .105, .1), .05); return U(d, El(x, y - .14, z - .98, .1, .06, .13), .05); };
// 씨앗마다 다른 얼룩 자리
const field = s => { const r = i => { const v = sin(s * 91.7 + i * 47.3) * 43758.5453; return v - Math.floor(v); }, P = Array.from({ length: 9 }, (_, i) => [(i % 2 ? 1 : -1) * (.25 + r(i) * .3), .75 + r(i + 20) * .8, .95 - i * .235 + r(i + 40) * .12, .2 + r(i + 60) * .2]); return (x, y, z) => { let d = 9; for (const p of P) d = U(d, hypot(x - p[0], (y - p[1]) * .85, z - p[2]) - p[3], .14); return -d + .035 * sin(x * 11 + z * 7 + s) * sin(y * 9 - z * 5) + .02 * sin(z * 19 + y * 13); }; };
const uvOf = (g, coat, f) => { const p = g.attributes.position, n = p.count, u = new Float32Array(n * 2); for (let i = 0; i < n; i++) { u[i * 2] = cl(.5 + f(p.getX(i), p.getY(i), p.getZ(i)) * 1.6, .02, .98); u[i * 2 + 1] = row(coat); } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g; };
const solid = (g, c) => { const n = g.attributes.position.count, C = new THREE.Color(c), a = new Float32Array(n * 3), u = new Float32Array(n * 2).fill(row(3)); for (let i = 0; i < n; i++) { a.set([C.r, C.g, C.b], i * 3); u[i * 2] = .2; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g; };
const join = L => { const K = { position: 3, normal: 3, uv: 2, color: 3 }, o = {}, ix = []; let b = 0; for (const k in K) o[k] = []; for (const g of L) { const n = g.attributes.position.count; for (const k in K) for (const v of g.attributes[k].array) o[k].push(v); if (g.index) for (const i of g.index.array) ix.push(i + b); else for (let i = 0; i < n; i++) ix.push(i + b); b += n; } const h = new THREE.BufferGeometry(); for (const k in K) h.setAttribute(k, new THREE.Float32BufferAttribute(o[k], K[k])); h.setIndex(ix); return h; };
const G = {}, base = k => G[k] ??= (() => { const s = COW.cell;
  if (k === 'head') return sculpt(head, [-.45, -.5, -.45], [.45, .8, 1.3], s * .82, (x, y, z) => { const c = mx(W, PINK, ss(.95, 1.02, z - y * .12)); return [c, c]; });
  return sculpt(stand, [-.75, -.06, -1.15], [.75, 1.75, 1.15], s, (x, y, z) => { const c = y < .15 ? HOOF : mx(W, PINK, cl(ss(.03, -.01, udder(abs(x), y, z)) * ss(.78, .7, y))); return [c, c]; }); })();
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
// ── 뼈대: 다리마다 위 마디와 아래 마디 ──
const LEG = [[-1, .57, .95, .52, .6], [1, .57, .95, .52, .6], [-1, -.64, 1, .48, -.79], [1, -.64, 1, .48, -.79]]; // [왼쪽·오른쪽, 엉덩 관절 z, 높이, 무릎 높이, 무릎 z]
const boned = g => { const p = g.attributes.position, n = p.count, I = new Uint16Array(n * 4), K = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const X = p.getX(i), x = abs(X), y = p.getY(i), z = p.getZ(i), l = (z > -.1 ? 0 : 2) + (X > 0 ? 1 : 0), w = y > 1 ? 0 : ss(-.01, .15, trunk(x, y, z)) * ss(0, .06, udder(x, y, z)), kn = ss(LEG[l][3] + .07, LEG[l][3] - .07, y); I.set([0, 1 + l * 2, 2 + l * 2, 0], i * 4); K.set([1 - w, w * (1 - kn), w * kn, 0], i * 4); } g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(K, 4)); return g; };
const shapes = {}; // 마을에 다시 들어와도 빚은 모양을 그대로 쓴다
export function makeCow({ coat = 0, seed = 1, calf = false, k = 1 }) {
  const m = coatM(), f = coat === 1 ? (x, y, z) => (y - 1.36) * .9 + .05 * sin(z * 5 + seed) + .03 * sin(x * 9) : field(seed), H = shapes[seed] ??= { b: boned(uvOf(base('stand').clone(), coat, f)), h: headG(coat, f, calf) };
  const g = new THREE.Group(), q = new THREE.Group(), b = new THREE.SkinnedMesh(H.b, m), n = new THREE.Group(), t = new THREE.Group(), root = new THREE.Bone(), B = [root], legs = []; g.add(q); q.scale.setScalar(k); b.castShadow = b.receiveShadow = true; b.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .8, 0), 1.7);
  for (const [e, z, y, ky, kz] of LEG) { const u = new THREE.Bone(), l = new THREE.Bone(); u.position.set(e * .24, y, z); l.position.set(0, ky - y, kz - z); u.add(l); root.add(u); B.push(u, l); legs.push([u, l]); }
  b.add(root); b.updateMatrixWorld(true); b.bind(new THREE.Skeleton(B)); n.position.set(0, 1.21, .74); n.add(mk(H.h, m)); if (calf) n.scale.setScalar(1.18); t.position.set(0, 1.5, -.88); t.add(mk(tailG(coat), m)); q.add(b, n, t);
  // o: 고개 숙임(graze 0~1), 고개 돌림(yaw), 걸음(ph 한 바퀴 0~1, go 0~1), 엎드림(lie 0~1)
  const pose = (T, o) => { const fl = ss(0, .6, o.lie), hl = ss(.4, 1, o.lie), up = 1 - fl;
    legs.forEach(([u, l], i) => { const fore = i < 2, d = fore ? fl : hl, w = (o.ph + [.25, .75, 0, .5][i]) % 1, A = .3 + .1 * o.run, st = .62, sw = w < st ? 0 : sin((w - st) / (1 - st) * Math.PI), a = w < st ? A * (2 * w / st - 1) : A * cos((w - st) / (1 - st) * Math.PI); u.rotation.set((a * (fore ? 1 : .85) - sw * (fore ? .16 : .1)) * o.go * (1 - d) - d * (fore ? 1.38 : 1.36), 0, d * LEG[i][0] * (fore ? .1 : .26)); l.rotation.x = sw * (fore ? .95 : .6) * o.go * (1 - d) + d * (fore ? 2.8 : 2.55); });
    const drop = .65; q.position.y = k * (-drop * (fl * .5 + hl * .5) + .016 * o.go * sin(o.ph * 4 * Math.PI)); q.rotation.set(Math.atan(drop * (fl - hl) / 1.2), 0, hl * .1 * o.side);
    n.rotation.set(o.graze * (1.31 + .07 * sin(T * 2.2 + o.p)) + (1 - o.graze) * (.03 * sin(T * 3.1 + o.p) + .2 * o.go + .05 * o.go * sin(o.ph * 4 * Math.PI)), o.yaw + o.graze * .14 * sin(T * .8 + o.p), 0); t.rotation.set(.35 * hl + .12 * o.run, 0, .3 * sin(T * 1.3 + o.p) * ss(-.2, .7, sin(T * .31 + o.p * 1.7)) * up + .5 * hl); };
  return { g, pose }; }

// ── 소 떼: 풀을 뜯고, 새 풀을 찾아 옮기고, 더우면 그늘에서 쉬고, 비가 오거나 해가 지면 축사 곁으로 모인다 ──
const rnd = (a, b) => a + Math.random() * (b - a), ang = d => Math.atan2(sin(d), cos(d)), CALF = 6, MOM = 4;
// at: [x, z, 방향, 어긋남][], barn: 축사 자리, hAt: 땅 높이. 부딪침 네모는 solids에 넣고 소를 따라 옮긴다
export function makeHerd(g, at, barn, hAt, pathDist, solids) {
  const C = at.map(([x, z, a, p], i) => { const k = i === CALF ? .62 : 1, m = makeCow({ coat: [0, 2, 1, 0, 1, 0, 2][i], seed: i + 1, calf: i === CALF, k }), s = slab(x, z, .95 * k, 2.8 * k, a, 0); g.add(m.g); solids.push(s); return { i, x, z, a, k, m, s, y: hAt(x, z), pi: 0, st: i === 2 || i === 5 ? 'rest' : 'graze', t: rnd(4, 14), v: 0, want: 0, tx: x, tz: z, stuck: 0, lt: rnd(0, 1), o: { graze: 1, yaw: 0, ph: p % 1, go: 0, run: 0, lie: i === 2 || i === 5 ? 1 : 0, side: i % 2 ? 1 : -1, p } }; });
  const T = { x: 0, y: 0, z: 0 }; let shade = [];
  // 머리 쪽과 엉덩이 쪽 두 군데를 재어 막힌 만큼 물러난다
  const clash = (c, X) => { let hit = 0; c.s.r = -1; for (const o of [1.3, .4, -.55]) { T.x = c.x + sin(c.a) * o * c.k; T.z = c.z + cos(c.a) * o * c.k; T.y = hAt(T.x, T.z); const x = T.x, z = T.z; if (X.solid(T, .52 * c.k)) { const q = hypot(T.x - x, T.z - z), w = Math.min(1, (.05 + c.v * .08) / (q + 1e-6)); c.x += (T.x - x) * w; c.z += (T.z - z) * w; hit += q + .001; } } delete c.s.r; return hit; };
  const free = (x, z, c, X) => { if (hAt(x, z) < 1.2 || pathDist(x, z) < 3.4 || hypot(x - X.P.x, z - X.P.z) < 3 || X.folk.some(f => hypot(f.x - x, f.z - z) < 4) || X.foes.some(q => hypot(q.x - x, q.z - z) < 12) || C.some(q => q !== c && (hypot(q.x - x, q.z - z) < 3.2 || hypot(q.tx - x, q.tz - z) < 3.2))) return false; for (const a of [0, 1.6, 3.1, 4.7]) if (abs(hAt(x + cos(a) * 1.5, z + sin(a) * 1.5) - hAt(x, z)) > .75) return false; T.x = x; T.z = z; T.y = hAt(x, z); c.s.r = -1; const h = X.solid(T, 1.5 * c.k); delete c.s.r; return !h; };
  const go = (c, x, z, v = .75, then = 'graze') => { c.st = 'walk'; c.tx = x; c.tz = z; c.want = v; c.then = then; c.stuck = 0; c.t = 40; };
  const seek = (c, X, x0, z0, r0, r1, v, then) => { for (let n = 0; n < 14; n++) { const a = rnd(0, 6.283), r = rnd(r0, r1), x = x0 + cos(a) * r, z = z0 + sin(a) * r; if (free(x, z, c, X)) return go(c, x, z, v, then), true; } return false; };
  // 지금 무엇을 할까
  const next = (c, X) => { const h = (X.hour % 24 + 24) % 24, home = X.wet || h > 18.4 || h < 5.6, hot = !home && h > 11.5 && h < 14.5, db = hypot(c.x - barn[0], c.z - barn[1]);
    if (c.i === CALF) { const M = C[MOM], d = hypot(M.x - c.x, M.z - c.z); if (d > 5.5) return go(c, M.x - sin(M.a) * 1.2 + cos(M.a) * 2.2, M.z - cos(M.a) * 1.2 - sin(M.a) * 2.2, d > 9 ? 1.9 : 1.1); if (M.st === 'rest') { c.st = 'rest'; c.t = rnd(8, 16); return; } }
    if (home) { if (db > 15.5 && seek(c, X, barn[0], barn[1], 10.5, 14.5, 1, 'rest')) return; c.st = 'rest'; c.t = rnd(20, 40); return; }
    if (hot && Math.random() < .7) { const s = shade.filter(q => hypot(q[0] - c.x, q[1] - c.z) < 26)[Math.floor(rnd(0, 6))]; if (s && hypot(s[0] - c.x, s[1] - c.z) > 3.4 && seek(c, X, s[0], s[1], 1.9, 3.2, .8, 'rest')) return; c.st = 'rest'; c.t = rnd(14, 30); return; }
    const q = Math.random(); if (c.o.lie < .5 && q < .12) { c.st = 'rest'; c.t = rnd(16, 34); return; } if (c.o.lie < .5 && q < .3) { c.st = 'look'; c.t = rnd(3, 6); c.ly = rnd(-.7, .7); return; }
    if (db > 25) { if (seek(c, X, barn[0], barn[1], 11, 20)) return; } else if (seek(c, X, c.x, c.z, 3.5, 9)) return; c.st = 'graze'; c.t = rnd(6, 14); };
  const step = (dt, t, X) => { if (!shade.length && X.trees) shade = X.trees.filter(q => hypot(q[0] - barn[0], q[1] - barn[1]) < 34);
    for (const c of C) { const o = c.o, dx = X.P.x - c.x, dz = X.P.z - c.z, d = hypot(dx, dz); c.t -= dt;
      // 그을음이 다가오면 달아난다
      const foe = X.foes.find(q => hypot(q.x - c.x, q.z - c.z) < 7); if (foe && c.st !== 'flee' && (c.fear = (c.fear || 0) - dt) <= 0) { const a = Math.atan2(c.x - foe.x, c.z - foe.z); go(c, c.x + sin(a) * 9, c.z + cos(a) * 9, 2.6); c.st = 'flee'; c.t = 5; c.fear = 3; }
      // 사람이 바짝 다가오면 옆으로 비켜서고, 곁에 있으면 고개를 들어 본다
      else if (X.near && d < 1.75 * c.k + .55 && X.P.v > .4 && c.st !== 'flee' && !(c.st === 'walk' && c.shy)) { const s = ang(Math.atan2(-dx, -dz) - c.a) > 0 ? 1 : -1, a = c.a + s * .75; go(c, c.x + sin(a) * 4, c.z + cos(a) * 4, 1.25, 'look'); c.shy = 1; c.t = 6; }
      else if (X.near && d < 5.5 && c.st === 'graze' && (c.seen = (c.seen || 0) - dt) <= 0) { c.st = 'look'; c.t = rnd(2.5, 4.5); c.ly = null; c.seen = rnd(10, 18); }
      if (c.t <= 0) { if (c.st === 'look' && Math.random() < .6) { c.st = 'graze'; c.t = rnd(6, 14); } else next(c, X); c.shy = 0; }
      const mv = c.st === 'walk' || c.st === 'flee', lie = c.st === 'rest'; o.lie = cl(o.lie + (lie ? (c.v < .05 ? dt / 2.6 : 0) : -dt / 2)); let v = 0;
      if (mv && o.lie <= 0) { const ex = c.tx - c.x, ez = c.tz - c.z, e = hypot(ex, ez); if (e < .5) { const k = c.st === 'flee' ? 'look' : c.then; c.st = k; c.t = k === 'rest' ? rnd(18, 34) : k === 'look' ? 3 : rnd(10, 22); c.ly = null; } else { const w = ang(Math.atan2(ex, ez) + (c.av || 0) - c.a); c.a += cl(w, -1, 1) * Math.min(1, dt * 1.6) * (c.want > 1.5 ? 1.6 : 1); v = c.want * (abs(w) > 1.2 ? .35 : 1); if (X.near && !c.shy && c.st !== 'flee' && d < 2.6 && abs(ang(Math.atan2(dx, dz) - c.a)) < .8) v = 0; } }
      c.v += (v - c.v) * Math.min(1, dt * 3); if (c.v < .02) c.v = 0; if (c.av) c.av *= Math.exp(-dt * .8);
      c.lt -= dt; if (c.v || c.lt <= 0) { const x = c.x, z = c.z; if (c.v) { const nx = x + sin(c.a) * c.v * dt, nz = z + cos(c.a) * c.v * dt; if (hAt(nx, nz) > .9) { c.x = nx; c.z = nz; } } const hit = clash(c, X); if (c.v) { if (hit) { c.stuck += dt; if (!c.av || abs(c.av) < .3) c.av = (c.sd = c.sd || (Math.random() < .5 ? -1 : 1)) * 1.3; } else c.stuck = Math.max(0, c.stuck - dt * .5); if (c.stuck > 2.4) { c.sd = -(c.sd || 1); c.t = 0; c.stuck = 0; } } c.lt = hit ? 0 : .6; place(c); }
      const run = cl((c.v - 1.1) / 1.2); o.ph = (o.ph + c.v * dt / (c.k * (.96 + .3 * run))) % 1; const E = Math.min(1, dt * 1.6), gz = c.st === 'graze' ? 1 : 0; o.go += (cl(c.v / .45) - o.go) * Math.min(1, dt * 5); o.run += (run - o.run) * E; o.graze += (gz - o.graze) * E;
      const see = c.st === 'look' && c.ly === null || lie && X.near && d < 6 ? cl(ang(Math.atan2(dx, dz) - c.a), -.95, .95) : c.st === 'look' ? c.ly : lie ? .35 * sin(t * .3 + o.p) : 0; o.yaw += (see - o.yaw) * E; if (d < 75 || !X.near) c.m.pose(t, o); c.s.top = c.y + (1.6 - .6 * o.lie) * c.k; } };
  const place = c => { const s = sin(c.a), w = cos(c.a), f = hAt(c.x + s * .6 * c.k, c.z + w * .6 * c.k), b = hAt(c.x - s * .65 * c.k, c.z - w * .65 * c.k); c.y = (f + b) / 2; c.pi += (-Math.atan2(f - b, 1.25 * c.k) - c.pi) * .3; c.m.g.position.set(c.x, c.y, c.z); c.m.g.rotation.set(c.pi, c.a, 0, 'YXZ'); c.s.x = c.x + s * .4 * c.k; c.s.z = c.z + w * .4 * c.k; c.s.c = w; c.s.s = s; };
  for (const c of C) { for (let i = 0; i < 12; i++) place(c); c.s.top = c.y + 1.6 * c.k; c.m.pose(0, c.o); } return { C, step }; }
