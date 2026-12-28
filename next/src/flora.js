// 땅·풀·나무·바위
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { REG, FIELD, heatAt, riverX, WORLD, N, H, heightTex, hAt, slopeAt, forest, pathDist, noise, fbm, ss, landColor } from './land.js';
import { U, OV } from './env.js'; import { broad, conifer, spray } from './trees.js'; import { makeDecor } from './decor.js'; import { snowOn } from './air.js'; import { rocky, rockTex, soilTex, noiseTex, makeAO, touchAO, makeFar } from './surface.js';
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
let seed = 7; export const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const WINDGL = `uniform float t,gust;`;
const bind = (m, extra, v, f) => { m.onBeforeCompile = s => { s.uniforms.t = U.t; s.uniforms.gust = U.gust; Object.assign(s.uniforms, extra || {}); v && (s.vertexShader = v(s.vertexShader)); f && (s.fragmentShader = f(s.fragmentShader)); }; return m; };

export function makeLand(scene, Q) { seed = 7; const id = REG.id, snow = !!REG.snow;
  const g = new THREE.PlaneGeometry(WORLD, WORLD, N - 1, N - 1).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, H[i]); g.computeVertexNormals();
  // 태블릿에서는 비스듬히 본 무늬를 다듬는 값과 가까운 바위의 잔무늬 한 겹을 뺀다
  rockTex().anisotropy = soilTex().anisotropy = Q.leaf < 40 ? 1 : 4; makeFar(scene); const aoT = { value: makeAO() }, RC = { coast: ['.245,.215,.18', '.47,.41,.33'], valley: ['.15,.175,.175', '.36,.385,.35'], plain: ['.24,.205,.165', '.45,.39,.30'], volcano: ['.075,.075,.085', '.21,.20,.20'] }[id];
  const m = bind(new THREE.MeshStandardMaterial({ roughness: .96 }), { cT: { value: heightTex.c }, hT: { value: heightTex.h }, rT: { value: rockTex() }, sT: { value: soilTex() }, nT: { value: noiseTex() }, aoT, night: U.night, ovT: U.ovT, ovK: U.ovK },
    s => s.replace('#include <common>', '#include <common>\nvarying vec3 vW,vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vG=normal;'),
    s => s.replace('#include <common>', `#include <common>\nvarying vec3 vW,vG;uniform sampler2D cT,hT,rT,sT,aoT;uniform float night;${OV}uniform sampler2D nT;float n2(vec2 p){vec2 i=floor(p),f=fract(p);return textureLod(nT,(i+f*f*(3.-2.*f)+.5)/256.,0.).r;}`)
      .replace('#include <map_fragment>', `vec2 q=(vW.xz/${WORLD}.*${N - 1}.+${N / 2}.)/${N}.;vec4 c4=texture2D(cT,vW.xz/${WORLD}.+.5);vec3 lc=c4.rgb;float pth=texture2D(hT,q).a;float dn=n2(vW.xz*3.1)*.5+n2(vW.xz*9.)*.3+n2(vW.xz*.7)*.35;lc*=.94+.20*smoothstep(.42,.62,n2(vW.xz*.55)*.7+n2(vW.xz*2.3)*.3)+.10*dn;
        float wet=${id === 'coast' ? '1.-smoothstep(.15,1.1,vW.y)' : '0.'};lc*=1.-.42*wet;
        // 바위: 옆에서 본 두 방향으로 무늬를 입히고, 크기가 다른 무늬를 겹쳐 되풀이가 눈에 띄지 않게 한다
        vec3 gN=normalize(vG);vec2 bw=abs(gN.xz)+.001;bw/=bw.x+bw.y;vec3 rp=vW*.115;vec4 rA=texture2D(rT,rp.zy),rB=texture2D(rT,rp.xy);vec4 rk=rA*bw.x+rB*bw.y;${Q.leaf < 40 ? '' : 'vec4 rD=texture2D(rT,(bw.x>.5?vW.zy:vW.xy)*vec2(.43,.51)+.3);float nr=exp(-length(vViewPosition)*.022);rk.r+=(rD.r-.5)*.75*nr;rk.gb+=(rD.gb-.5)*.6*nr;'}vec4 rL=texture2D(rT,vec2(vW.x+vW.z,vW.y*1.3)*.031);
        float rm=smoothstep(.34,.60,c4.a+(rk.a-.4)*.55+(dn-.5)*.1);vec2 sg=(rk.gb-.5)*2.;vec2 lg=(rL.gb-.5)*1.4;float lum=clamp(rk.r*.62+rL.r*.55-.12,0.,1.);
        vec3 rc=mix(vec3(${RC[0]}),vec3(${RC[1]}),smoothstep(.22,.74,lum));float strata=n2(vec2(vW.y*.42+(rL.r-.4)*2.4,7.));rc*=.80+.36*strata;
        // 바위 턱: 위를 보는 작은 면에 이끼나 눈이 앉는다
        float ledge=${snow ? 'smoothstep(.46,.58,gN.y*.72+(n2(vec2((vW.x+vW.z)*.22,vW.y*.9))-.5)*.62+(n2(vec2((vW.x-vW.z)*.9,vW.y*2.4))-.5)*.2+sg.y*.10)' : 'smoothstep(.10,.34,sg.y*.38+lg.y*.95+gN.y*.46-.18)'};rc=mix(rc,${snow ? 'vec3(.70,.79,.87)' : 'lc*.82'},ledge*${snow ? '.92' : id === 'coast' || id === 'plain' ? '.55' : '.72'});
        // 길: 잔자갈이 박힌 흙
        vec4 so=texture2D(sT,vW.xz*.19);float pm=smoothstep(.12,.55,pth+(so.a-.35)*.5)*(1.-rm);lc=mix(lc,lc*(.52+so.r*.92),pm);
        lc=mix(lc,rc,rm);${id === 'volcano' ? 'float hot=max(exp(-dot(vW.xz-vec2(40.,-36.),vW.xz-vec2(40.,-36.))/75.),max(exp(-dot(vW.xz-vec2(-50.,-30.),vW.xz-vec2(-50.,-30.))/75.),exp(-dot(vW.xz-vec2(66.,26.),vW.xz-vec2(66.,26.))/65.)));float cn=n2(vW.xz*.75)*.65+n2(vW.xz*2.1)*.35;float crk=smoothstep(.055,.012,abs(cn-.5));float hk=smoothstep(.12,.6,hot+(dn-.5)*.2);lc=mix(lc,mix(vec3(.16,.13,.105)*(.55+so.r),vec3(.50,.44,.24)*(.7+.5*so.r),crk*.26),hk*.9); /* 뜨거운 땅: 재 빛 흙과 금마다 엉긴 누런 광물 */ ' : ''}float ao=texture2D(aoT,vW.xz/${WORLD}.+.5).r;lc*=mix(1.,ao,.62)*mix(vec3(.82,.88,1.),vec3(1.),smoothstep(.45,1.,ao));diffuseColor.rgb=lc;`)
      .replace('#include <opaque_fragment>', 'outgoingLight=overlay(outgoingLight,vW);\n#include <opaque_fragment>').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.35,wet*.8);')
      .replace('#include <emissivemap_fragment>', `${id === 'volcano' ? 'float lava=smoothstep(15.,3.,distance(vW.xz,vec2(58.,-112.)));totalEmissiveRadiance+=vec3(2.2,.44,.06)*(lava*(.10+.5*crk)*(.25+.75*night));' : ''}`).replace('#include <normal_fragment_maps>', `{${Q.leaf < 40 ? 'vec3 nb=vec3(texture2D(sT,vW.xz*.37).gb-.5,0.).xzy*2.2;' : 'float e=.12;vec2 w2=vW.xz*3.4;float b=n2(w2)+.5*n2(w2*2.7);vec3 nb=normalize(vec3(b-n2(w2+vec2(e,0.))-.5*n2((w2+vec2(e,0.))*2.7),.55,b-n2(w2+vec2(0.,e))-.5*n2((w2+vec2(0.,e))*2.7)));'}float dst=length(vViewPosition);normal=normalize(normal+(viewMatrix*vec4(nb.x,0.,nb.z,0.)).xyz*.38*exp(-dst*.03)*(1.-rm));vec3 bn=vec3(bw.y*sg.x+lg.x*gN.z*.6,sg.y*.9+lg.y*.6,bw.x*sg.x-lg.x*gN.x*.6)*rm*1.15*(1./(1.+dst*.006))+vec3(so.g-.5,0.,so.b-.5)*pm*1.3*exp(-dst*.05);normal=normalize(normal+(viewMatrix*vec4(bn,0.)).xyz);}`));
  m.customProgramCacheKey = () => 'land-' + id; // 마을마다 셰이더가 다르므로 따로 만들게 한다
  // 땅도 여섯 줄 여섯 칸으로 나누어 보이는 칸만 그린다. 풀과 집에 가려지는 땅은 칠하지 않도록 나중에 그린다
  { const ix = g.index.array, T = 6, L = Array.from({ length: T * T }, () => []), w = N - 1; for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const q = L[Math.floor(x * T / w) + T * Math.floor(y * T / w)], a = (y * w + x) * 6; for (let k = 0; k < 6; k++) q.push(ix[a + k]); }
    for (const q of L) { const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(q); const b = new THREE.Box3(), v = new THREE.Vector3(); for (let i = 0; i < q.length; i += 3) b.expandByPoint(v.fromBufferAttribute(p, q[i])); b.expandByScalar(1.2); h.boundingBox = b; h.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); const land = new THREE.Mesh(h, m); land.receiveShadow = true; land.castShadow = Q.shadow; land.renderOrder = .5; scene.add(land); } }

  // ── 풀: 카메라 주변을 따라다니는 한 덩어리 ──
  // 네모난 칸으로 나누어 화면에 들어오는 칸만 그린다. 먼 칸의 풀잎은 마디를 줄인다
  const n = Q.grass, S = Q.grassR, CN = Math.round(S / 7), CW = S / CN, cells = Array.from({ length: CN * CN }, () => []);
  for (let i = 0; i < n; i++) { const a = R() * S, b = R() * S, c = R(), d = R(); cells[Math.min(CN - 1, a / CW | 0) + CN * Math.min(CN - 1, b / CW | 0)].push(a, b, c, d); }
  const blade = seg => { const V = [], I = []; for (let i = 0; i <= seg; i++) { const y = i / seg, w = .5 * (1 - y * y * .92); V.push(-w, y, 0, w, y, 0); if (i < seg) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } return [new THREE.Float32BufferAttribute(V, 3), new THREE.Float32BufferAttribute(V.map((_, i) => i % 3 === 1 ? 1 : 0), 3), new THREE.BufferAttribute(new Uint16Array(I), 1)]; }, LOD = [blade(3), blade(2), blade(1)];
  const gm = bind(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .75, envMapIntensity: .6 }), { hT: { value: heightTex.h }, cT: { value: heightTex.c }, aoT, focus: U.focus },
    s => s.replace('#include <common>', `#include <common>\nattribute vec4 o;${WINDGL}uniform vec3 focus;uniform sampler2D hT,cT,aoT;varying vec3 gc;varying float gy;`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);')
      .replace('#include <begin_vertex>', `vec2 c=focus.xz+mod(o.xy-focus.xz,${S}.)-${S / 2}.;vec2 uv2=(c/${WORLD}.*${N - 1}.+${N / 2}.)/${N}.;vec4 hd=texture2D(hT,uv2);float ed=1.-smoothstep(.36,.5,length(c-focus.xz)/${S}.);
        ed*=smoothstep(1.4,3.6,distance(cameraPosition,vec3(c.x,hd.r+.4,c.y)));float patchy=.55+.45*sin(c.x*.31+sin(c.y*.23)*2.)*cos(c.y*.27);float ht=(.24+.30*o.w*o.w+.22*patchy)*step(o.z*.95,hd.g)*ed;float an=o.z*6.283;vec2 dr=vec2(cos(an),sin(an));
        float ws=hd.b*gust;float wv=sin(c.x*.33-t*(1.6+ws*.12)+sin(c.y*.19)*1.6)*.5+.5;float bend=clamp(ws*.045,0.,1.1)*(.45+.75*wv)+.12*sin(t*5.+o.z*40.)*min(ws*.09,1.);
        float y=position.y;vec3 transformed=vec3(c.x,hd.r-.04,c.y);transformed.xz+=dr*position.x*(.062+.035*o.w);transformed.y+=y*ht*(1.-.32*bend*y);transformed.x+=bend*ht*y*y*.95;transformed.xz+=dr.yx*y*y*ht*.22*(o.w-.5);
        gc=texture2D(cT,c/${WORLD}.+.5).rgb*(.45+.55*texture2D(aoT,c/${WORLD}.+.5).r)*(.82+.45*o.w)+vec3(.05,.045,.0)*o.w*wv*smoothstep(4.,11.,ws);gc=mix(gc,mix(vec3(.52,.60,.26),vec3(.75,.42,.12),step(.5,fract(o.z*37.))),step(.984,o.w)*smoothstep(.55,.8,y));gy=y;`),
    s => s.replace('#include <common>', '#include <common>\nvarying vec3 gc;varying float gy;').replace('#include <map_fragment>', 'diffuseColor.rgb=gc*mix(vec3(.86,.92,.84),vec3(1.36,1.40,1.04),gy*gy);')
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'));
  const grass = new THREE.Group(), fru = new THREE.Frustum(), fm = new THREE.Matrix4(), ball = new THREE.Sphere(); scene.add(grass);
  cells.forEach(c => { const at = new THREE.InstancedBufferAttribute(new Float32Array(c), 4), G = LOD.map(([p, nn, ix]) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', p); g.setAttribute('normal', nn); g.setIndex(ix); g.setAttribute('o', at); return g; }), m = new THREE.Mesh(G[0], gm); m.userData = { G, n: c.length / 4 }; m.frustumCulled = false; m.receiveShadow = true; grass.add(m); });
  // 보이는 칸만 켠다. k는 화질 단계에 따른 풀의 양
  const cull = (cam, k = 1) => { decor?.(cam.position); fru.setFromProjectionMatrix(fm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const F = U.focus.value, wrap = v => ((v % S) + S) % S, near = v => Math.max(0, Math.abs(v) - CW / 2);
    grass.children.forEach((m, i) => { const a = wrap((i % CN) * CW - F.x), b = wrap((i / CN | 0) * CW - F.z), xs = a + CW > S ? [a, a - S] : [a], zs = b + CW > S ? [b, b - S] : [b]; let on = false, dm = 1e9; for (const u of xs) for (const v of zs) { const x = u - S / 2 + CW / 2, z = v - S / 2 + CW / 2; if (Math.hypot(near(x), near(z)) > S / 2) continue; const X = F.x + x, Z = F.z + z; ball.center.set(X, Math.max(0, hAt(X, Z)) + .4, Z); ball.radius = CW * .71 + 1.6; if (!fru.intersectsSphere(ball)) continue; on = true; dm = Math.min(dm, cam.position.distanceTo(ball.center) - CW * .7); }
      m.visible = on; if (on) { const g = m.userData.G[dm < 7 ? 0 : dm < 17 ? 1 : 2]; g.instanceCount = Math.round(m.userData.n * k); m.geometry = g; } }); };

  // ── 나무: 잎 뭉치를 겹친 풍성한 수관 ──
  const leafT = cv(256, 256, (c, w) => { for (let i = 0; i < 150; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * 96, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, l = 150 + R() * 105; c.fillStyle = `rgb(${l},${l},${l})`; c.save(); c.translate(x, y); c.rotate(R() * 6.28); c.beginPath(); c.ellipse(0, 0, 15, 6.5, 0, 0, 6.28); c.fill(); c.restore(); } });
  // 자작나무 껍질: 흰 바탕에 가로로 갈라진 검은 무늬
  const barkT = cv(128, 256, (c, w, h) => { c.fillStyle = '#e6e1d3'; c.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { c.fillStyle = Math.random() < .3 ? '#3f3a35' : '#8d867a'; const l = 6 + Math.random() * 30; c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, l / 2, 1 + Math.random() * 2.4, 0, 0, 7); c.fill(); } c.fillStyle = '#5b5148'; c.fillRect(0, h - 14, w, 14); }); barkT.colorSpace = THREE.SRGBColorSpace;
  // 나무를 심는 차례가 예전과 같도록, 예전 잎 뭉치가 쓰던 만큼 난수를 넘긴다
  for (let i = 0; i < 7 * (4 * Q.leaf + 8 * Math.round(Q.leaf * .42)); i++) R();
  const sprayT = cv(128, 256, (c, w, h) => { c.fillStyle = '#8c8c8c'; c.fillRect(w / 2 - 3, 0, 6, h); spray(c, w, h); }), small = Q.leaf < 40;
  const kinds = [
    { v: [11, 29, 47].map(e => broad(e, small ? 110 : 200, small ? 1.1 : .92, small ? .06 : .03)), map: leafT, cols: id === 'valley' ? ['#86a83c', '#a3ab42', '#cda445', '#6d9a40'] : ['#7fa63a', '#94b444', '#68953a'] },
    { v: [5, 23].map(e => conifer(e, small ? 8 : 12)), map: sprayT, cols: snow ? ['#4f6f62', '#5d7c70', '#456258'] : ['#3f7048', '#4b7d4c'] }];
  const FIELD_ON = (x, z) => id === 'plain' && FIELD(x, z) > .3 || id === 'volcano' && heatAt(x, z) > 95 || id === 'valley' && Math.abs(x - riverX(z)) < 7; const spots = [[], []]; let guard = 0;
  while (spots[0].length + spots[1].length < Q.trees && guard++ < 9000) { const x = R() * 230 - (id === 'coast' ? 80 : 115), z = R() * 230 - (id === 'coast' ? 125 : 115); if (R() > forest(x, z) && !(R() < .02 && Math.hypot(x, z) > 24 && pathDist(x, z) > 5)) continue; const y = hAt(x, z); if (y < 3 || slopeAt(x, z) > .7 || y > REG.wood[1] + 7 || FIELD_ON(x, z)) continue; spots[!snow && noise(x * .07, z * .07 + 9) > (id === 'valley' ? .46 : .52) ? 0 : 1].push([x, y, z, .8 + R() * .65]); }
  [[-17, 13], [16, 17], [-19, -9], [19, -5]].forEach(([x, z], i) => spots[i < 2 && !snow ? 0 : 1].push([x, hAt(x, z), z, 1.1]));
  const trunks = [], M = new THREE.Matrix4(), q = new THREE.Quaternion(), D = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  kinds.forEach((k, ki) => {
    const lm = bind(new THREE.MeshStandardMaterial({ map: k.map, alphaTest: .45, side: THREE.DoubleSide, roughness: .85, vertexColors: true, envMapIntensity: .55 }), null,
      s => s.replace('#include <common>', '#include <common>\n' + WINDGL).replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec3 ip=vec3(instanceMatrix[3]);float sw=(sin(t*1.7+ip.x*.4+position.y)*.5+.5)*gust*.055*position.y*.5;transformed.x+=sw;transformed+=normal*sin(t*6.+position.x*5.+position.z*7.+ip.z)*.022*min(gust,2.5);\n#endif`),
      s => s.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'));
    const tm = new THREE.MeshStandardMaterial({ ...(ki || snow ? { color: '#6b5442' } : { map: barkT }), roughness: 1 }); if (snow) { snowOn(lm); snowOn(tm); }
    // 자리마다 생김새가 다른 나무 가운데 하나를 고른다
    const pick = spots[ki].map(([x, , z]) => Math.floor(noise(x * 3.7, z * 5.3) * 997) % k.v.length), ims = k.v.map((g, j) => { const n = pick.filter(p => p === j).length, im = new THREE.InstancedMesh(g.leaf, lm, n), tk = new THREE.InstancedMesh(g.wood, tm, n); im.castShadow = tk.castShadow = Q.shadow; im.receiveShadow = tk.receiveShadow = true; im.frustumCulled = tk.frustumCulled = false; if (n) scene.add(im, tk); return [im, tk, 0]; });
    spots[ki].forEach(([x, y, z, s], i) => { const T = ims[pick[i]], n = T[2]++; q.setFromAxisAngle(up, R() * 6.28); M.compose(D.set(x, y, z), q, new THREE.Vector3(s, s * (.9 + R() * .3), s)); T[0].setMatrixAt(n, M); T[1].setMatrixAt(n, M); T[0].setColorAt(n, col.set(k.cols[i % k.cols.length]).offsetHSL((R() - .5) * .03, 0, (R() - .5) * .05)); trunks.push([x, z, .5 * s]); });
  });

  // ── 바위 ──
  const rg = new THREE.IcosahedronGeometry(1, 3), rp = rg.attributes.position, tv = new THREE.Vector3(); for (let i = 0; i < rp.count; i++) { tv.fromBufferAttribute(rp, i); const f = .72 + fbm(tv.x * 1.6 + 5, tv.y * 1.6 + tv.z * 1.3) * .62; rp.setXYZ(i, tv.x * f * 1.15, tv.y * f * .8, tv.z * f); } rg.computeVertexNormals();
  const rk = [], rocks = []; guard = 0; while (rk.length < 95 && guard++ < 6000) { const x = R() * 210 - (id === 'coast' ? 85 : 105), z = R() * 210 - 110, y = hAt(x, z), sl = slopeAt(x, z); if (Math.hypot(x, z) < 20 || pathDist(x, z) < 3 || y < -.6) continue; if (id === 'plain' && FIELD(x, z) > .1) continue; const w = (y < 2 ? .5 : 0) + (id === 'valley' && Math.abs(x - riverX(z)) < 6 ? .6 : 0) + (id === 'plain' && z < -45 ? .14 : 0) + (id === 'volcano' ? .05 : 0) + ss(.7, 1.1, sl) * .22 + .02; if (R() < w) rk.push([x, y, z, .3 + R() * R() * 1.3]); }
  const ri = new THREE.InstancedMesh(rg, new THREE.MeshStandardMaterial({ color: '#d6d4c8', roughness: .95 }), rk.length); snow && snowOn(ri.material); rocky(ri.material, .34); rk.forEach(([x, y, z, s], i) => { q.setFromEuler(new THREE.Euler(R() * .6, R() * 6.28, R() * .6)); ri.setMatrixAt(i, M.compose(D.set(x, y - s * .25, z), q, new THREE.Vector3(s, s, s))); ri.setColorAt(i, col.setHSL(.11, .03, (snow ? .16 : .4) + R() * .16)); if (s > .9) trunks.push([x, z, s]); if (s > .42) { const k = { x, z, r: s * .98, R: s, top: y + s * .55 }; k.r0 = k.r; rocks.push(k); } }); ri.castShadow = Q.shadow; ri.receiveShadow = true; scene.add(ri);
  touchAO(trunks.map(t => [t[0], t[1], .2]), .42, 1.9); touchAO(rk.filter(k => k[3] > .4).map(k => [k[0], k[2], k[3] * .8]), .45, .8); const decor = makeDecor(scene, Q, small);
  // 시설을 세운 자리의 나무를 치운다
  const all = []; scene.traverse(o => { if (o.isInstancedMesh && !o.userData.M) all.push(o); }); const Z = new THREE.Matrix4().makeScale(0, 0, 0), keep = new Map();
  return { trunks, rocks, grass, cull, clear(list) { decor?.clear(list); all.forEach(im => { if (!keep.has(im)) keep.set(im, im.instanceMatrix.array.slice()); const o = keep.get(im), a = im.instanceMatrix.array; for (let i = 0; i < im.count; i++) { const x = o[i * 16 + 12], z = o[i * 16 + 14], hit = list.some(b => Math.hypot(b.x - x, b.z - z) < b.r); for (let k = 0; k < 16; k++) a[i * 16 + k] = hit && k < 12 ? 0 : o[i * 16 + k]; } im.instanceMatrix.needsUpdate = true; }); trunks.forEach(t => { t[3] ??= t[2]; t[2] = list.some(b => Math.hypot(b.x - t[0], b.z - t[1]) < b.r) ? -9 : t[3]; }); rocks.forEach(t => { t.r = list.some(b => Math.hypot(b.x - t.x, b.z - t.z) < b.r) ? -9 : t.r0; }); } };
}
