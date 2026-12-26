// 바람 재는 연: 뱃사람의 큰 연을 펴면 비탈을 타고 오르는 바람이 몸을 띄운다. 평지에서는 펴지지 않는다. 바람은 서(-x)에서 동(+x)으로 분다.
import * as THREE from 'three';
import { hAt, windBase, WORLD, riverX, riverY } from './land.js'; import { VENTS } from './ride.js';
import { mk, std } from './build3d.js';
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
// 상승 기류: 바람을 맞는 비탈 가까이에서만 생긴다(땅에서 멀어지면 약해진다)
export function liftAt(x, z, y, gust = 1) { const s = (hAt(x + 5, z) - hAt(x - 4, z)) / 9, up = Math.max(0, y - hAt(x, z)); return cl(windBase(x, z) * gust * Math.max(0, s) * 1.05, 0, 5) * cl(1.25 - up / 22, 0, 1); }
export function makeGlider() {
  const g = new THREE.Group(), nx = 18, nz = 6, P = [], C = [], I = [], a = new THREE.Color('#e9dcc0'), b = new THREE.Color('#2f8f8a'), c = new THREE.Color('#e8a33c');
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const u = i / nx * 2 - 1, v = j / nz, w = 1.05 - .5 * u * u; P.push(u * 1.55, .62 - .52 * u * u + .13 * Math.sin(v * 3.14), (v - .42) * w); const q = Math.abs(u) > .8 ? c : Math.abs(u) > .3 ? b : a; C.push(q.r, q.g, q.b); if (i < nx && j < nz) { const k = i * (nz + 1) + j; I.push(k, k + 1, k + nz + 1, k + 1, k + nz + 2, k + nz + 1); } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.setIndex(I); G.computeVertexNormals(); const cloth = std('#ffffff', .9, { side: THREE.DoubleSide }); cloth.vertexColors = true; g.add(mk(G, cloth));
  const wood = std('#7a5236', .85), rod = (p, q, r) => { const d = new THREE.Vector3().subVectors(q, p), m = mk(new THREE.CylinderGeometry(r, r, d.length(), 7), wood); m.position.copy(p).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(m); }, V = (x, y, z) => new THREE.Vector3(x, y, z); rod(V(-.34, 0, 0), V(.34, 0, 0), .018); for (const e of [-1, 1]) { rod(V(e * .28, 0, 0), V(e * .5, .57, -.2), .011); rod(V(e * .28, 0, 0), V(e * .5, .57, .22), .011); rod(V(e * .3, 0, 0), V(e * 1.35, .24, 0), .009); }
  // 연 꼬리
  for (const e of [-1, 1]) { const q = [], n = 10, ix = []; for (let i = 0; i <= n; i++) { const v = i / n, w = .045 * (1 - v * .5), y = .12 + Math.sin(v * 7) * .05 - v * .25, z = -.2 - v * 1.5; q.push(e * 1.4 - w, y, z, e * 1.4 + w, y, z); if (i < n) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); t.setIndex(ix); t.computeVertexNormals(); g.add(mk(t, std('#e8a33c', .9, { side: THREE.DoubleSide }))); }
  g.visible = false; return g;
}
// 줄 탈 때 잡는 도르래 손잡이. 밧줄은 발에서 1.98 m 위를 지난다
export function makeTrolley() { const g = new THREE.Group(), w = std('#7a5236', .85), s = std('#5c636a', .5, { metalness: .5 }), V = (x, y, z) => new THREE.Vector3(x, y, z); g.add(mk(new THREE.CylinderGeometry(.02, .02, .5, 8).rotateZ(1.5708).translate(0, 1.45, .16), w), mk(new THREE.CylinderGeometry(.06, .06, .03, 16).rotateZ(1.5708).translate(0, 2.07, 0), s)); for (const e of [-1, 1]) g.add(mk(new THREE.TubeGeometry(new THREE.LineCurve3(V(e * .025, 2.07, 0), V(e * .06, 1.45, .16)), 1, .008, 6), s)); g.visible = false; return g; }
// 접어서 등에 멘 연
export function makeRoll() { const g = new THREE.Group(), cy = (r, h, y, c) => mk(new THREE.CylinderGeometry(r, r, h, 14).translate(0, y, 0), std(c, .9)); g.add(cy(.055, .78, 0, '#e9dcc0'), cy(.058, .12, .2, '#2f8f8a'), cy(.058, .12, -.2, '#2f8f8a'), cy(.062, .03, .07, '#e8a33c'), cy(.062, .03, -.07, '#e8a33c'), cy(.014, .96, 0, '#7a5236')); g.rotation.z = 1.05; g.visible = false; return g; }
// 땅에서 up미터 위의 바람은 기둥 높이 60미터 바람의 몇 배인가(시설 맞추기의 기둥 높이와 같은 식)
export const heightK = up => (Math.max(2, up) / 60) ** .16;
// 바람에 찢겨 날아간 천 조각: [x, z, 땅에서 잰 높이]. 골짜기의 물길은 river(z, 가운데에서 벗어난 정도, 물에서 잰 높이)
const river = (z, off, up) => [riverX(z) + off, z, 0, riverY(z) + up];
const SHARDS = { coast: () => [[12.5, 51, 1.1], [30, -20, 1.2], [46, -39, 1.3], [-43, -44, 1.3], [33, -46, 9], [29, -58, 11], [27, -38, 13], [15, -30, 17], [3, -22, 14], [-9, -10, 11], [-60, -44, 17], [-66, -26, 12], [-56, -8, 7]],
  valley: () => [river(-90, 1.8, 1.2), river(-80, -2, 1.2), river(-70, 1.6, 1.2), river(-51, 0, 7.5), river(-40, -2, 1.2), river(-24, 2.2, 1.2), river(-6, -2, 1.2), river(14, 2, 1.2), river(38, -1.6, 1.2), [-12, -46, 1.2], [-36, -38, 13], [-22, -26, 15], [-9, -14, 12]],
  plain: () => [[5.4, 36, 1.2], [13, -22, 1.2], [8, -46, 1.2], [30, -71, 1.2], [55, -75, 1.2], [-14, -63, 1.2], [-35, -66, 1.2], [-71, -73, 1.2], [-52, -60, 1.2], [72, 38, 1.2], [-62, 46, 1.2], [60, -8, 1.2]],
  volcano: () => [...VENTS.map(([x, z], i) => [x, z, i % 2 ? 9 : 13]), [-22, -44, 15], [4, -50, 14], [56, -14, 13], [22, 20, 9], [8, 46, 1.2], [38, -66, 1.4], [-70, 14, 1.3]] };
export function makeShards(parent, id) {
  const N = 8, P = [], I = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const u = i / N - .5, v = j / N - .5; P.push(u * 1.05, v * .8 + Math.sin(u * 7) * .05, Math.sin(u * 8 + v * 3) * .13); if (i < N && j < N) { const k = i * (N + 1) + j; I.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2); } } const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.computeVertexNormals(); geo.scale(.8, .75, .8); const tied = geo.clone().translate(.42, 0, 0), stick = new THREE.CylinderGeometry(.03, .04, 2.4, 7).translate(0, -.85, 0), wood = new THREE.MeshStandardMaterial({ color: '#7a5236', roughness: .9 }); const ms = ['#3aa39b', '#f0e2c2', '#dd7257'].map(c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .45, roughness: .9, side: THREE.DoubleSide }));
  return SHARDS[id]().map(([x, z, up, abs], i) => { const g = new THREE.Group(), y = abs ?? Math.max(0, hAt(x, z)) + up; const hi = abs === undefined ? up > 2 : abs > riverY(z) + 3, a = new THREE.Mesh(hi ? geo : tied, ms[i % 3]); if (hi) a.rotation.z = .35; else g.add(new THREE.Mesh(stick, wood)); g.add(a); g.position.set(x, y, z); parent.add(g); return { x, y, z, g, i, hi, got: false }; });
}
// 상승 기류를 눈으로 보여 주는 풀잎
export function makeDraft(scene) {
  const N = 70, geo = new THREE.PlaneGeometry(.09, .34), m = new THREE.MeshBasicMaterial({ color: '#f6fbe6', transparent: true, opacity: .7, side: THREE.DoubleSide, depthWrite: false }), im = new THREE.InstancedMesh(geo, m, N), o = new THREE.Object3D(), p = Array.from({ length: N }, () => ({ x: 0, y: -99, z: 0, t: 0, s: Math.random() * 6 })); im.frustumCulled = false; scene.add(im);
  return { m: im, update(dt, X, Y, Z, gust, t) { p.forEach((q, i) => { q.t -= dt; if (q.t < 0) { q.t = 1.2 + Math.random() * 1.8; const x = X + (Math.random() - .5) * 46, z = Z + (Math.random() - .5) * 46, y = Math.max(0, hAt(x, z)) + Math.random() * 9; if (liftAt(x, z, y, gust) > 1.7) Object.assign(q, { x, y, z }); else q.y = -99; } if (q.y > -50) { const l = liftAt(q.x, q.z, q.y, gust); q.y += (l * 1.1 + .4) * dt; q.x += (1.5 + l * .5) * dt; } o.position.set(q.x, q.y, q.z); o.rotation.set(t * 2 + q.s, t * 1.3 + q.s, .3); o.scale.setScalar(q.y > -50 ? Math.min(1, q.t * 2) : 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true; } };
}
// 공중에서의 한 걸음. P: 주인공, want: 가려는 방향(없으면 null), hold: 연을 펴고 있는가
// 연은 위로 미는 바람이 있거나 발밑이 트인 곳에서만 펴진다
export function airStep(P, dt, want, push, hold, gust, vent = 0, wing = 0) {
  const was = P.fly; P.fly = hold && (P.fly || P.vy < 3.5 && (P.y - Math.max(0, hAt(P.x, P.z)) > 2.2 || vent > .2 || liftAt(P.x, P.z, P.y, gust) > 1.3)); const w = windBase(P.x, P.z) * gust;
  if (P.fly) { const l = liftAt(P.x, P.z, P.y, gust); if (!was && l > 2) P.vy = Math.max(P.vy, 5.5); const aim = -2 + wing * .2 + l + vent * 9; P.vy += (aim - P.vy) * Math.min(1, dt * 2.6); P.lift = l + vent * 9; if (want !== null) { let d = want - P.a; d = Math.atan2(Math.sin(d), Math.cos(d)); const r = cl(d * 2.4, -1.9, 1.9) * dt; P.a += r; P.roll += (cl(-d, -.5, .5) - P.roll) * Math.min(1, dt * 4); } else P.roll *= Math.exp(-dt * 4); P.hs += ((want === null ? 6.5 : 8.8 + wing * .5) - P.hs) * Math.min(1, dt * 1.6); }
  else { P.vy -= 13.5 * dt; P.roll *= Math.exp(-dt * 6); P.lift = 0; if (want !== null) { let d = want - P.a; d = Math.atan2(Math.sin(d), Math.cos(d)); P.a += d * Math.min(1, dt * 4); P.hs += (5 * push - P.hs) * Math.min(1, dt * 2); } }
  const nx = P.x + (Math.sin(P.a) * P.hs + (P.fly ? w * .16 * (1 - Math.min(1, P.lift / 4)) : 0)) * dt, nz = P.z + Math.cos(P.a) * P.hs * dt; const can = (x, z) => hAt(x, z) < P.y + (P.fly && P.lift > 1.5 ? .1 : .7); if (can(nx, nz)) { P.x = nx; P.z = nz; } else { if (can(P.x, nz)) P.z = nz; else if (can(nx, P.z)) P.x = nx; P.hs *= P.fly ? .96 : .6; } const R = Math.hypot(P.x, P.z), M = WORLD * .5 - 22; if (R > M) { P.x *= M / R; P.z *= M / R; } P.y += P.vy * dt; const h = hAt(P.x, P.z);
  if (P.fly && P.lift > 1.5 && P.vy > 0 && P.y <= h) P.y = h + .05; if (P.y <= Math.max(h, 0)) { const wet = h < .35; P.air = false; P.fly = false; P.vy = 0; P.roll = 0; P.y = Math.max(h, 0); return wet ? 'wet' : 'land'; } return '';
}
