// 하늘·빛·안개·바다. 시간대(노을 → 밤 → 폭풍 → 새벽)를 부드럽게 섞는다.
import * as THREE from 'three';
import { WORLD, N, REG } from './land.js'; import { AIR, AIR_GL, airU } from './air.js';
export const U = { ovT: { value: null }, ovK: { value: 0 }, night: { value: 0 }, t: { value: 0 }, gust: { value: 1 }, sunDir: { value: new THREE.Vector3(-1, .2, .2).normalize() }, sunCol: { value: new THREE.Color() }, top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, warm: { value: new THREE.Color() }, star: { value: 0 }, cloud: { value: 0 }, fogD: { value: .004 }, focus: { value: new THREE.Vector3() } };
const K = {
  dusk:  { top: '#3b5f9c', mid: '#9a93b4', hor: '#f2b48c', warm: '#ff9a4d', sun: '#ffb27a', sunI: 3.3, dir: [-.90, .20, .26], hs: '#a5b2dc', hg: '#8a7358', hi: 1.75, fog: .0030, exp: 1.2, star: .15, cloud: .5 },
  night: { top: '#060c1e', mid: '#14243f', hor: '#33506b', warm: '#3f5c78', sun: '#9db8e8', sunI: .95, dir: [-.55, .62, .42], hs: '#4a6492', hg: '#2a3a44', hi: 1.3, fog: .0050, exp: 1.12, star: 1, cloud: .35 },
  storm: { top: '#070a12', mid: '#161f2b', hor: '#2f3c47', warm: '#35434e', sun: '#8fa3bd', sunI: .5, dir: [-.55, .62, .42], hs: '#5a6f8c', hg: '#2f3c46', hi: 1.8, fog: .0085, exp: 1.12, star: 0, cloud: 1 },
  day:   { top: '#2f86c9', mid: '#7fc4e6', hor: '#dff0e4', warm: '#fff6cf', sun: '#fff3cf', sunI: 2.6, dir: [-.4, .8, .4], hs: '#a6d3e6', hg: '#9fae74', hi: 1.7, fog: .0042, exp: 1.06, star: 0, cloud: .3 },
  rain:  { top: '#4a5764', mid: '#6d7a85', hor: '#8f9a9f', warm: '#99a3a6', sun: '#cfd8e0', sunI: .9, dir: [-.4, .8, .4], hs: '#93a3b3', hg: '#4a4a44', hi: 1.45, fog: .0062, exp: .95, star: 0, cloud: 1 },
  dawn:  { top: '#3f6ea8', mid: '#a9bfd4', hor: '#ffd9ad', warm: '#ffc27a', sun: '#ffd9a6', sunI: 2.5, dir: [-.62, .40, -.62], hs: '#a9c2e6', hg: '#5b5140', hi: 1.25, fog: .0034, exp: 1.0, star: 0, cloud: .45 },
};
for (const k in K) for (const p of ['top', 'mid', 'hor', 'warm', 'sun', 'hs', 'hg']) K[k][p] = new THREE.Color(K[k][p]);
export const SKY_FN = /* glsl */`
uniform vec3 top,mid,hor,warm,sunDir,sunCol; uniform float star,cloud,t;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}
vec3 skyBase(vec3 d){float y=max(d.y,0.);vec3 c=mix(hor,mid,smoothstep(0.,.22,y));c=mix(c,top,smoothstep(.12,.75,y));
 float s=max(dot(normalize(d*vec3(1.,.55,1.)),normalize(sunDir*vec3(1.,.55,1.))),0.);c=mix(c,warm,pow(s,5.)*.62*(1.-smoothstep(0.,.5,y)));return c;}
vec3 skyFull(vec3 d){vec3 c=skyBase(d);float s=max(dot(d,sunDir),0.);
 c+=sunCol*(pow(s,1400.)*7.+pow(s,60.)*.10);
 if(d.y>.0){vec2 q=d.xz/(d.y+.16);vec2 g=floor(d.xz/(d.y+.35)*70.);float r=h21(g);vec2 f=fract(d.xz/(d.y+.35)*70.)-.5;c+=star*step(.965,r)*smoothstep(.22,.0,length(f))*(.4+.9*h21(g+3.))*smoothstep(.05,.3,d.y);
  float n=fb(q*vec2(.55,1.25)+vec2(t*.006,0.));float m=smoothstep(.62-cloud*.34,.86-cloud*.2,n)*smoothstep(.0,.16,d.y);
  vec3 cc=mix(mix(mid,top,.35)*.8,mix(hor,warm,.5),smoothstep(.75,.4,n)*(.25+.75*pow(s,2.)));c=mix(c,cc,m*.8);}
 return c;}`;
// 조사 지도: 값이 클수록 밝은 색, 아직 걸어가 보지 않은 곳은 어둡게
export const OV = `uniform sampler2D ovT;uniform float ovK;vec3 overlay(vec3 c,vec3 w){if(ovK<.01)return c;vec4 o=texture2D(ovT,w.xz/${WORLD}.+.5);float v=o.r;vec3 k=mix(vec3(.05,.10,.24),vec3(.10,.42,.55),smoothstep(0.,.4,v));k=mix(k,vec3(1.,.72,.22),smoothstep(.38,.75,v));k=mix(k,vec3(1.,.95,.72),smoothstep(.78,1.,v));float l=dot(c,vec3(.3,.59,.11));float e=smoothstep(.35,.65,o.g);float ln=v*8.;float cl=1.-smoothstep(0.,.09,abs(fract(ln+.5)-.5)/max(1.,fwidth(ln)*9.));vec3 m=mix(vec3(l)*.22+vec3(.01,.02,.04),mix(c*.45,k*(.38+l*.85),.72*o.b)+cl*o.b*.05,e);m+=vec3(1.,.8,.4)*.5*(1.-smoothstep(0.,.06,abs(o.g-.5)))*step(.02,o.g)*step(o.g,.98);return mix(c,m,ovK);}`;
export function makeEnv(scene, renderer) {
  const uni = { top: U.top, mid: U.mid, hor: U.hor, warm: U.warm, sunDir: U.sunDir, sunCol: U.sunCol, star: U.star, cloud: U.cloud, t: U.t };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: uni, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}', fragmentShader: SKY_FN + 'varying vec3 d;void main(){gl_FragColor=vec4(skyFull(normalize(d)),1.);}' }));
  sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
  const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#fff', '#444', 1); scene.add(sun, sun.target, hemi);
  sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 260 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .10; sun.shadow.radius = 3.6;
  scene.fog = new THREE.FogExp2('#fff', .004);

  // 바다
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, uniforms: { ...uni, ...airU(), ovT: U.ovT, ovK: U.ovK, hT: { value: null }, fogD: U.fogD, gust: U.gust },
    vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: SKY_FN + `varying vec3 w;uniform sampler2D hT;uniform float fogD,gust;${OV}${AIR_GL}
    float wv(vec2 p){return fb(p*.11+vec2(-t*.16*gust,t*.05))*.9+fb(p*.42+vec2(-t*.42*gust,-t*.11))*.38+vn(p*1.7+vec2(-t*1.3*gust,t*.4))*.09;}
    void main(){vec3 V=cameraPosition-w;float L=length(V);V/=L;float e=.35;vec2 p=w.xz;float a=wv(p);float fade=1./(1.+L*.012);
     vec3 n=normalize(vec3((a-wv(p+vec2(e,0.)))/e*fade*1.1,1.,(a-wv(p+vec2(0.,e)))/e*fade*1.1));
     float F=.03+.97*pow(1.-max(dot(n,V),0.),5.);vec3 R=reflect(-V,n);R.y=abs(R.y);
     vec2 uv=(w.xz/${WORLD}.*${N - 1}.+${N / 2}.)/${N}.;float inn=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);float bed=mix(-8.,texture2D(hT,uv).r,inn);float dep=max(0.,-bed);
     vec3 deep=mix(vec3(.012,.05,.075),top,.25)*(.35+.9*length(hor));vec3 shal=vec3(.10,.30,.30)*(.15+length(hor)*.75);
     vec3 c=mix(shal,deep,smoothstep(0.,3.6,dep));c=mix(c,skyBase(R),F);
     vec3 hv=normalize(V+sunDir);c+=sunCol*pow(max(dot(n,hv),0.),260.)*2.2*fade*2.;
     float band=sin(dep*5.2-t*1.1+a*7.);float foam=smoothstep(.55,1.,band)*smoothstep(1.5,.1,dep)*.75+smoothstep(.35,.02,dep)*.9;foam*=.45+.9*vn(p*2.6+t*.3);
     foam+=smoothstep(.80,.98,a*.78)*.35*gust*fade; c=mix(c,(hor*.6+mid*.6+sunCol*.10),clamp(foam,0.,1.)*.8);
     c=overlay(c,w);float f=1.-(1.-airH(w))*exp(-fogD*fogD*L*L);vec3 vd=-V;vd.y=max(vd.y,0.01);c=mix(c,skyBase(vd),f);
     gl_FragColor=vec4(c,mix(1.,smoothstep(0.,.5,dep)*.9+.1,inn));}` }));
  sea.position.y = .0; sea.renderOrder = 1; scene.add(sea);

  const cur = { w: { dusk: 1 }, dir: new THREE.Vector3(...K.dusk.dir), h: 18, st: 0 };
  const v = new THREE.Vector3(), w = new THREE.Vector3(); const keys = ['top', 'mid', 'hor', 'warm', 'sun', 'hs', 'hg'], nums = ['sunI', 'hi', 'fog', 'exp', 'star', 'cloud'], out = {}; for (const k of keys) out[k] = new THREE.Color();
  const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), sky.material)); let envT = null, lastEnv = -9;
  function apply() {
    for (const k of keys) out[k].setRGB(0, 0, 0); for (const k of nums) out[k] = 0; for (const p in cur.w) { const q = cur.w[p]; if (!q) continue; for (const k of keys) { out[k].r += K[p][k].r * q; out[k].g += K[p][k].g * q; out[k].b += K[p][k].b * q; } for (const k of nums) out[k] += K[p][k] * q; }
    U.top.value.copy(out.top); U.mid.value.copy(out.mid); U.hor.value.copy(out.hor); U.warm.value.copy(out.warm); U.sunDir.value.copy(cur.dir).normalize(); sun.color.copy(out.sun); sun.intensity = out.sunI * (cur.sunF ?? 1); U.sunCol.value.copy(sun.color).multiplyScalar(sun.intensity * .42); hemi.color.copy(out.hs); hemi.groundColor.copy(out.hg); hemi.intensity = out.hi * (cur.build ? 1.25 : 1);
    U.star.value = out.star; U.cloud.value = out.cloud; U.fogD.value = out.fog * (cur.build ? .35 : 1); renderer.toneMappingExposure = out.exp; scene.fog.density = U.fogD.value; scene.fog.color.copy(U.hor.value).lerp(U.mid.value, .55 + .35 * (cur.w.dawn || 0)); air();
  }
  // 낮은 곳에 고이는 안개: 새벽과 밤, 비 올 때 짙고 한낮에는 엷다. 지역마다 고이는 높이가 다르다
  const FOG = { coast: [1.5, .22, .7], valley: [4, .12, .8], plain: [4.4, .30, 1.2], volcano: [5, .15, .8] };
  function air() { const [y, k, m] = FOG[REG?.id] || FOG.coast, c = cur.w; AIR.h.x = y; AIR.h.y = k; AIR.h.z = m * (.0012 + .0105 * (c.dawn || 0) + .0045 * (c.dusk || 0) + .0062 * (c.night || 0) + .008 * (c.rain || 0) + .009 * (c.storm || 0)) * (cur.build ? .12 : 1); AIR.h.w = REG?.snow ? 1 : 0; const s = U.sunDir.value, w = U.warm.value, n = 1 - (c.night || 0) * .8; AIR.s.x = s.x; AIR.s.y = s.y; AIR.s.z = s.z; const q = U.hor.value; AIR.c.x = (w.r + q.r) * .5 * n; AIR.c.y = (w.g + q.g) * .5 * n; AIR.c.z = (w.b + q.b) * .5 * n; }
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // 시각(h)과 날씨(st: 비바람 0~1)로 하늘을 정한다. sunAt이 해의 방향을 알려 준다.
  function time(h, st, sunAt, build) {
    const K0 = sunAt(12)[1] < .5 ? [[0, 'night'], [7.2, 'night'], [8.9, 'dawn'], [10.6, 'day'], [13.8, 'day'], [15.7, 'dusk'], [17.4, 'night'], [24, 'night']] : [[0, 'night'], [4.7, 'night'], [6.4, 'dawn'], [8.4, 'day'], [16, 'day'], [18.1, 'dusk'], [20, 'night'], [24, 'night']];
    let i = 0; while (i < K0.length - 2 && h > K0[i + 1][0]) i++; const f = sm(K0[i][0], K0[i + 1][0], h), w = {}; w[K0[i][1]] = (1 - f); w[K0[i + 1][1]] = (w[K0[i + 1][1]] || 0) + f;
    const n = w.night || 0; for (const k in w) w[k] *= 1 - st; w.storm = st * n; w.rain = st * (1 - n); cur.w = w; U.night.value = n;
    const d = sunAt(h); if (d[1] > 0) { cur.dir.set(d[0], Math.max(.10, d[1]), d[2]); cur.sunF = sm(0, .12, d[1]); } else { cur.dir.set(-.45, .62, .5); cur.sunF = sm(0, .12, -d[1]); } cur.h = h; cur.st = st; cur.build = build;
  }
  return { sun, sea, time, sky, cur,
    update(dt, focus, span = 48) {
      apply(); sky.position.copy(U.camPos || focus); const sc = sun.shadow.camera; if (sc.right !== span) { sc.left = sc.bottom = -span; sc.right = sc.top = span; sc.updateProjectionMatrix(); }
      const st = span / 24; const fx = Math.round(focus.x / st) * st, fz = Math.round(focus.z / st) * st; sun.target.position.set(fx, focus.y, fz); sun.position.copy(sun.target.position).addScaledVector(U.sunDir.value, 130);
      const e = cur.h + cur.st * 6; if (!envT || Math.abs(e - lastEnv) > 1.1) { lastEnv = e; const n = pm.fromScene(es, .03, 1, 100); if (envT) envT.dispose(); envT = n; scene.environment = n.texture; scene.environmentIntensity = .45; }
    } };
}
