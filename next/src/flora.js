// 땅·풀·나무·바위
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { REG, FIELD, heatAt, riverX, WORLD, N, H, heightTex, hAt, slopeAt, forest, pathDist, noise, fbm, ss, landColor } from './land.js';
import { U, OV } from './env.js';
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
let seed = 7; export const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const WINDGL = `uniform float t,gust;`;
const bind = (m, extra, v, f) => { m.onBeforeCompile = s => { s.uniforms.t = U.t; s.uniforms.gust = U.gust; Object.assign(s.uniforms, extra || {}); v && (s.vertexShader = v(s.vertexShader)); f && (s.fragmentShader = f(s.fragmentShader)); }; return m; };

export function makeLand(scene, Q) { seed = 7; const id = REG.id, snow = !!REG.snow;
  const g = new THREE.PlaneGeometry(WORLD, WORLD, N - 1, N - 1).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, H[i]); g.computeVertexNormals();
  const m = bind(new THREE.MeshStandardMaterial({ roughness: .96 }), { cT: { value: heightTex.c }, ovT: U.ovT, ovK: U.ovK },
    s => s.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;'),
    s => s.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform sampler2D cT;${OV}float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <map_fragment>', `vec2 q=(vW.xz/${WORLD}.*${N - 1}.+${N / 2}.)/${N}.;vec3 lc=texture2D(cT,q).rgb;float dn=n2(vW.xz*3.1)*.5+n2(vW.xz*9.)*.3+n2(vW.xz*.7)*.35;lc*=.94+.20*smoothstep(.42,.62,n2(vW.xz*.55)*.7+n2(vW.xz*2.3)*.3)+.10*dn;
        float wet=${id === 'coast' ? '1.-smoothstep(.15,1.1,vW.y)' : '0.'};lc*=1.-.42*wet;diffuseColor.rgb=lc;`)
      .replace('#include <opaque_fragment>', 'outgoingLight=overlay(outgoingLight,vW);\n#include <opaque_fragment>').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.35,wet*.8);')
      .replace('#include <normal_fragment_maps>', `{float e=.12;vec2 w2=vW.xz*3.4;float b=n2(w2)+.5*n2(w2*2.7);vec3 nb=normalize(vec3(b-n2(w2+vec2(e,0.))-.5*n2((w2+vec2(e,0.))*2.7),.55,b-n2(w2+vec2(0.,e))-.5*n2((w2+vec2(0.,e))*2.7)));float dst=length(vViewPosition);normal=normalize(normal+(viewMatrix*vec4(nb.x,0.,nb.z,0.)).xyz*.38*exp(-dst*.03));}`));
  const land = new THREE.Mesh(g, m); land.receiveShadow = true; land.castShadow = Q.shadow; scene.add(land);

  // ── 풀: 카메라 주변을 따라다니는 한 덩어리 ──
  const n = Q.grass, S = Q.grassR, bg = new THREE.InstancedBufferGeometry(), V = [], I = [], seg = 3;
  for (let i = 0; i <= seg; i++) { const y = i / seg, w = .5 * (1 - y * y * .92); V.push(-w, y, 0, w, y, 0); if (i < seg) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  bg.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(V.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); bg.setIndex(I);
  const o = new Float32Array(n * 4); for (let i = 0; i < n; i++) { o[i * 4] = R() * S; o[i * 4 + 1] = R() * S; o[i * 4 + 2] = R(); o[i * 4 + 3] = R(); } bg.setAttribute('o', new THREE.InstancedBufferAttribute(o, 4)); bg.instanceCount = n;
  const gm = bind(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .75, envMapIntensity: .6 }), { hT: { value: heightTex.h }, cT: { value: heightTex.c }, focus: U.focus },
    s => s.replace('#include <common>', `#include <common>\nattribute vec4 o;${WINDGL}uniform vec3 focus;uniform sampler2D hT,cT;varying vec3 gc;varying float gy;`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);')
      .replace('#include <begin_vertex>', `vec2 c=focus.xz+mod(o.xy-focus.xz,${S}.)-${S / 2}.;vec2 uv2=(c/${WORLD}.*${N - 1}.+${N / 2}.)/${N}.;vec4 hd=texture2D(hT,uv2);float ed=1.-smoothstep(.36,.5,length(c-focus.xz)/${S}.);
        ed*=smoothstep(1.4,3.6,distance(cameraPosition,vec3(c.x,hd.r+.4,c.y)));float patchy=.55+.45*sin(c.x*.31+sin(c.y*.23)*2.)*cos(c.y*.27);float ht=(.24+.30*o.w*o.w+.22*patchy)*step(o.z*.95,hd.g)*ed;float an=o.z*6.283;vec2 dr=vec2(cos(an),sin(an));
        float ws=hd.b*gust;float wv=sin(c.x*.33-t*(1.6+ws*.12)+sin(c.y*.19)*1.6)*.5+.5;float bend=clamp(ws*.045,0.,1.1)*(.45+.75*wv)+.12*sin(t*5.+o.z*40.)*min(ws*.09,1.);
        float y=position.y;vec3 transformed=vec3(c.x,hd.r-.04,c.y);transformed.xz+=dr*position.x*(.062+.035*o.w);transformed.y+=y*ht*(1.-.32*bend*y);transformed.x+=bend*ht*y*y*.95;transformed.xz+=dr.yx*y*y*ht*.22*(o.w-.5);
        gc=texture2D(cT,uv2).rgb*(.82+.45*o.w)+vec3(.05,.045,.0)*o.w*wv*smoothstep(4.,11.,ws);gc=mix(gc,mix(vec3(.52,.60,.26),vec3(.75,.42,.12),step(.5,fract(o.z*37.))),step(.984,o.w)*smoothstep(.55,.8,y));gy=y;`),
    s => s.replace('#include <common>', '#include <common>\nvarying vec3 gc;varying float gy;').replace('#include <map_fragment>', 'diffuseColor.rgb=gc*mix(vec3(.86,.92,.84),vec3(1.36,1.40,1.04),gy*gy);')
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'));
  const grass = new THREE.Mesh(bg, gm); grass.frustumCulled = false; grass.receiveShadow = true; scene.add(grass);

  // ── 나무: 잎 뭉치를 겹친 풍성한 수관 ──
  const leafT = cv(256, 256, (c, w) => { for (let i = 0; i < 150; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * 96, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, l = 150 + R() * 105; c.fillStyle = `rgb(${l},${l},${l})`; c.save(); c.translate(x, y); c.rotate(R() * 6.28); c.beginPath(); c.ellipse(0, 0, 15, 6.5, 0, 0, 6.28); c.fill(); c.restore(); } });
  // 자작나무 껍질: 흰 바탕에 가로로 갈라진 검은 무늬
  const barkT = cv(128, 256, (c, w, h) => { c.fillStyle = '#e6e1d3'; c.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { c.fillStyle = Math.random() < .3 ? '#3f3a35' : '#8d867a'; const l = 6 + Math.random() * 30; c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, l / 2, 1 + Math.random() * 2.4, 0, 0, 7); c.fill(); } c.fillStyle = '#5b5148'; c.fillRect(0, h - 14, w, 14); }); barkT.colorSpace = THREE.SRGBColorSpace;
  const canopy = (blobs, per, sz) => { const gs = []; for (const [bx, by, bz, br] of blobs) for (let i = 0; i < per; i++) {
      const u = R() * 2 - 1, a = R() * 6.283, q = Math.sqrt(1 - u * u), d = new THREE.Vector3(q * Math.cos(a), u, q * Math.sin(a)); if (d.y < -.55) d.y *= -.4; const k = new THREE.PlaneGeometry(sz, sz); k.rotateZ(R() * 6.28); k.lookAt(d.clone().add(new THREE.Vector3(R() - .5, R() - .5, R() - .5).multiplyScalar(1.3))); k.translate(bx + d.x * br, by + d.y * br * .85, bz + d.z * br);
      const nn = new THREE.Vector3(bx * .6 + d.x * br, (by - blobs[0][1]) * .6 + d.y * br + .5, bz * .6 + d.z * br).normalize(), na = k.attributes.normal; for (let v = 0; v < 4; v++) na.setXYZ(v, nn.x, nn.y, nn.z); const ao = .68 + .38 * ss(-.6, .7, d.y), ca = new Float32Array(12).fill(ao * (.85 + R() * .3)); k.setAttribute('color', new THREE.BufferAttribute(ca, 3)); gs.push(k); } return mergeGeometries(gs); };
  const kinds = [
    { leaf: canopy([[0, 4.3, 0, 1.75], [1.15, 3.7, .5, 1.25], [-1.05, 3.9, -.5, 1.3], [.1, 5.3, -.2, 1.15]], Q.leaf, 1.45), th: 3.6, tr: .2, cols: id === 'valley' ? ['#86a83c', '#a3ab42', '#cda445', '#6d9a40'] : ['#7fa63a', '#94b444', '#68953a'] },
    { leaf: canopy([[0, 1.7, 0, .62], [0, 2.4, 0, .76], [0, 3.1, 0, .78], [0, 3.8, 0, .72], [0, 4.5, 0, .62], [0, 5.2, 0, .48], [0, 5.9, 0, .32], [0, 6.5, 0, .16]], Math.round(Q.leaf * .42), .95), th: 1.6, tr: .13, cols: snow ? ['#7d958f', '#9fb1b0', '#5f7a70'] : ['#3f7048', '#4b7d4c'] }];
  const FIELD_ON = (x, z) => id === 'plain' && FIELD(x, z) > .3 || id === 'volcano' && heatAt(x, z) > 95 || id === 'valley' && Math.abs(x - riverX(z)) < 7; const spots = [[], []]; let guard = 0;
  while (spots[0].length + spots[1].length < Q.trees && guard++ < 9000) { const x = R() * 230 - (id === 'coast' ? 80 : 115), z = R() * 230 - (id === 'coast' ? 125 : 115); if (R() > forest(x, z) && !(R() < .02 && Math.hypot(x, z) > 24 && pathDist(x, z) > 5)) continue; const y = hAt(x, z); if (y < 3 || slopeAt(x, z) > .7 || y > REG.wood[1] + 7 || FIELD_ON(x, z)) continue; spots[!snow && noise(x * .07, z * .07 + 9) > (id === 'valley' ? .46 : .52) ? 0 : 1].push([x, y, z, .8 + R() * .65]); }
  [[-17, 13], [16, 17], [-19, -9], [19, -5]].forEach(([x, z], i) => spots[i < 2 && !snow ? 0 : 1].push([x, hAt(x, z), z, 1.1]));
  const trunks = [], M = new THREE.Matrix4(), q = new THREE.Quaternion(), D = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  kinds.forEach((k, ki) => {
    const lm = bind(new THREE.MeshStandardMaterial({ map: leafT, alphaTest: .45, side: THREE.DoubleSide, roughness: .85, vertexColors: true, envMapIntensity: .55 }), null,
      s => s.replace('#include <common>', '#include <common>\n' + WINDGL).replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec3 ip=vec3(instanceMatrix[3]);float sw=(sin(t*1.7+ip.x*.4+position.y)*.5+.5)*gust*.055*position.y*.5;transformed.x+=sw;transformed+=normal*sin(t*6.+position.x*5.+position.z*7.+ip.z)*.022*min(gust,2.5);\n#endif`),
      s => s.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'));
    const im = new THREE.InstancedMesh(k.leaf, lm, spots[ki].length); im.castShadow = Q.shadow; im.receiveShadow = true;
    const tk = new THREE.InstancedMesh(new THREE.CylinderGeometry(k.tr * .55, k.tr * 1.35, k.th, 7).translate(0, k.th / 2 - .2, 0), new THREE.MeshStandardMaterial({ ...(ki || snow ? { color: '#6b5442' } : { map: barkT }), roughness: 1 }), spots[ki].length); tk.castShadow = Q.shadow;
    spots[ki].forEach(([x, y, z, s], i) => { q.setFromAxisAngle(up, R() * 6.28); M.compose(D.set(x, y, z), q, new THREE.Vector3(s, s * (.9 + R() * .3), s)); im.setMatrixAt(i, M); tk.setMatrixAt(i, M); im.setColorAt(i, col.set(k.cols[i % k.cols.length]).offsetHSL((R() - .5) * .03, 0, (R() - .5) * .05)); trunks.push([x, z, .5 * s]); });
    im.frustumCulled = tk.frustumCulled = false; scene.add(im, tk);
  });

  // ── 바위 ──
  const rg = new THREE.IcosahedronGeometry(1, 3), rp = rg.attributes.position, tv = new THREE.Vector3(); for (let i = 0; i < rp.count; i++) { tv.fromBufferAttribute(rp, i); const f = .72 + fbm(tv.x * 1.6 + 5, tv.y * 1.6 + tv.z * 1.3) * .62; rp.setXYZ(i, tv.x * f * 1.15, tv.y * f * .8, tv.z * f); } rg.computeVertexNormals();
  const rk = [], rocks = []; guard = 0; while (rk.length < 95 && guard++ < 6000) { const x = R() * 210 - (id === 'coast' ? 85 : 105), z = R() * 210 - 110, y = hAt(x, z), sl = slopeAt(x, z); if (Math.hypot(x, z) < 20 || pathDist(x, z) < 3 || y < -.6) continue; if (id === 'plain' && FIELD(x, z) > .1) continue; const w = (y < 2 ? .5 : 0) + (id === 'valley' && Math.abs(x - riverX(z)) < 6 ? .6 : 0) + (id === 'plain' && z < -45 ? .14 : 0) + (id === 'volcano' ? .05 : 0) + ss(.7, 1.1, sl) * .22 + .02; if (R() < w) rk.push([x, y, z, .3 + R() * R() * 1.3]); }
  const ri = new THREE.InstancedMesh(rg, new THREE.MeshStandardMaterial({ color: '#d6d4c8', roughness: .95 }), rk.length); rk.forEach(([x, y, z, s], i) => { q.setFromEuler(new THREE.Euler(R() * .6, R() * 6.28, R() * .6)); ri.setMatrixAt(i, M.compose(D.set(x, y - s * .25, z), q, new THREE.Vector3(s, s, s))); ri.setColorAt(i, col.setHSL(.11, .03, (snow ? .16 : .4) + R() * .16)); if (s > .9) trunks.push([x, z, s]); if (s > .42) { const k = { x, z, r: s * .98, R: s, top: y + s * .55 }; k.r0 = k.r; rocks.push(k); } }); ri.castShadow = Q.shadow; ri.receiveShadow = true; scene.add(ri);
  // 시설을 세운 자리의 나무를 치운다
  const all = []; scene.traverse(o => { if (o.isInstancedMesh) all.push(o); }); const Z = new THREE.Matrix4().makeScale(0, 0, 0), keep = new Map();
  return { trunks, rocks, grass, clear(list) { all.forEach(im => { if (!keep.has(im)) keep.set(im, im.instanceMatrix.array.slice()); const o = keep.get(im), a = im.instanceMatrix.array; for (let i = 0; i < im.count; i++) { const x = o[i * 16 + 12], z = o[i * 16 + 14], hit = list.some(b => Math.hypot(b.x - x, b.z - z) < b.r); for (let k = 0; k < 16; k++) a[i * 16 + k] = hit && k < 12 ? 0 : o[i * 16 + k]; } im.instanceMatrix.needsUpdate = true; }); trunks.forEach(t => { t[3] ??= t[2]; t[2] = list.some(b => Math.hypot(b.x - t[0], b.z - t[1]) < b.r) ? -9 : t[3]; }); rocks.forEach(t => { t.r = list.some(b => Math.hypot(b.x - t.x, b.z - t.z) < b.r) ? -9 : t.r0; }); } };
}
