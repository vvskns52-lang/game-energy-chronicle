// 공기와 눈. three.js의 안개 조각을 고쳐서 모든 물체에 똑같이 걸리게 한다.
//  · 높이 안개: 낮은 곳일수록 짙다. 골짜기 바닥이나 새벽 들판에 고인다.
//  · 해 쪽 안개는 햇빛 색으로 물든다.
//  · 눈: 재질에 SNOW 표시가 있으면 위를 보는 면에만 쌓인다(눈 마을에서만 fogH.w가 1).
// 재질을 만들기 전에 불러와야 한다.
import * as THREE from 'three';
const C = THREE.ShaderChunk;
// 벡터나 색으로 두면 재질마다 복사본이 생기므로, 하나를 함께 보도록 보통 객체로 둔다
export const AIR = { h: { x: 0, y: .12, z: 0, w: 0 }, s: { x: 0, y: 1, z: 0 }, c: { x: 1, y: 1, z: 1 } };
export const airU = () => ({ fogH: { value: AIR.h }, fogS: { value: AIR.s }, fogW: { value: AIR.c } });
export const AIR_GL = /* glsl */`uniform vec4 fogH;uniform vec3 fogS,fogW;
float airH(vec3 w){vec3 v=w-cameraPosition;float L=length(v),q=clamp(v.y*fogH.y,-18.,18.);float k=abs(q)>.002?(1.-exp(-q))/q:1.;return 1.-exp(-fogH.z*exp(-clamp((cameraPosition.y-fogH.x)*fogH.y,-1.5,18.))*k*max(0.,L-10.));}
vec3 airC(vec3 c,vec3 w){float s=max(dot(normalize(w-cameraPosition),fogS),0.);s*=s;return mix(c,fogW,s*s*.5);}`;
C.fog_pars_vertex = '#ifdef USE_FOG\nvarying float vFogDepth;varying vec3 vFogP;\n#endif';
C.fog_vertex = '#ifdef USE_FOG\nvFogDepth=-mvPosition.z;vFogP=(mvPosition.xyz-viewMatrix[3].xyz)*mat3(viewMatrix);\n#endif';
C.fog_pars_fragment = `#ifdef USE_FOG\nuniform vec3 fogColor;varying float vFogDepth;varying vec3 vFogP;uniform float fogDensity;${AIR_GL}\n#endif`;
C.fog_fragment = '#ifdef USE_FOG\nfloat fogFactor=1.-(1.-airH(vFogP))*exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);gl_FragColor.rgb=mix(gl_FragColor.rgb,airC(fogColor,vFogP),fogFactor);\n#endif';
C.lights_physical_fragment = `#if defined(SNOW) && defined(USE_FOG)
{float up=inverseTransformDirection(normal,viewMatrix).y;float r=sin(vFogP.x*2.3+sin(vFogP.z*1.7)*1.3)*sin(vFogP.z*2.9+vFogP.y*3.1)*.12+sin(vFogP.x*9.1+vFogP.y*7.)*sin(vFogP.z*8.3)*.05;float k=fogH.w*smoothstep(.40,.52,up+r);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.87,.93),k);}
#endif
` + C.lights_physical_fragment;
for (const k in THREE.ShaderLib) if (THREE.ShaderLib[k].uniforms?.fogColor) Object.assign(THREE.ShaderLib[k].uniforms, airU());
export const snowOn = m => { (m.defines ??= {}).SNOW = ''; return m; };
export const snowAll = g => g.traverse(o => { if (o.isMesh && o.material.isMeshStandardMaterial && !o.material.defines?.SNOW) { snowOn(o.material); o.material.needsUpdate = true; } });
