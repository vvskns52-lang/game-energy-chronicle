// 만화식 빛: 모든 물체의 밝은 면과 그늘을 부드러운 경사 대신 두 단계로 끊는다.
// three.js의 빛 계산 조각을 고쳐 쓰므로 재질을 만들기 전에 불러와야 한다.
import * as THREE from 'three'; import './air.js';
const C = THREE.ShaderChunk, must = (k, a, b) => { if (!C[k].includes(a)) throw new Error('toon: ' + k); C[k] = C[k].replace(a, b); };
must('lights_physical_pars_fragment', 'void RE_Direct_Physical', `vec3 toonEdge=vec3(0.);float toonSpec=.25;
float toonRamp(float x){x=clamp(x,-1.,1.);float w=clamp(fwidth(x)*1.2,.035,.3);return smoothstep(.02-w,.02+w,x)*.70+smoothstep(.45,.75,x)*.14;}
void RE_Direct_Physical`);
must('lights_physical_pars_fragment', 'vec3 irradiance = dotNL * directLight.color;', `float ndl=dot(geometryNormal,directLight.direction);float tr=toonRamp(ndl);vec3 irradiance=directLight.color*(vec3(tr)+toonEdge*smoothstep(-.10,.0,ndl)*smoothstep(.14,.03,ndl));`);
must('lights_physical_pars_fragment', 'reflectedLight.directSpecular += irradiance *', 'reflectedLight.directSpecular += toonSpec * saturate(ndl) * directLight.color *');
