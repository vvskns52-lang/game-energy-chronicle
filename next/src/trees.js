// 나무. 가지는 L-시스템(글자를 규칙대로 바꿔 쓰며 늘리는 방법)으로 갈라지게 하고, 가지 끝마다 잎 뭉치를 단다.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// F 앞으로 한 마디, + - 옆으로 꺾기, & 아래로 눕히기, / 돌리기, ! 가늘게, [ ] 갈라졌다 돌아오기, L 잎
const RULE = { A: ['F[&!B]//[&!B]//[&!B]/!C', 'F[&!B]///[&!B]/!FC'], C: ['F[&!B]///[&!B]!B', 'F[+!B]//[-!B]!B'], B: ['F[+!D]F[-!D]D', 'F[-!D]/F[+!D]/D'], D: ['FL', '/FL'] };
const grow = (s, n, r) => { for (let i = 0; i < n; i++) s = [...s].map(c => RULE[c] ? RULE[c][r() < .5 ? 0 : 1] : c).join(''); return s; };
// 마디 하나: 아래가 굵고 위가 가는 기둥. 껍질 무늬가 이어지도록 길이에 맞춰 uv를 준다
function limb(a, b, r0, r1, n, v0) { const d = b.clone().sub(a), l = d.length(), g = new THREE.CylinderGeometry(r1, r0, l, n, 1, true).translate(0, l / 2, 0), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, v0 + uv.getY(i) * l * .28); return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())).translate(a.x, a.y, a.z); }
export function broad(seed, per, size, thin) {
  const r = rng(seed), str = 'FF' + grow('A', 4, r), G = [], tips = [], st = []; let p = V(0, -.25, 0), q = new THREE.Quaternion(), w = .24, len = .92, dep = 0, v = 0; const turn = (x, y, z, a) => q.multiply(new THREE.Quaternion().setFromAxisAngle(V(x, y, z), a));
  for (const c of str) {
    if (c === 'F') { const l = len * (.82 + r() * .4), d = V(0, 1, 0).applyQuaternion(q); d.y += dep ? .10 : 0; d.x += (r() - .5) * .14; d.z += (r() - .5) * .14; d.normalize(); const e = p.clone().addScaledVector(d, l), w1 = w * .86; if (w > thin) G.push(limb(p, e, w, w1, w > .1 ? 6 : 4, v)); v += l * .28; p = e; w = w1; }
    else if (c === '+') turn(0, 0, 1, .55 + r() * .3); else if (c === '-') turn(0, 0, 1, -.55 - r() * .3); else if (c === '&') turn(1, 0, 0, .75 + r() * .35); else if (c === '/') turn(0, 1, 0, 1.15 + r() * .5); else if (c === '!') { w *= .72; len *= .84; }
    else if (c === '[') { st.push([p.clone(), q.clone(), w, len, v]); dep++; } else if (c === ']') { [p, q, w, len, v] = st.pop(); dep--; } else if (c === 'L') tips.push(p.clone());
  }
  // 가까운 가지 끝을 묶어 잎 뭉치로
  const bl = []; for (const t of tips) { const b = bl.find(b => b.p.distanceTo(t) < .95); if (b) { b.p.lerp(t, 1 / ++b.n); } else bl.push({ p: t.clone(), n: 1 }); }
  const mid = bl.reduce((a, b) => a.add(b.p), V(0, 0, 0)).multiplyScalar(1 / bl.length), n = Math.max(6, Math.round(per / bl.length)), L = [], lo = Math.min(...bl.map(b => b.p.y)), hi = Math.max(...bl.map(b => b.p.y)) + .8;
  for (const b of bl) { const br = .62 + Math.min(.5, b.n * .09); for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 1.75, a = i * 2.4 + r() * .7, s = Math.sqrt(Math.max(0, 1 - y * y)), d = V(s * Math.cos(a), y, s * Math.sin(a)), k = new THREE.PlaneGeometry(size, size); k.rotateZ(r() * 6.28).lookAt(d.clone().add(V(r() - .5, r() - .5, r() - .5))); k.translate(b.p.x + d.x * br, b.p.y + d.y * br * .75, b.p.z + d.z * br);
      const c = V(b.p.x + d.x * br, b.p.y + d.y * br, b.p.z + d.z * br), nn = c.clone().sub(mid).multiplyScalar(.45).add(d).normalize(), h = (c.y - lo) / (hi - lo), ao = .60 + .30 * Math.max(0, Math.min(1, d.y * .6 + .5)) + .22 * Math.max(0, Math.min(1, h)); paint(k, nn, ao * (.92 + r() * .16)); L.push(k); } }
  return { leaf: mergeGeometries(L), wood: mergeGeometries(G) };
}
const paint = (k, n, ao) => { const na = k.attributes.normal, c = new Float32Array(na.count * 3).fill(ao); for (let v = 0; v < na.count; v++) na.setXYZ(v, n.x, n.y, n.z); k.setAttribute('color', new THREE.BufferAttribute(c, 3)); };
// 바늘잎나무: 층마다 가지를 돌려 달고, 끝이 처지는 곡선으로 휜다
export function conifer(seed, tiers) {
  const r = rng(seed), L = [], G = [limb(V(0, -.25, 0), V(0, 3.6, 0), .17, .09, 6, 0), limb(V(0, 3.6, 0), V(0, 6.7, 0), .09, .02, 5, 1)];
  for (let t = 0; t < tiers; t++) { const k = t / (tiers - 1), y = 1.15 + 5.2 * Math.pow(k, .92), R = (1.72 * Math.pow(1 - k, .85) + .26) * (.9 + r() * .2), n = Math.round(8 - 3.4 * k), a0 = t * 1.9 + r();
    for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283 + (r() - .5) * .35, l = R * (.82 + r() * .32), w = l * .5 + .22, up = .10 + k * .35, dr = .30 + (1 - k) * .16, g = new THREE.PlaneGeometry(w * 2, l, 2, 2), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const u = p.getX(j), s = (l / 2 - p.getY(j)) / l; p.setXYZ(j, u * (.5 + .5 * Math.min(1, (1 - s) * 1.6 + .2)), up * s * l - dr * s * s * l - Math.abs(u) * .42, s * l); }
      const uv = g.attributes.uv; g.rotateY(a).translate(0, y, 0); paint(g, V(0, 1, 0), 1); const c = g.attributes.color, na = g.attributes.normal; for (let j = 0; j < p.count; j++) { const s = 1 - uv.getY(j), e = uv.getX(j) * 2 - 1, m = (.46 + .56 * s) * (.86 + .2 * k), b = a + e * 1.1, nn = V(Math.sin(b), (1.25 - Math.abs(e) * 1.15) * (.35 + .65 * s), Math.cos(b)).normalize(); na.setXYZ(j, nn.x, nn.y, nn.z); c.setXYZ(j, m, m, m); } L.push(g); } }
  const tip = new THREE.PlaneGeometry(.34, 1.0).rotateZ(Math.PI).translate(0, 6.55, 0); for (const a of [0, 1.05, 2.1]) { const g = tip.clone().rotateY(a); paint(g, V(Math.sin(a), .5, Math.cos(a)).normalize(), 1); L.push(g); }
  return { leaf: mergeGeometries(L), wood: mergeGeometries(G) };
}
// 바늘잎 가지 한 장: 가운데 줄기에서 양옆으로 빗살처럼 뻗는다
export const spray = (c, w, h) => { const r = rng(91); for (let i = 0; i < 24; i++) { const y = h * (i + .5) / 24, k = y / h, l = w * .49 * Math.sin(Math.min(1, (1.02 - k) * 1.5) * 1.57) * Math.min(1, k * 4 + .55); for (const s of [-1, 1]) for (let j = 0; j < 3; j++) { const m = 150 + r() * 105; c.strokeStyle = `rgb(${m},${m},${m})`; c.lineWidth = 8 + r() * 5; c.lineCap = 'round'; const f = .72 + r() * .3; c.beginPath(); c.moveTo(w / 2, y); c.quadraticCurveTo(w / 2 + s * l * f * .5, y + 3, w / 2 + s * l * f, y + 14 + r() * 14 + j * 3); c.stroke(); } } };
