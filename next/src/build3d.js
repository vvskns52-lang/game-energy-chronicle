// 마을, 풍력 발전기, 주인공, 전선
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hAt, windBase } from './land.js';
import { U } from './env.js';
import { R } from './flora.js';
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const std = (c, r = .85, o) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o });
const mk = (g, m, sh = true) => { const o = new THREE.Mesh(g, m); o.castShadow = sh; o.receiveShadow = sh; return o; };
const strip = g => { const k = g.index ? g.toNonIndexed() : g; for (const n in k.attributes) if (!['position', 'normal', 'uv'].includes(n)) k.deleteAttribute(n); return k; };
const merge = a => mergeGeometries(a.map(strip));
const tex = (w, h, f, rx, ry) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const glowT = tex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }, 1, 1);

export function makeVillage(scene, Q) {
  const tile = tex(128, 128, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 128); for (let r = 0; r < 4; r++) for (let i = -1; i < 5; i++) { const l = 190 + R() * 60, x = i * 32 + (r % 2) * 16; const g = c.createLinearGradient(0, r * 32, 0, r * 32 + 32); g.addColorStop(0, `rgb(${l * .55},${l * .55},${l * .55})`); g.addColorStop(.25, `rgb(${l},${l},${l})`); g.addColorStop(1, `rgb(${l * .92},${l * .92},${l * .92})`); c.fillStyle = g; c.beginPath(); c.roundRect(x + 1, r * 32, 30, 33, [0, 0, 11, 11]); c.fill(); } }, 1, 1);
  const plas = tex(256, 256, (c) => { c.fillStyle = '#eee'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { const l = 205 + R() * 50; c.fillStyle = `rgba(${l},${l},${l - 6},.35)`; c.beginPath(); c.ellipse(R() * 256, R() * 256, 4 + R() * 16, 2 + R() * 7, R() * 3, 0, 7); c.fill(); } }, .35, .35);
  const walls = [], wood = [], stone = [], roofs = [], V = new THREE.Vector3(), group = new THREE.Group(); scene.add(group);
  const units = [], cols = ['#d9cdb8', '#cdbba0', '#c9c6bd', '#d6c0a4'], rcols = ['#8a4b38', '#6e4238', '#4d5866', '#7c5540'];
  const spec = [[-9, -9, 5.6, 7, 3.1, 0], [-1, -13, 5.2, 6.2, 3.4, 1.5], [9, -10.5, 5, 6.4, 3.0, .4], [13.5, -2.5, 5.4, 7.2, 3.6, -1.5], [12, 7, 5, 6, 3.0, -1.1], [-13.5, -.5, 5.4, 6.8, 3.4, 1.6], [-12, 8.5, 5, 6.4, 3.0, 2.3], [-5.5, 14.5, 4.8, 6, 2.9, 2.9], [-18.5, -15, 5, 6, 3.0, .7], [17.5, -13, 5, 6.2, 3.1, -.6]];
  spec.forEach(([x, z, w, d, h, a], hi) => {
    const y = hAt(x, z) - .1, mat = new THREE.Matrix4().makeRotationY(a).setPosition(x, y, z), win = [], add = (arr, g) => arr.push(strip(g).applyMatrix4(mat)); const col = new THREE.Color(cols[hi % 4]), rc = new THREE.Color(rcols[hi % 4]);
    const tint = (g, c) => { g = strip(g); const n = g.attributes.position.count, b = new Float32Array(n * 3); for (let i = 0; i < n; i++) b.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(b, 3)); return g.applyMatrix4(mat); };
    const rh = w * .52, s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(w / 2, h), new THREE.Vector2(0, h + rh), new THREE.Vector2(-w / 2, h)]);
    walls.push(tint(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), col));
    add(stone, box(w + .22, .75, d + .22, 0, .3, 0));
    const len = Math.hypot(w / 2, rh) + .55, ang = Math.atan2(rh, w / 2);
    for (const sd of [-1, 1]) { const g = box(len, .16, d + .9); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * (d + .9) * .55, uv.getX(i) * len * .55 * 1); 
      // 윗면만 기와 방향을 맞춘다
      const p = g.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getZ(i) * .55, sd * -p.getX(i) * .55); g.rotateZ(-sd * ang).translate(sd * (w / 4 + .13), h + rh / 2 + .03, 0); roofs.push(tint(g, rc));
      for (const e of [-1, 1]) add(wood, box(len, .22, .1).rotateZ(-sd * ang).translate(sd * (w / 4 + .13), h + rh / 2 - .08, e * (d / 2 + .44))); }
    add(wood, box(.16, .16, d + .95, 0, h + rh + .1, 0));
    add(stone, box(.7, 2, .7, w * .24, h + rh * .8, -d * .22)); add(stone, box(.86, .16, .86, w * .24, h + rh * .8 + 1, -d * .22));
    // 문과 창
    const f = d / 2 + .02; add(wood, box(1.05, 2.05, .12, -.0, 1.1 + .1, f)); add(stone, box(1.5, .18, .8, 0, .62, f + .35)); add(wood, box(1.5, .1, .8, 0, 2.42, f + .35).rotateX(0)); 
    const W = (px, py, pz, ry, ww = .82, wh = 1.05) => { const m = new THREE.Matrix4().makeRotationY(ry).setPosition(px, py, pz), k = (g, arr) => add(arr, strip(g).applyMatrix4(m)); win.push(strip(new THREE.PlaneGeometry(ww, wh).translate(0, 0, .035)).applyMatrix4(m).applyMatrix4(mat));
      k(box(ww + .22, .11, .16, 0, wh / 2 + .05, .04), wood); k(box(ww + .3, .11, .26, 0, -wh / 2 - .05, .08), wood); for (const e of [-1, 1]) { k(box(.1, wh, .14, e * (ww / 2 + .05), 0, .04), wood); k(box(.4, wh + .1, .06, e * (ww / 2 + .33), 0, .05), wood); } k(box(.045, wh, .06, 0, 0, .05), wood); k(box(ww, .045, .06, 0, .1, .05), wood); };
    W(-w * .31, 1.75, f, 0, .7); W(w * .31, 1.75, f, 0, .7); W(0, h + rh * .28, f, 0, .8, .85); W(0, 1.8, -f, Math.PI, 1); W(0, h + rh * .28, -f, Math.PI, .8, .85);
    for (const sd of [-1, 1]) for (const zz of [-d * .27, d * .2]) W(sd * (w / 2 + .02), 1.8, zz, sd * Math.PI / 2, .82, 1.0);
    const wm = new THREE.MeshStandardMaterial({ color: '#141c26', roughness: .18, metalness: .1, emissive: '#ffab4a', emissiveIntensity: 0 }), wmesh = new THREE.Mesh(merge(win), wm); group.add(wmesh);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(13, 13).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowT, color: '#ff9a3c', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); pool.position.copy(V.set(0, .32, d / 2 + 1.6).applyMatrix4(mat)); pool.position.y = y + .34; group.add(pool);
    const door = new THREE.Vector3(1.1, 2.3, d / 2 + .4).applyMatrix4(mat); units.push({ wm, pool, door, lit: 0, want: 0, x, z, r: Math.max(w, d) * .56 });
  });
  // 광장 우물과 가로등, 담, 부두
  add2(stone, new THREE.CylinderGeometry(1.25, 1.35, .95, 20, 1).translate(0, .45, 0), 0, 0); add2(wood, box(.13, 2.2, .13, -1, 1.4, 0), 0, 0); add2(wood, box(.13, 2.2, .13, 1, 1.4, 0), 0, 0); add2(wood, new THREE.ConeGeometry(1.75, 1, 4).rotateY(.785).translate(0, 2.9, 0), 0, 0);
  function add2(arr, g, x, z, ry = 0) { arr.push(strip(g).applyMatrix4(new THREE.Matrix4().makeRotationY(ry).setPosition(x, hAt(x, z), z))); }
  const lamps = [[4.8, 4.6], [-5.2, 3.8], [4.4, -5.6], [4.6, 17], [5.8, 30], [-6, -4.8]], lampM = []; const iron = [];
  lamps.forEach(([x, z]) => { add2(iron, new THREE.CylinderGeometry(.045, .085, 3.5, 8).translate(0, 1.75, 0), x, z); add2(iron, new THREE.ConeGeometry(.34, .24, 8).translate(0, 3.92, 0), x, z); add2(iron, new THREE.CylinderGeometry(.14, .1, .1, 8).translate(0, 3.5, 0), x, z);
    const m = new THREE.MeshStandardMaterial({ color: '#3a3f46', emissive: '#ffc36b', emissiveIntensity: 0, roughness: .3 }), b = new THREE.Mesh(new THREE.CylinderGeometry(.17, .12, .32, 8), m); b.position.set(x, hAt(x, z) + 3.68, z); group.add(b); const p = new THREE.Mesh(new THREE.PlaneGeometry(11, 11).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowT, color: '#ff9d42', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); p.position.set(x, hAt(x, z) + .3, z); group.add(p); lampM.push({ m, p }); });
  for (let k = 0; k < 150; k++) { const a = k / 150 * 6.283; if (Math.abs(Math.sin(a * 2 + .3)) < .2) continue; for (let l = 0; l < 3; l++) { const r = 24.5 + (R() - .5) * .25, a2 = a + (R() - .5) * .02, x = Math.cos(a2) * r, z = Math.sin(a2) * r; add2(stone, new THREE.DodecahedronGeometry(.4 + R() * .1, 0).rotateX(R() * 3).scale(1.55, .62, .8).translate(0, .15 + l * .37, 0), x, z, -a + 1.57 + (R() - .5) * .3); } }
  const pier = []; for (let k = 0; k < 30; k++) pier.push(box(.52, .12, 2.6 + R() * .25, -49 - k * .62, 1.05 + R() * .04, 6)); for (let k = 0; k < 7; k++) for (const s of [-1.2, 1.2]) pier.push(new THREE.CylinderGeometry(.13, .15, 4.5, 8).translate(-50 - k * 2.9, -.7, 6 + s)); wood.push(...pier.map(strip));
  const m = (g, mat) => group.add(mk(merge2(g), mat)); const merge2 = a => mergeGeometries(a.map(g => { if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; }));
  m(walls, new THREE.MeshStandardMaterial({ map: plas, vertexColors: true, roughness: .95 })); m(roofs, new THREE.MeshStandardMaterial({ map: tile, bumpMap: tile, bumpScale: 3, vertexColors: true, roughness: .8 })); m(wood, std('#4b382a', .85)); m(stone, std('#87807a', .95)); m(iron, std('#1d2126', .5, { metalness: .6 }));
  const pls = [[0, 5, 3.5], [-6, 4.5, 1.5], [5.5, 4.5, -4], [3, 4.2, 17]].slice(0, Q.lights).map(([x, y, z]) => { const l = new THREE.PointLight('#ff9d45', 0, 30, 1.7); l.position.set(x, hAt(x, z) + y, z); scene.add(l); return l; });
  return { units, group, update(dt, t) { let s = 0; units.forEach((u, i) => { u.lit += (u.want - u.lit) * Math.min(1, dt * 5); const f = u.lit * (u.want < 1 && u.want > 0 ? .75 + .25 * Math.sin(t * 23 + i) * Math.sin(t * 7.3) : 1); u.wm.emissiveIntensity = f * 2.7; u.pool.material.opacity = f * .42; s += f; }); s /= units.length; lampM.forEach((l, i) => { const f = Math.max(0, Math.min(1, s * 1.6 - i * .09)); l.m.emissiveIntensity = f * 9; l.p.material.opacity = f * .5; }); pls.forEach(l => l.intensity = s * 34); } };
}

export function makeTurbine() {
  const g = new THREE.Group(), white = std('#e3e4e2', .42), dark = std('#4a5058', .5, { metalness: .4 }), red = std('#b4402f', .5);
  const TH = 15; const pts = []; for (let i = 0; i <= 14; i++) { const k = i / 14; pts.push(new THREE.Vector2(.62 - .32 * k, k * TH)); } g.add(mk(new THREE.LatheGeometry(pts, 28), white));
  g.add(mk(new THREE.CylinderGeometry(1.35, 1.6, .7, 24).translate(0, .1, 0), std('#8d8a84', .95))); const dr = mk(box(.55, 1.25, .1, 0, 1.15, .6), dark); g.add(dr);
  const top = new THREE.Group(); top.position.y = TH; g.add(top);
  const s = new THREE.Shape(); s.moveTo(-1.0, -.42); s.lineTo(2.3, -.34); s.quadraticCurveTo(2.75, -.25, 2.7, .1); s.quadraticCurveTo(2.6, .52, 2.0, .55); s.lineTo(-.9, .55); s.quadraticCurveTo(-1.15, .5, -1.15, 0); s.quadraticCurveTo(-1.15, -.4, -1.0, -.42);
  top.add(mk(new THREE.ExtrudeGeometry(s, { depth: .8, bevelEnabled: true, bevelSize: .14, bevelThickness: .14, bevelSegments: 5, curveSegments: 10 }).translate(0, .3, -.4), white)); const van = mk(box(.7, .5, .04, 2.2, 1.35, 0), dark); top.add(van);
  const rot = new THREE.Group(); rot.position.set(-1.5, .34, 0); top.add(rot);
  const hp = []; for (let i = 0; i <= 12; i++) { const k = i / 12 * Math.PI / 2; hp.push(new THREE.Vector2(Math.max(.001, .55 * Math.sin(k)), .85 * Math.cos(k))); } rot.add(mk(new THREE.LatheGeometry(hp, 24).rotateZ(Math.PI / 2), white)); rot.add(mk(new THREE.CylinderGeometry(.55, .55, .5, 24).rotateZ(Math.PI / 2).translate(.25, 0, 0), white));
  // 날개: 단면(익형)을 뿌리에서 끝까지 이어 붙인다
  const BL = 8.6, NS = 22, NP = 18, P = [], I = [];
  for (let i = 0; i <= NS; i++) { const k = i / NS, r = .3 + k * BL, c = (k < .18 ? .42 + (1.12 - .42) * Math.sin(k / .18 * 1.57) : 1.12 - (1.12 - .16) * Math.pow((k - .18) / .82, .8)) * (k > .97 ? .55 : 1), th = c * (k < .18 ? .9 - .62 * k / .18 : .28 - .14 * k), tw = (1 - k) * (1 - k) * .42 + .06;
    for (let j = 0; j < NP; j++) { const a = j / NP * 6.283, x = Math.cos(a), y = Math.sin(a) * (1 - .55 * Math.max(0, -x) * Math.min(1, k * 6)); const u = (x * .5 + .12) * c, v = y * .5 * th; P.push(v * Math.cos(tw) - u * Math.sin(tw) - .35 * k * k, r, u * Math.cos(tw) + v * Math.sin(tw)); if (i < NS) { const n = (j + 1) % NP, b = i * NP; I.push(b + j, b + n, b + NP + j, b + n, b + NP + n, b + NP + j); } } }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); bg.setIndex(I); bg.computeVertexNormals(); const pit = [];
  white.side = THREE.DoubleSide;
  for (let i = 0; i < 3; i++) { const b = new THREE.Group(); b.rotation.x = i * 2.0944; const p = mk(bg, white); const tip = mk(bg, red); tip.visible = false; b.add(p); rot.add(b); pit.push(p); }
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 8), new THREE.MeshStandardMaterial({ color: '#400', emissive: '#ff2a1a', emissiveIntensity: 0 })); beacon.position.set(1.4, 1.1, 0); top.add(beacon);
  return { g, rot, pit, beacon, white, top, TH, ghost(on, ok) { white.transparent = on; white.opacity = on ? .5 : 1; white.emissive.set(on ? (ok ? '#2b7f86' : '#8a2a1a') : '#000'); white.emissiveIntensity = on ? .55 : 0; } };
}

export function makeHero() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const coat = std('#a8452f', .9), pant = std('#2f3440', .95), boot = std('#3b2a1f', .7), skin = std('#d8a583', .7), hair = std('#231a18', .7), pack = std('#5b5a3c', .95), strap = std('#33281d', .8), metal = std('#b9a06a', .35, { metalness: .8 });
  const cap = (r, l, m, x, y, z, p = body) => { const o = mk(new THREE.CapsuleGeometry(r, l, 6, 14), m); o.position.set(x, y, z); p.add(o); return o; };
  const limb = (x, y, len1, len2, r1, r2, m1, m2, end) => { const a = new THREE.Group(); a.position.set(x, y, 0); body.add(a); cap(r1, len1 - r1, m1, 0, -len1 / 2, 0, a); const b = new THREE.Group(); b.position.y = -len1; a.add(b); cap(r2, len2 - r2, m2, 0, -len2 / 2, 0, b); end && end(b); return { a, b }; };
  const foot = b => { const f = mk(new THREE.CapsuleGeometry(.075, .15, 6, 12).rotateX(Math.PI / 2).scale(1, .8, 1), boot); f.position.set(0, -.42, .055); b.add(f); const c = mk(new THREE.CylinderGeometry(.088, .08, .2, 14), boot); c.position.y = -.3; b.add(c); };
  const L = limb(-.1, .88, .42, .42, .095, .07, pant, pant, foot), Rr = limb(.1, .88, .42, .42, .095, .07, pant, pant, foot);
  // 코트: 옆모습 곡선을 돌려 만들고 앞뒤를 눌러 준다
  const pr = [[.255, .66], [.262, .7], [.235, .84], [.2, .98], [.198, 1.06], [.222, 1.22], [.225, 1.32], [.19, 1.41], [.1, 1.46], [.085, 1.48]].map(p => new THREE.Vector2(...p)); const c = mk(new THREE.LatheGeometry(new THREE.SplineCurve(pr).getPoints(30), 28).scale(1, 1, .74), coat); coat.side = THREE.DoubleSide; body.add(c);
  const belt = mk(new THREE.TorusGeometry(.2, .018, 8, 28).rotateX(Math.PI / 2).scale(1, 1.4, .76), strap); belt.position.y = 1.03; body.add(belt);
  const hand = b => { const h = mk(new THREE.SphereGeometry(.052, 12, 10).scale(.85, 1.25, .9), skin); h.position.y = -.29; b.add(h); const cu = mk(new THREE.CylinderGeometry(.062, .066, .07, 14), strap); cu.position.y = -.2; b.add(cu); };
  const AL = limb(-.235, 1.36, .28, .25, .066, .055, coat, coat, hand), AR = limb(.235, 1.36, .28, .25, .066, .055, coat, coat, hand); AL.a.rotation.z = -.13; AR.a.rotation.z = .13;
  const head = new THREE.Group(); head.position.y = 1.6; body.add(head); head.add(mk(new THREE.SphereGeometry(.125, 24, 18).scale(.92, 1.12, 1), skin)); cap(.052, .06, skin, 0, -.12, 0, head);
  const hc = mk(new THREE.SphereGeometry(.142, 24, 18, 0, 6.283, 0, 1.62).scale(.98, 1.08, 1.05), hair); hc.position.set(0, .015, -.014); hc.rotation.x = -.72; head.add(hc); const tail = mk(new THREE.CapsuleGeometry(.045, .13, 6, 12), hair); tail.position.set(0, -.03, -.165); tail.rotation.x = .35; head.add(tail); for (const s of [-1, 1]) { const e = mk(new THREE.SphereGeometry(.013, 8, 8), hair, false); e.position.set(s * .042, .012, .118); head.add(e); }
  const nose = mk(new THREE.SphereGeometry(.017, 8, 8), skin, false); nose.position.set(0, -.018, .128); head.add(nose);
  // 배낭 + 작은 풍속계
  const bp = mk(new THREE.CapsuleGeometry(.14, .2, 8, 18).scale(1.12, 1, .74), pack); bp.position.set(0, 1.2, -.235); body.add(bp); const pk = mk(new THREE.CapsuleGeometry(.07, .1, 6, 12).rotateZ(Math.PI / 2).scale(1, 1, .7), pack); pk.position.set(0, 1.1, -.345); body.add(pk); const roll = mk(new THREE.CapsuleGeometry(.062, .28, 6, 14).rotateZ(Math.PI / 2), std('#8b7a58', .95)); roll.position.set(0, 1.4, -.245); body.add(roll); for (const s of [-1, 1]) { const st = mk(new THREE.TorusGeometry(.15, .017, 6, 18, 3.6).rotateY(Math.PI / 2), strap); st.position.set(s * .125, 1.28, -.045); st.rotation.x = -.5; body.add(st); }
  const mast = mk(new THREE.CylinderGeometry(.007, .007, .5, 6), metal); mast.position.set(.13, 1.62, -.27); body.add(mast); const cups = new THREE.Group(); cups.position.set(.13, 1.88, -.27); body.add(cups); for (let i = 0; i < 3; i++) { const a = i * 2.094, r = mk(new THREE.CylinderGeometry(.004, .004, .1, 5).rotateZ(1.57).translate(.05, 0, 0).rotateY(a), metal); cups.add(r); const q = mk(new THREE.SphereGeometry(.027, 12, 8, 0, 3.1416).translate(0, 0, 0), metal); q.material.side = THREE.DoubleSide; q.position.set(Math.cos(a) * .1, 0, -Math.sin(a) * .1); q.rotation.y = a; cups.add(q); }
  const lan = new THREE.Mesh(new THREE.CapsuleGeometry(.03, .04, 6, 10), new THREE.MeshStandardMaterial({ color: '#332', emissive: '#ffb65c', emissiveIntensity: 5 })); lan.position.set(-.17, 1.02, -.25); body.add(lan);
  const lamp = new THREE.PointLight('#ffae5c', 0, 9, 1.8); lamp.position.set(-.25, 1.1, -.3); body.add(lamp);
  const col = mk(new THREE.TorusGeometry(.095, .042, 10, 22).rotateX(Math.PI / 2).scale(1.08, 1, 1), std('#d8b15a', .95)); col.position.y = 1.475; body.add(col);
  // 목도리: 바람을 따라 날린다(바람 방향과 세기를 눈으로 읽는 도구)
  const SN = 12, sp = Array.from({ length: SN }, () => new THREE.Vector3()), so = sp.map(v => v.clone()), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SN * 6), 3)); const si = []; for (let i = 0; i < SN - 1; i++) { const a = i * 2; si.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } sg.setIndex(si); const sm = new THREE.Mesh(sg, std('#d8b15a', .95, { side: THREE.DoubleSide })); sm.castShadow = true; sm.frustumCulled = false; let init = false; const A = new THREE.Vector3(), D = new THREE.Vector3();
  let ph = 0, sw = 0, carry = 0;
  return { g, scarf: sm, lamp, setCarry: v => carry = v, update(dt, speed, wind, t) {
    ph += speed * dt * 1.75; sw += (Math.min(1, speed / 3) - sw) * Math.min(1, dt * 9); const run = Math.min(1, Math.max(0, speed - 4) / 4), am = sw * (.55 + .35 * run), s = Math.sin(ph), k = Math.cos(ph);
    L.a.rotation.x = -s * am; Rr.a.rotation.x = s * am; L.b.rotation.x = Math.max(.05, (k * .5 + .5) * am * 1.5); Rr.b.rotation.x = Math.max(.05, (-k * .5 + .5) * am * 1.5);
    AL.a.rotation.x = carry ? -1.0 : s * am * .8; AR.a.rotation.x = carry ? -1.0 : -s * am * .8; AL.b.rotation.x = carry ? -.7 : -.2 - am * (.4 + run * .8); AR.b.rotation.x = AL.b.rotation.x;
    body.position.y = Math.abs(k) * .035 * sw - .02 * sw; body.rotation.x = .04 * sw + .13 * run + Math.min(.12, wind * .004); body.rotation.z = s * .025 * sw; head.rotation.x = -body.rotation.x * .6; c.rotation.y = s * .06 * sw; cups.rotation.y += dt * wind * 1.5;
    A.set(.05, 1.47, -.1).applyMatrix4(body.matrixWorld); if (!init) { init = true; sp.forEach((v, i) => { v.copy(A); v.x += i * .08; so[i].copy(v); }); }
    const h = Math.min(dt, .033); for (let i = 1; i < SN; i++) { const p = sp[i]; D.copy(p).sub(so[i]).multiplyScalar(.93); so[i].copy(p); p.add(D); p.y -= 7 * h * h; p.x += wind * 2.6 * h * h; p.y += (wind * .62 + Math.sin(t * 9 - i * .9) * wind * 1.5) * h * h; p.z += Math.sin(t * 7 - i * .8) * wind * 1.9 * h * h; }
    for (let n = 0; n < 6; n++) { sp[0].copy(A); for (let i = 1; i < SN; i++) { D.copy(sp[i]).sub(sp[i - 1]); const l = D.length() || 1e-4; D.multiplyScalar((l - .085) / l); if (i > 1) { sp[i - 1].addScaledVector(D, .5); sp[i].addScaledVector(D, -.5); } else sp[i].addScaledVector(D, -1); } }
    const pa = sg.attributes.position; for (let i = 0; i < SN; i++) { const w = .065 + .02 * i / SN; pa.setXYZ(i * 2, sp[i].x, sp[i].y + w, sp[i].z); pa.setXYZ(i * 2 + 1, sp[i].x, sp[i].y - w, sp[i].z + .02 * Math.sin(i + t * 4)); } pa.needsUpdate = true; sg.computeVertexNormals();
  } };
}

// 발전기에서 마을까지 전신주와 전선을 잇고, 전기가 흐르는 빛을 보인다
export function makeLine(scene, from) {
  const g = new THREE.Group(); scene.add(g); const to = new THREE.Vector3(5, 0, -3), a = from.clone(), L = Math.hypot(a.x - to.x, a.z - to.z), n = Math.max(2, Math.round(L / 13)), top = [], pg = [], wire = [], P = [], K = [];
  for (let i = 0; i <= n; i++) { const k = i / n, x = a.x + (to.x - a.x) * k, z = a.z + (to.z - a.z) * k, y = hAt(x, z); if (i === 0) { top.push(new THREE.Vector3(x, y + 1.6, z)); continue; } pg.push(new THREE.CylinderGeometry(.075, .12, 6, 8).translate(x, y + 2.8, z)); const an = Math.atan2(to.x - a.x, to.z - a.z); pg.push(box(1.5, .1, .12).rotateY(an).translate(x, y + 5.4, z)); top.push(new THREE.Vector3(x, y + 5.5, z)); }
  g.add(mk(merge(pg), std('#4d3b2c', .95)));
  const S = 14; let d = 0; for (let i = 0; i < n; i++) for (let j = 0; j < S; j++) { const at = k => { const v = top[i].clone().lerp(top[i + 1], k); v.y -= 4 * k * (1 - k) * .9; return v; }; const p = at(j / S), q = at((j + 1) / S), l = p.distanceTo(q); wire.push([p, q, d, d + l]); d += l; }
  const mat = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { t: U.t, on: { value: 0 }, grow: { value: 0 } }, vertexShader: 'attribute float d;attribute vec3 q;attribute float s;varying float vd;varying float vz;void main(){vd=d;vec4 a=viewMatrix*vec4(position,1.),b=viewMatrix*vec4(q,1.);vec2 k=normalize((b.xy/-b.z-a.xy/-a.z)*vec2(1.)+1e-5);a.xy+=vec2(-k.y,k.x)*s*max(.028,-a.z*.0011);vz=-a.z;gl_Position=projectionMatrix*a;}', fragmentShader: 'uniform float t,on,grow;varying float vd;varying float vz;void main(){if(vd>grow)discard;float p=pow(max(0.,sin(vd*.42-t*7.)),14.);gl_FragColor=vec4(mix(vec3(.02,.022,.028),vec3(6.,3.2,1.0),p*on),1.);}' });
  const I = [], dd = [], qq = [], ss = []; wire.forEach(([p, q, d0, d1], i) => { const e = q.clone().sub(p), pe = q.clone().add(e), b = i * 4; P.push(...p.toArray(), ...p.toArray(), ...q.toArray(), ...q.toArray()); qq.push(...q.toArray(), ...q.toArray(), ...pe.toArray(), ...pe.toArray()); dd.push(d0, d0, d1, d1); ss.push(1, -1, 1, -1); I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); });
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); wg.setAttribute('q', new THREE.Float32BufferAttribute(qq, 3)); wg.setAttribute('d', new THREE.Float32BufferAttribute(dd, 1)); wg.setAttribute('s', new THREE.Float32BufferAttribute(ss, 1)); wg.setIndex(I); const wm = new THREE.Mesh(wg, mat); wm.frustumCulled = false; g.add(wm);
  return { g, len: d, mat, done: false };
}

// 바람결: 바람을 따라 흐르는 가는 빛줄기. 바람이 센 곳일수록 길고 또렷하다.
export function makeWindFx(scene, n) {
  const T = 18, P = Array.from({ length: n }, () => ({ tr: [], life: 0, max: 0 })), g = new THREE.BufferGeometry(), pos = new Float32Array(n * T * 6), al = new Float32Array(n * T * 2), idx = []; for (let k = 0; k < n; k++) for (let i = 0; i < T - 1; i++) { const a = (k * T + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('al', new THREE.BufferAttribute(al, 1)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color('#dfeef2') } }, vertexShader: 'attribute float al;varying float a;void main(){vec4 q=modelViewMatrix*vec4(position,1.);a=al*smoothstep(2.5,8.,-q.z);gl_Position=projectionMatrix*q;}', fragmentShader: 'uniform vec3 c;varying float a;void main(){gl_FragColor=vec4(c,a);}' })); m.frustumCulled = false; m.renderOrder = 3; scene.add(m);
  const born = (p, f) => { const x = f.x + (Math.random() - .5) * 74 - 10, z = f.z + (Math.random() - .5) * 74, y = Math.max(0, hAt(x, z)) + .8 + Math.random() * Math.random() * 9; p.o = y - Math.max(0, hAt(x, z)); p.x = x; p.z = z; p.y = y; p.tr = Array.from({ length: T }, () => [x, y, z]); p.life = 0; p.max = 1.6 + Math.random() * 2; p.s = Math.random() * 6; };
  return { m, update(dt, f, gust, t, strength) { P.forEach((p, k) => { if (!p.max || p.life > p.max) born(p, f); p.life += dt; const v = windBase(p.x, p.z) * gust; p.x += v * dt * 1.55; p.z += Math.sin(p.x * .12 + p.s) * v * .16 * dt; const ty = Math.max(0, hAt(p.x, p.z)) + p.o; p.y += (ty - p.y) * Math.min(1, dt * 3); p.tr.pop(); p.tr.unshift([p.x, p.y + Math.sin(t * 2 + p.s + p.x * .2) * .15, p.z]);
      const e = Math.sin(Math.min(1, p.life / p.max) * Math.PI), a = e * Math.min(1, Math.max(0, (v - 2.5) / 10)) * .5 * strength; for (let i = 0; i < T; i++) { const q = p.tr[i], j = (k * T + i) * 6, w = .032 * (1 - i / T) + .004; pos[j] = q[0]; pos[j + 1] = q[1] + w; pos[j + 2] = q[2]; pos[j + 3] = q[0]; pos[j + 4] = q[1] - w; pos[j + 5] = q[2]; al[(k * T + i) * 2] = al[(k * T + i) * 2 + 1] = a * (1 - i / T); } }); g.attributes.position.needsUpdate = g.attributes.al.needsUpdate = true; } };
}
export function makeRain(scene, n) {
  const g = new THREE.BufferGeometry(), p = [], o = []; for (let i = 0; i < n; i++) { const x = Math.random() * 50, y = Math.random() * 26, z = Math.random() * 50; p.push(x, y, z, x, y, z); o.push(0, 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('e', new THREE.Float32BufferAttribute(o, 1)); const u = { t: U.t, f: U.focus, a: { value: 0 } };
  const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: 'attribute float e;uniform float t;uniform vec3 f;varying float k;void main(){vec3 v=vec3(17.,-24.,2.);vec3 b=f-vec3(25.,8.,25.);vec3 p=b+mod(position+v*t-b,vec3(50.,26.,50.))-v*e*.035;k=1.-e;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'uniform float a;varying float k;void main(){gl_FragColor=vec4(.62,.72,.82,a*.38*k);}' })); m.frustumCulled = false; m.visible = false; m.renderOrder = 4; scene.add(m); return { set(v) { u.a.value = v; m.visible = v > .01; } };
}
