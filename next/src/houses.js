// 집을 규칙대로 조립한다. 집 번호에 따라 기둥과 빗대·포치·지붕창·꽃 상자·장작더미·담쟁이·눈과 고드름을 골라 붙인다.
// 몸통과 지붕, 문과 창은 build3d.js에서 만들고 여기서는 덧붙이는 것만 만든다. 사람이 부딪히는 것은 solids에도 넣는다.
import * as THREE from 'three';
import { hAt, REG } from './land.js';
import { U } from './env.js'; import { round, slab } from './solid.js';
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), hs = (a, b) => { const s = Math.sin(a * 91.7 + b * 47.3) * 9631.7; return s - Math.floor(s); }, V = (x, y, z) => new THREE.Vector3(x, y, z);
// 색을 입힌 조각(꽃·담쟁이)
const paint = (g, c) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const BL = { coast: ['#f2d14b', '#e87f9b', '#f6f1e6'], valley: ['#b495dd', '#f4f0e2', '#7f9fe0'], plain: ['#e2607e', '#f6b9cb', '#f3d25a'], volcano: [] };

// 벽의 구석 어둠: 처마 밑과 바닥 가까이가 어둡다
export const wallAO = {
  attr(g, w, h) { const p = g.attributes.position, a = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) a.set([p.getX(i), p.getY(i), h, w], i * 4); return new THREE.BufferAttribute(a, 4); },
  mat(m) { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 hs;varying vec4 vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH=hs;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vH;').replace('#include <color_fragment>', '#include <color_fragment>\n{float e=vH.z+.52*vH.w-1.04*abs(vH.x)-vH.y;float k=mix(.52,1.,smoothstep(-.05,.75,e))*mix(.62,1.,smoothstep(.5,1.5,vH.y));diffuseColor.rgb*=mix(vec3(.80,.72,.78),vec3(1.),k)*k;}'); }; return m; } };
// 창: 살과 커튼이 비치는 따뜻한 불빛
let gT; export const glassT = () => gT ??= (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 96; const x = c.getContext('2d'), g = x.createRadialGradient(32, 40, 4, 32, 48, 62); g.addColorStop(0, '#fff'); g.addColorStop(.55, '#d9b48a'); g.addColorStop(1, '#7a5236'); x.fillStyle = g; x.fillRect(0, 0, 64, 96); for (const s of [0, 1]) for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? 'rgba(120,60,30,.42)' : 'rgba(150,80,40,.28)'; x.beginPath(); const e = s ? 64 : 0, k = s ? -1 : 1; x.moveTo(e + k * i * 5, 0); x.quadraticCurveTo(e + k * (i * 5 + 7), 46, e + k * i * 3, 96); x.lineTo(e + k * (i * 3 + 4), 96); x.quadraticCurveTo(e + k * (i * 5 + 13), 46, e + k * (i * 5 + 6), 0); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();

export function dress(H) {
  const { hi, w, d, h, rh, len, ang, f, x, z, y, wc, ws, col, rc, tint, add, W, wood, stone, roofs, walls, solids, mat, bloom, snow, ice } = H, sn = !!REG.snow, out = (u, v) => [x + u * wc + v * ws, z - u * ws + v * wc], roofY = u => h + rh - Math.abs(u) * 1.04, put = (arr, g, c) => { for (const n in g.attributes) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); arr.push(paint(g, c).applyMatrix4(mat)); };
  // 모서리 기둥과 가로대. 번갈아 빗대를 댄다
  for (const a of [-1, 1]) for (const b of [-1, 1]) add(wood, box(.2, h - .55, .2, a * (w / 2 - .06), .62 + (h - .55) / 2, b * (d / 2 - .06)));
  for (const b of [-1, 1]) { add(wood, box(w, .15, .1, 0, h + .02, b * (d / 2 + .02))); if (hi % 2 === 0) for (const a of [-1, 1]) add(wood, box(.12, rh * .72, .09).rotateZ(a * .72).translate(a * w * .235, h + rh * .30, b * (d / 2 + .02))); }
  if (hi % 2) for (const a of [-1, 1]) for (const b of [-1, 1]) add(wood, box(.09, 1.25, .12).rotateX(b * a * .62 * a).translate(a * (w / 2 + .01), h - .62, b * (d / 2 - .42)));
  // 서까래 끝
  const n = Math.round(d / .85); for (const a of [-1, 1]) for (let i = 0; i <= n; i++) add(wood, box(.62, .1, .1).rotateZ(-a * ang).translate(a * (w / 2 + .16), h - .26, (i / n - .5) * (d + .5)));
  if (hi % 3 === 1) { // 포치
    for (const a of [-1, 1]) { add(wood, box(.11, 1.9, .11, a * .68, 1.55, f + .66)); const g = box(1.02, .09, .98); const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getZ(i) * .55, a * -p.getX(i) * .55); roofs.push(tint(g.rotateZ(-a * .62).translate(a * .42, 2.82, f + .4), rc)); }
    add(wood, box(.09, .62, .07, 0, 2.72, f + .78));
  }
  if (hi % 3 === 0) { // 지붕창
    const a = hi % 2 ? 1 : -1, u0 = a * w * .16, u1 = a * w * .40, yb = roofY(u1) - .1, dw = .62, dh = 1.0, s = new THREE.Shape([[-dw, 0], [dw, 0], [dw, dh], [0, dh + .5], [-dw, dh]].map(q => new THREE.Vector2(...q))), L = Math.abs(u1 - u0) + 1.0;
    const e = new THREE.ExtrudeGeometry(s, { depth: L, bevelEnabled: false }).rotateY(a * Math.PI / 2).translate(u1 - a * L, yb, d * .02), q = e.index ? e.toNonIndexed() : e, m = q.attributes.position.count, hv = new Float32Array(m * 4); for (let i = 0; i < m; i++) hv.set([0, 2, 9, 1], i * 4); walls.push(tint(q, col).setAttribute('hs', new THREE.BufferAttribute(hv, 4)));
    for (const b of [-1, 1]) { const g = box(L + .3, .09, .98), uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) * .55, b * -p.getZ(i) * .55); roofs.push(tint(g.rotateX(b * .68).translate(u1 - a * (L / 2 - .15), yb + dh + .22, d * .02 + b * .36), rc)); if (sn) snow.push(strip(new THREE.BoxGeometry(L + .2, .13, .86).rotateX(b * .68).translate(u1 - a * (L / 2 - .12), yb + dh + .30, d * .02 + b * .33)).applyMatrix4(mat)); }
    W(u1 + a * .02, yb + .56, d * .02, a * Math.PI / 2, .62, .62);
  }
  if (!sn) for (const a of [-1, 1]) if (hi % 4 !== 2 || a < 0) { // 창 아래 꽃 상자
    const u = a * w * .31, v = f + .1; add(wood, box(.86, .18, .17, u, 1.06, v)); for (let i = 0; i < 11; i++) { const px = u + (i / 10 - .5) * .78, r = hs(hi * 7 + i, a), c = BL[REG.id][Math.floor(hs(hi, i * 3 + a) * 3)]; put(bloom, new THREE.IcosahedronGeometry(.055 + r * .035, 0).translate(px, 1.22 + r * .13, v + (r - .5) * .08), i % 3 === 1 ? '#5c8a3a' : c); } }
  if (hi % 3 === 2 || sn && hi % 3 === 1) { // 벽에 기대 쌓은 장작
    const a = hi % 2 ? 1 : -1, u = a * (w / 2 + .42), R = .105; for (let k = 0; k < 4; k++) for (let i = 0; i < 9 - k % 2; i++) { const t = hs(i + k * 11, hi); add(wood, new THREE.CylinderGeometry(R * (.8 + t * .25), R * (.8 + t * .25), .55, 6).rotateZ(1.571).translate(u + (t - .5) * .08, .28 + k * .185, (i - 4 + (k % 2) * .5) * .215 - d * .03)); }
    solids.push(slab(...out(u, -d * .03), .62, 2.0, Math.atan2(ws, wc), y + 1.1));
  }
  if (!sn && hi % 4 === 2) { // 담쟁이: 베지에 곡선으로 벽을 타고 오른다
    for (let k = 0; k < 5; k++) { const u0 = w * (.24 + k * .045), u1 = w * (.10 + hs(k, hi) * .34), top = Math.min(roofY(u1) - .35, 2.2 + hs(hi, k) * 2.2), c = new THREE.CubicBezierCurve3(V(u0, .1, f + .02), V(u0 + .5, top * .35, f + .05), V(u1 - .5, top * .6, f + .04), V(u1, top, f + .03)); put(bloom, new THREE.TubeGeometry(c, 10, .014, 3), '#6b5540'); for (let i = 1; i < 20; i++) { const p = c.getPoint(i / 20), r = hs(i, k + hi), g = new THREE.CircleGeometry(.10 + r * .07, 5).rotateX(-.5).rotateZ(r * 6).translate(p.x + (r - .5) * .26, p.y + (hs(k, i) - .5) * .2, f + .05 + r * .06); put(bloom, g, ['#4c7a34', '#5f9040', '#3f6a30'][i % 3]); } } }
  if (sn) for (const a of [-1, 1]) { // 지붕에 두껍게 쌓인 눈과 고드름
    const L = len - .30, g = new THREE.BoxGeometry(L, .2, d + .82, 6, 1, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const e = (p.getX(i) * a + L / 2) / L, q = p.getZ(i), r = Math.sin(q * 2.1 + hi) * .10 + Math.sin(q * 4.7 + hi * 2) * .06; if (e > .99) p.setX(i, p.getX(i) + a * r); if (p.getY(i) > 0) p.setY(i, .1 * (.75 + .35 * Math.sin(q * 1.3 + e * 3)) * (e > .99 ? .1 : 1)); } g.computeVertexNormals(); g.rotateZ(-a * ang).translate(a * (w / 4 + .02), h + rh / 2 + .21, 0); snow.push(strip(g).applyMatrix4(mat));
    for (let i = 0; i < 17; i++) { const r = hs(i, hi + a); if (r < .3) continue; const l = .12 + r * r * .42; ice.push(strip(new THREE.ConeGeometry(.022 + r * .018, l, 5).rotateX(Math.PI).translate(a * (w / 2 + .40), h - .37 - l / 2, (i / 16 - .5) * (d + .6))).applyMatrix4(mat)); } }
}
const strip = g => { const k = g.index ? g.toNonIndexed() : g; for (const n in k.attributes) if (!['position', 'normal', 'uv'].includes(n)) k.deleteAttribute(n); return k; };

// 빨랫줄: 두 기둥 사이에 늘어진 베지에 곡선에 천을 넌다. 바람이 부는 만큼 나부껴서 바람 세기를 눈으로 볼 수 있다
export function washing(group, solids, wood) {
  const L = REG.id === 'volcano' ? [[-6.2, -19.6, -12.4, -18.4]] : [[-6.2, -19.6, -12.4, -18.4], [19.4, .4, 19.2, 6]], P = [], N = [], K = [], F = [], cs = ['#f3efe4', '#c9584a', '#f3efe4', '#5d86a8', '#e3b34f', '#f3efe4'].map(c => new THREE.Color(c));
  for (const [ax, az, bx, bz] of L) { const ya = hAt(ax, az), yb = hAt(bx, bz), H = 2.15; for (const [x, z, y] of [[ax, az, ya], [bx, bz, yb]]) { wood.push(strip(new THREE.CylinderGeometry(.05, .07, H + .5, 7).translate(x, y + H / 2 - .1, z)), strip(new THREE.BoxGeometry(.5, .06, .06).rotateY(Math.atan2(bx - ax, bz - az)).translate(x, y + H, z))); }
    solids.push(slab((ax + bx) / 2, (az + bz) / 2, .2, Math.hypot(bx - ax, bz - az) + .2, Math.atan2(bx - ax, bz - az), Math.max(ya, yb) + 2.2)); const c = new THREE.QuadraticBezierCurve3(V(ax, ya + H, az), V((ax + bx) / 2, (ya + yb) / 2 + H - .5, (az + bz) / 2), V(bx, yb + H, bz)); wood.push(strip(new THREE.TubeGeometry(c, 16, .012, 4)));
    const l = Math.hypot(bx - ax, bz - az), nx = (bz - az) / l, nz = -(bx - ax) / l; for (let i = 0; i < 6; i++) { const k0 = .07 + i * .148, k1 = k0 + .085 + hs(i, ax) * .035, dh = .62 + hs(ax, i) * .45, C = cs[(i + (ax > 0 ? 2 : 0)) % 6]; const S = 4, T = 5, q = (u, v) => { const p = c.getPoint(k0 + (k1 - k0) * u); return [p.x, p.y - v * dh, p.z, v * dh]; }; for (let a = 0; a < S; a++) for (let b = 0; b < T; b++) for (const [u, v] of [[a, b], [a, b + 1], [a + 1, b], [a + 1, b], [a, b + 1], [a + 1, b + 1]]) { const o = q(u / S, v / T); P.push(o[0], o[1], o[2]); F.push(o[3], i * 1.7 + u * .5); N.push(nx, .2, nz); K.push(C.r, C.g, C.b); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('fl', new THREE.Float32BufferAttribute(F, 2));
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .95 }); m.onBeforeCompile = s => { s.uniforms.t = U.t; s.uniforms.gust = U.gust; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 fl;uniform float t,gust;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{float k=fl.x*min(gust,2.4);transformed.xz+=normal.xz*k*(.16+.16*sin(t*3.1+fl.y*1.4-fl.x*3.));transformed.y+=k*fl.x*.10;}'); }; const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; group.add(o);
}
