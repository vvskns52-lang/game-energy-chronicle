// 하늘·빛·안개·바다. 시간대(노을 → 밤 → 폭풍 → 새벽)를 부드럽게 섞는다.
import * as THREE from 'three';
import { heightTex, WORLD, N } from './land.js';
export const U = { t: { value: 0 }, gust: { value: 1 }, sunDir: { value: new THREE.Vector3(-1, .2, .2).normalize() }, sunCol: { value: new THREE.Color() }, top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, warm: { value: new THREE.Color() }, star: { value: 0 }, cloud: { value: 0 }, fogD: { value: .004 }, focus: { value: new THREE.Vector3() } };
const K = {
  dusk:  { top: '#1c3560', mid: '#5f6f98', hor: '#d08f7c', warm: '#ff9a4d', sun: '#ffb27a', sunI: 3.1, dir: [-.90, .20, .26], hs: '#7f97c9', hg: '#4d4336', hi: 1.15, fog: .0030, exp: 1.05, star: .15, cloud: .5 },
  night: { top: '#060c1e', mid: '#14243f', hor: '#33506b', warm: '#3f5c78', sun: '#9db8e8', sunI: .95, dir: [-.55, .62, .42], hs: '#4a6492', hg: '#1a2028', hi: .85, fog: .0050, exp: 1.12, star: 1, cloud: .35 },
  storm: { top: '#070a12', mid: '#161f2b', hor: '#2f3c47', warm: '#35434e', sun: '#8fa3bd', sunI: .5, dir: [-.55, .62, .42], hs: '#475870', hg: '#171b20', hi: .85, fog: .0105, exp: 1.12, star: 0, cloud: 1 },
  dawn:  { top: '#3f6ea8', mid: '#a9bfd4', hor: '#ffd9ad', warm: '#ffc27a', sun: '#ffd9a6', sunI: 3.4, dir: [-.62, .40, -.62], hs: '#a9c2e6', hg: '#5b5140', hi: 1.25, fog: .0034, exp: 1.0, star: 0, cloud: .45 },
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
export function makeEnv(scene, renderer) {
  const uni = { top: U.top, mid: U.mid, hor: U.hor, warm: U.warm, sunDir: U.sunDir, sunCol: U.sunCol, star: U.star, cloud: U.cloud, t: U.t };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: uni, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}', fragmentShader: SKY_FN + 'varying vec3 d;void main(){gl_FragColor=vec4(skyFull(normalize(d)),1.);}' }));
  sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
  const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#fff', '#444', 1); scene.add(sun, sun.target, hemi);
  sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 260 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06; sun.shadow.radius = 3;
  scene.fog = new THREE.FogExp2('#fff', .004);

  // 바다
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, uniforms: { ...uni, hT: { value: heightTex.h }, fogD: U.fogD, gust: U.gust },
    vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: SKY_FN + `varying vec3 w;uniform sampler2D hT;uniform float fogD,gust;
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
     float f=1.-exp(-fogD*fogD*L*L);vec3 vd=-V;vd.y=max(vd.y,0.01);c=mix(c,skyBase(vd),f);
     gl_FragColor=vec4(c,mix(1.,smoothstep(0.,.5,dep)*.9+.1,inn));}` }));
  sea.position.y = .0; sea.renderOrder = 1; scene.add(sea);

  const cur = { a: 'dusk', b: 'dusk', k: 1 }, c3 = (o, p, A, B, k) => o.copy(A[p]).lerp(B[p], k);
  const v = new THREE.Vector3(), w = new THREE.Vector3(); let S = 1; const L = (p, A, B, k) => A[p] + (B[p] - A[p]) * k;
  const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), sky.material)); let envT = null, lastEnv = -9;
  function apply() {
    const A = K[cur.a], B = K[cur.b], k = cur.k * cur.k * (3 - 2 * cur.k);
    c3(U.top.value, 'top', A, B, k); c3(U.mid.value, 'mid', A, B, k); c3(U.hor.value, 'hor', A, B, k); c3(U.warm.value, 'warm', A, B, k);
    v.fromArray(A.dir).normalize(); w.fromArray(B.dir).normalize(); U.sunDir.value.copy(v.lerp(w, k)).normalize();
    c3(sun.color, 'sun', A, B, k); sun.intensity = L('sunI', A, B, k); U.sunCol.value.copy(sun.color).multiplyScalar(sun.intensity * .42);
    c3(hemi.color, 'hs', A, B, k); c3(hemi.groundColor, 'hg', A, B, k); hemi.intensity = L('hi', A, B, k);
    U.star.value = L('star', A, B, k); U.cloud.value = L('cloud', A, B, k); U.fogD.value = L('fog', A, B, k); renderer.toneMappingExposure = L('exp', A, B, k);
    scene.fog.density = U.fogD.value; scene.fog.color.copy(U.hor.value).lerp(U.mid.value, .45);
  }
  return { sun, go(name, dur) { cur.a = cur.k >= .999 ? cur.b : cur.a; cur.b = name; cur.k = dur ? 0 : 1; S = 1 / (dur || 1); }, name: () => cur.b,
    update(dt, focus) {
      if (cur.k < 1) cur.k = Math.min(1, cur.k + dt * S); apply(); sky.position.copy(U.camPos || focus);
      const st = 96 / 2048 * 4; const fx = Math.round(focus.x / st) * st, fz = Math.round(focus.z / st) * st; sun.target.position.set(fx, focus.y, fz); sun.position.copy(sun.target.position).addScaledVector(U.sunDir.value, 120);
      if (Math.abs(cur.k - lastEnv) > .24 || !envT || (cur.k === 1 && lastEnv !== 1)) { lastEnv = cur.k; const n = pm.fromScene(es, .03, 1, 100); if (envT) envT.dispose(); envT = n; scene.environment = n.texture; scene.environmentIntensity = .45; }
    } };
}
