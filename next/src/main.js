import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { hAt, slopeAt, windBase, powerKW, NEED, ss, mix } from './land.js';
import { makeEnv, U } from './env.js';
import { makeLand } from './flora.js';
import { makeVillage, makeTurbine, makeHero, makeLine, makeWindFx, makeRain } from './build3d.js';
const $ = s => document.querySelector(s), qs = new URLSearchParams(location.search), touch = matchMedia('(pointer:coarse)').matches, low = qs.get('q') === 'low';
const Q = low || touch ? { grass: 22000, grassR: 52, trees: 200, leaf: 34, lights: 2, shadow: true, sm: 1024, pr: 1.25 } : { grass: 95000, grassR: 64, trees: 330, leaf: 52, lights: 4, shadow: true, sm: 2048, pr: 1.75 };
let renderer; try { renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); } catch (e) { $('#fail').hidden = false; $('#load').hidden = true; throw e; }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; let PR = Math.min(devicePixelRatio, Q.pr); $('#gl').append(renderer.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(48, 1, .12, 1500), env = makeEnv(scene, renderer); env.sun.shadow.mapSize.set(Q.sm, Q.sm);
const { trunks } = makeLand(scene, Q), vil = makeVillage(scene, Q), hero = makeHero(), fx = makeWindFx(scene, touch ? 40 : 70), rain = makeRain(scene, touch ? 1200 : 3000); scene.add(hero.g, hero.scarf);
const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: low || touch ? 2 : 4 }), comp = new EffectComposer(renderer, rt), bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .42, .6, .92);
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, fl: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position,1.);}', fragmentShader: 'uniform sampler2D tDiffuse;uniform float fl;varying vec2 v;void main(){vec3 c=texture2D(tDiffuse,v).rgb;float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,1.08);c+=(vec3(.0,.012,.03)*(1.-smoothstep(0.,.4,l)));vec2 q=v-.5;c*=1.-dot(q,q)*.62;c+=fl;gl_FragColor=vec4(c,1.);}' });
comp.addPass(new RenderPass(scene, cam)); comp.addPass(bloom); comp.addPass(new OutputPass()); comp.addPass(grade);
function size() { const w = innerWidth, h = innerHeight; cam.aspect = w / h; cam.fov = w < h ? 62 : 48; cam.updateProjectionMatrix(); renderer.setPixelRatio(PR); renderer.setSize(w, h); comp.setPixelRatio(PR); comp.setSize(w, h); bloom.resolution.set(w / 2, h / 2); } addEventListener('resize', size); size();

// ── 상태 ──
const S = { mode: 'title', phase: 'find', gust: 1, t: 0, carry: false, placed: null, power: 0, log: [], brake: false, storm: 0, shot: null, peak: 1, over: 0, failed: 0 };
const P = { x: 12.5, z: 62, y: 0, a: Math.PI, v: 0 }, C = { yaw: .12, pitch: .17, d: 6.2, pos: new THREE.Vector3(), tgt: new THREE.Vector3() };
const T = makeTurbine(); scene.add(T.g); const CR = { x: 8.6, z: 47 }; let line = null, spin = 0, rise = 1, pitch = 0;
function crate() { T.g.position.set(CR.x, hAt(CR.x, CR.z), CR.z); T.g.scale.setScalar(.12); T.g.rotation.set(0, .5, 0); T.ghost(false); }
crate();
const flag = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.4, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffc36b', transparent: true, opacity: .9, fog: false, depthWrite: false })); scene.add(flag);

// ── 소리: 바람과 불 켜지는 소리 ──
let ac, wg, wf; function audio() { if (ac) return; try { ac = new AudioContext(); const n = ac.sampleRate * 4, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { l = l * .97 + (Math.random() * 2 - 1) * .03; d[i] = l * 5; } const s = ac.createBufferSource(); s.buffer = b; s.loop = true; wf = ac.createBiquadFilter(); wf.type = 'bandpass'; wf.Q.value = .7; wg = ac.createGain(); wg.gain.value = 0; s.connect(wf).connect(wg).connect(ac.destination); s.start(); } catch (e) { ac = null; } }
function chime(f, g = .06, d = 1.6, w = 0) { if (!ac) return; const o = ac.createOscillator(), a = ac.createGain(), t = ac.currentTime + w; o.frequency.value = f; o.type = 'triangle'; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .015); a.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(a).connect(ac.destination); o.start(t); o.stop(t + d); }

// ── 화면 글 ──
let sayT = 0; const say = (s, d = 6) => { $('#say').textContent = s; $('#say').classList.toggle('on', !!s); sayT = d; }, goal = s => { $('#goal').textContent = s; };
$('#wins').innerHTML = '<i></i>'.repeat(10);
function setPower(kw) { S.power = kw; const p = kw / NEED; vil.units.forEach((u, i) => { const k = p * 10 - i; const w = k >= 1 ? 1 : k > .25 ? .5 : 0; if (w === 1 && u.want < 1) chime([392, 440, 523, 587, 659, 784, 880, 1047, 1175, 1319][i], .05, 1.8, i * .09); u.want = w; }); $('#wins').querySelectorAll('i').forEach((e, i) => e.className = p * 10 - i >= 1 ? 'on' : p * 10 - i > .25 ? 'half' : ''); $('#pct').textContent = Math.min(100, Math.floor(p * 100)) + '%'; }
const near = (x, z, r) => Math.hypot(P.x - x, P.z - z) < r;
const front = () => { const x = P.x + Math.sin(P.a) * 8, z = P.z + Math.cos(P.a) * 8; return [x, z]; };
const okSpot = (x, z) => slopeAt(x, z) < .62 && hAt(x, z) > 2.2 && Math.hypot(x, z) > 23 && Math.hypot(x, z) < 112;
function act() {
  if (S.mode !== 'play' || S.shot) return;
  if (S.phase === 'storm') { if (S.broken) return; S.brake = !S.brake; chime(S.brake ? 196 : 294, .07, .7); return; }
  if (S.phase !== 'find') return;
  if (S.carry) { const [x, z] = front(); if (!okSpot(x, z)) { say(Math.hypot(x, z) <= 23 ? '집들 사이에는 세울 수 없다.' : '땅이 너무 가팔라서 서 있지 못한다.', 3); return; } place(x, z); }
  else if (S.placed ? near(S.placed.x, S.placed.z, 7) : near(CR.x, CR.z, 4)) { S.carry = true; if (S.placed) { S.placed = null; scene.remove(line.g); line = null; setPower(0); } T.g.scale.setScalar(1); T.g.rotation.y = 0; chime(330, .05, .5); goal('바람이 좋은 자리를 찾아 발전기를 세우자'); if (!S.log.length) say('목도리와 풀이 눕는 모양을 보면 바람을 읽을 수 있다.', 7); }
}
function place(x, z) {
  S.carry = false; const v = windBase(x, z); S.placed = { x, z, v }; S.log.push({ v, kw: powerKW(v), h: hAt(x, z) }); T.g.position.set(x, hAt(x, z), z); T.ghost(false); rise = 0; line = makeLine(scene, T.g.position); chime(147, .1, .9);
  S.shot = { t: 0, d: 8.2, k: 'light' };
}
const HINT = [[.10, '날개가 거의 돌지 않는다. 여기는 바람이 막혀 있다.'], [.45, '창문 몇 개가 켜졌다. 목도리가 더 세게 날리는 곳을 찾아보자.'], [1, '거의 다 왔다. 바람이 조금만 더 세면 된다.']];
function afterLight() {
  const p = powerKW(S.placed.v) / NEED;
  if (p >= 1) { say('마을 전체에 불이 들어왔다!', 5); goal('불빛을 지키자'); S.phase = 'wait'; S.wait = 5; env.go('night', 6); }
  else { const pv = S.log.at(-2); let m = HINT.find(h => p < h[0])[1]; if (pv && S.placed.v < pv.v - .3) m = '아까 그 자리보다 바람이 약하다. 불빛이 줄었다.'; say(m, 8); goal('발전기를 더 좋은 자리로 옮기자'); }
}
function startStorm() { S.phase = 'storm'; S.storm = 0; S.over = 0; S.brake = false; S.peak = 29 / S.placed.v; env.go('storm', 9); goal('폭풍이 온다'); say(S.failed ? '다시 폭풍이 온다. 이번에는 언제 멈춰야 할까?' : '바람이 점점 거세진다. 날개가 버틸 수 있을까?', 7); }
function finish() {
  S.phase = 'end'; S.mode = 'end'; S.shot = { t: 0, d: 1e9, k: 'end' }; const L = [...S.log].sort((a, b) => a.v - b.v), a = L[0], b = L.at(-1), row = (r, n) => `<div class="row"><span>${n}</span><b>${r.v.toFixed(1)}<small> m/s</small></b><div class="bar"><i style="width:${Math.max(1, Math.min(100, r.kw / 20))}%"></i></div><b>${Math.min(100, Math.floor(r.kw / NEED * 100))}<small>%</small></b></div>`;
  $('#rows').innerHTML = L.length > 1 && b.v - a.v > .6 ? row(a, '약한 자리') + row(b, '마지막 자리') : row(b, '고른 자리');
  $('#find').textContent = L.length > 1 && b.v - a.v > .6 && a.kw > 0 ? `바람은 ${(b.v / a.v).toFixed(1)}배 세졌는데, 전기는 ${(b.kw / a.kw).toFixed(1)}배가 되었다.` : a.kw === 0 && L.length > 1 ? '바람이 너무 약하면 날개는 돌지 않고 전기도 생기지 않는다.' : '첫 시도에 좋은 자리를 찾았다. 골짜기에 세웠다면 어땠을까?';
  $('#end').hidden = false; $('#hud').hidden = true;
}

// ── 입력 ──
const key = {}, J = { x: 0, y: 0 }; addEventListener('keydown', e => { const k = e.code; key[k] = 1; if (k === 'KeyE' || k === 'Space') { e.preventDefault(); if (!e.repeat) act(); } if (k.startsWith('Arrow')) e.preventDefault(); }); addEventListener('keyup', e => key[e.code] = 0); addEventListener('blur', () => { for (const k in key) key[k] = 0; });
const el = renderer.domElement; let dr = null; el.addEventListener('pointerdown', e => { dr = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { el.setPointerCapture(e.pointerId); } catch (_) { } }); el.addEventListener('pointermove', e => { if (!dr || dr.id !== e.pointerId) return; C.yaw -= (e.clientX - dr.x) * .0045; C.pitch = Math.max(-.12, Math.min(.95, C.pitch + (e.clientY - dr.y) * .0032)); dr.x = e.clientX; dr.y = e.clientY; }); for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => dr = null); el.addEventListener('wheel', e => { e.preventDefault(); C.d = Math.max(3.6, Math.min(13, C.d + e.deltaY * .006)); }, { passive: false });
const st = $('#stick'), kn = st.firstElementChild; let sid = null; const mv = e => { const r = st.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } J.x = x; J.y = y; kn.style.transform = `translate(${x * R * .6}px,${y * R * .6}px)`; }; st.addEventListener('pointerdown', e => { sid = e.pointerId; st.setPointerCapture(sid); mv(e); }); st.addEventListener('pointermove', e => e.pointerId === sid && mv(e)); for (const n of ['pointerup', 'pointercancel']) st.addEventListener(n, () => { sid = null; J.x = J.y = 0; kn.style.transform = ''; });
$('#act').addEventListener('click', act); if (touch) document.body.classList.add('touch');
$('#start').addEventListener('click', () => { audio(); S.mode = 'play'; $('#title').classList.add('off'); setTimeout(() => $('#title').hidden = true, 900); $('#hud').hidden = false; C.blend = 0; goal('길가에 놓인 풍력 발전기를 들어 올리자'); say(touch ? '왼쪽 원으로 걷고, 화면을 밀어 둘러본다.' : 'WASD로 걷고, 마우스를 끌어 둘러본다. Shift는 달리기.', 8); });
$('#again').addEventListener('click', () => { Object.assign(S, { mode: 'play', phase: 'find', carry: false, placed: null, log: [], brake: false, shot: null, failed: 0, told: 0 }); line && scene.remove(line.g); line = null; setPower(0); crate(); Object.assign(P, { x: 12.5, z: 62, a: Math.PI }); C.yaw = .12; env.go('dusk', 3); $('#end').hidden = true; $('#hud').hidden = false; goal('길가에 놓인 풍력 발전기를 들어 올리자'); });

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), camP = new THREE.Vector3(), camT = new THREE.Vector3(); let flash = 0;
function step(dt) {
  S.t += dt; U.t.value = S.t;
  // 폭풍
  let g = 1 + .10 * Math.sin(S.t * .7) + .06 * Math.sin(S.t * 1.9);
  if (S.phase === 'wait') { S.wait -= dt; if (S.wait <= 0 && !S.shot) startStorm(); }
  if (S.broken && (S.fix -= dt) <= 0) { S.broken = false; startStorm(); S.storm = 3; } if (S.phase === 'storm') { if (!S.broken) S.storm += dt; const e = ss(1, 13, S.storm) * (1 - ss(24, 32, S.storm)); g = mix(g, S.peak * (1 + .03 * Math.sin(S.t * 3)), e); rain.set(ss(2, 9, S.storm) * (1 - ss(25, 32, S.storm))); if (S.storm > 23 && env.name() === 'storm') env.go('dawn', 13); if (S.storm > 9 && S.storm < 24 && Math.random() < dt * .22) flash = .5; if (S.storm > 33 && !S.brake) { rain.set(0); finish(); } }
  S.gust += (g - S.gust) * Math.min(1, dt * 2); U.gust.value = S.gust; flash *= Math.exp(-dt * 7); grade.uniforms.fl.value = flash * .35;
  // 이동
  let mx = (key.KeyD || key.ArrowRight ? 1 : 0) - (key.KeyA || key.ArrowLeft ? 1 : 0) + J.x, mz = (key.KeyS || key.ArrowDown ? 1 : 0) - (key.KeyW || key.ArrowUp ? 1 : 0) + J.y, l = Math.hypot(mx, mz), sp = 0;
  if (S.mode === 'play' && !S.shot && l > .12) { l = Math.min(1, l); sp = (key.ShiftLeft || key.ShiftRight || (touch && l > .85) ? 8.2 : 4) * l; const a = Math.atan2(mx, mz) + C.yaw; let d = a - P.a; d = Math.atan2(Math.sin(d), Math.cos(d)); P.a += d * Math.min(1, dt * 9); const up = (hAt(P.x + Math.sin(P.a), P.z + Math.cos(P.a)) - P.y); sp *= 1 - Math.max(0, Math.min(.5, up * .4)); const nx = P.x + Math.sin(P.a) * sp * dt, nz = P.z + Math.cos(P.a) * sp * dt; const can = (x, z) => hAt(x, z) > .35 && slopeAt(x, z) < 1.55 && Math.hypot(x, z) < 116; if (can(nx, nz)) { P.x = nx; P.z = nz; } else if (can(nx, P.z)) P.x = nx; else if (can(P.x, nz)) P.z = nz;
    const push = (x, z, r) => { const dx = P.x - x, dz = P.z - z, q = Math.hypot(dx, dz); if (q < r && q > .001) { P.x = x + dx / q * r; P.z = z + dz / q * r; } }; for (const t of trunks) push(t[0], t[1], t[2] + .25); vil.units.forEach(u => push(u.x, u.z, u.r + .2)); push(0, 0, 1.7); if (S.placed) push(S.placed.x, S.placed.z, 1.8); }
  P.v += (sp - P.v) * Math.min(1, dt * 10); P.y = hAt(P.x, P.z); hero.g.position.set(P.x, P.y, P.z); hero.g.rotation.y = P.a; hero.g.updateMatrixWorld(); const wHere = windBase(P.x, P.z) * S.gust; hero.setCarry(S.carry ? 1 : 0); hero.update(dt, P.v, wHere, S.t); hero.lamp.intensity = env.name() === 'dusk' || env.name() === 'dawn' ? .25 : 1.6;
  // 발전기
  let wv = wHere; if (S.carry) { const [x, z] = front(), ok = okSpot(x, z); T.g.position.set(x, hAt(x, z), z); T.ghost(true, ok); wv = windBase(x, z) * S.gust; } else if (S.placed) wv = S.placed.v * S.gust;
  if (rise < 1) { rise = Math.min(1, rise + dt / 1.5); const k = 1 - (1 - rise) ** 3; T.g.scale.set(1, Math.max(.02, k), 1); } const run = (S.carry || S.placed) && rise >= 1 && !S.broken ? (wv < 3 ? .08 : Math.min(2.5, .35 + wv * .16)) : 0, tgt = S.brake ? 0 : run; spin += (tgt - spin) * Math.min(1, dt * (S.brake ? 1.6 : .9)); T.rot.rotation.x -= spin * dt; pitch += ((S.brake ? 1.45 : 0) - pitch) * Math.min(1, dt * 2.5); T.pit.forEach(p => p.rotation.y = pitch); T.beacon.material.emissiveIntensity = S.placed && Math.sin(S.t * 3) > .4 ? 7 : 0; T.top.rotation.z = S.phase === 'storm' && wv > 21 && !S.brake ? Math.sin(S.t * 31) * .012 * (wv - 20) / 5 : 0;
  if (line) { line.mat.uniforms.grow.value = Math.min(line.len + 1, line.mat.uniforms.grow.value + (rise >= 1 ? dt * 46 : 0)); if (!line.done && line.mat.uniforms.grow.value >= line.len) { line.done = true; } line.mat.uniforms.on.value = line.done && S.power > 0 ? 1 : 0; if (line.done && !S.shot) { } if (line.done && (S.phase === 'find' || S.phase === 'wait')) { const kw = powerKW(S.placed.v); if (Math.abs(kw - S.power) > 1 || !line.lit) { line.lit = 1; setPower(kw); } } }
  if (S.phase === 'storm') { const kw = S.brake || S.broken ? 0 : wv >= 25 ? 2000 : powerKW(wv); if (Math.abs(kw - S.power) > 40 || (kw === 0) !== (S.power === 0)) setPower(kw); if (wv >= 25 && !S.brake && !S.broken) { S.over += dt; if (S.over > 2.6) { S.broken = true; S.failed++; flash = .8; say('바람이 너무 세서 날개가 부러졌다.', 5); chime(82, .16, 1.6); S.fix = 5.2; } } if (S.brake && S.storm > 24 && wv < 22 && !S.told) { S.told = 1; say('바람이 잦아들었다. 이제 다시 돌려도 된다.', 6); } }
  vil.update(dt, S.t); fx.update(dt, P, S.gust, S.t, S.mode === 'title' ? .6 : S.carry ? 1 : .55);
  // 카메라
  const bl = 1 - Math.exp(-dt * (S.shot ? 2.2 : 9)); if (S.shot) { S.shot.t += dt; const k = S.shot.t; if (S.shot.k === 'light') { if (k < 1.7) { const a = P.a + 2.5; v1.set(T.g.position.x + Math.sin(a) * 17, T.g.position.y + 6, T.g.position.z + Math.cos(a) * 17); v2.copy(T.g.position).y += 9; } else { const f = T.g.position, dx = f.x, dz = f.z, q = Math.hypot(dx, dz) || 1; v1.set(-dx / q * 33 - dz / q * 9 + k * .5, 0, -dz / q * 33 + dx / q * 9); v1.y = Math.max(hAt(v1.x, v1.z), 4) + 13; v2.set(dx * .12, 5.5, dz * .12); if (Math.abs(k - dt - 1.7) < dt * 1.01 && k - dt <= 1.7) { camP.copy(v1); camT.copy(v2); } } if (k > S.shot.d) { S.shot = null; camP.set(P.x, P.y + 4, P.z); afterLight(); } } else { v1.set(46, 35, 6 + Math.sin(k * .06) * 3); v2.set(-22, 15, -16); } }
  else if (S.mode === 'title') { v1.set(44, 34, -34 + Math.sin(S.t * .06) * 3); v2.set(-22, 17, 4); }
  else { const cx = Math.cos(C.pitch), e = S.carry ? 11 : 0, d = C.d + e; v2.set(P.x + Math.cos(C.yaw) * .55, P.y + 1.55 + e * .5, P.z - Math.sin(C.yaw) * .55); v1.set(v2.x + Math.sin(C.yaw) * cx * d, v2.y + Math.sin(C.pitch) * d, v2.z + Math.cos(C.yaw) * cx * d); v1.y = Math.max(v1.y, hAt(v1.x, v1.z) + 1.3, 1); if (S.phase === 'storm') v1.add(new THREE.Vector3(Math.sin(S.t * 17), Math.sin(S.t * 21), 0).multiplyScalar(.012 * Math.max(0, wHere - 12) / 6)); }
  const fv = (cam.aspect < 1 ? 62 : 48) + (S.carry ? 12 : 0); if (Math.abs(cam.fov - fv) > .05) { cam.fov += (fv - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix(); }
  if (S.first === undefined) { S.first = 1; camP.copy(v1); camT.copy(v2); } camP.lerp(v1, bl); camT.lerp(v2, bl); cam.position.copy(camP); cam.lookAt(camT); U.camPos = cam.position;
  U.focus.value.set(P.x, P.y, P.z); if (S.mode === 'title' || S.shot) U.focus.value.set(cam.position.x * .45, 4, cam.position.z * .45); env.update(dt, U.focus.value);
  // HUD
  if (sayT > 0 && (sayT -= dt) <= 0) say(''); const mark = !S.carry && !S.placed && S.phase === 'find'; flag.visible = mark && S.mode === 'play'; flag.position.set(CR.x, hAt(CR.x, CR.z) + .5, CR.z); flag.scale.setScalar(1 + .06 * Math.sin(S.t * 3));
  const show = S.carry || S.placed ? wv : wHere; $('#ms').textContent = show.toFixed(1); $('#hand').style.transform = `rotate(${-100 + Math.min(30, show) * 6.6}deg)`; $('#lab').textContent = S.carry ? '세울 자리의 바람' : S.placed && S.phase === 'storm' ? '날개에 부는 바람' : '여기 부는 바람'; if (!S.carry && S.placed && S.phase !== 'storm') { $('#ms').textContent = wHere.toFixed(1); $('#hand').style.transform = `rotate(${-100 + Math.min(30, wHere) * 6.6}deg)`; } $('#dial').classList.toggle('hot', S.phase === 'storm' && wv >= 25); $('#red').style.opacity = S.failed ? 1 : 0;
  let pr = ''; if (S.mode === 'play' && !S.shot) { if (S.phase === 'storm') pr = S.broken ? '' : S.brake ? '날개 다시 돌리기' : '날개 멈추기'; else if (S.phase === 'find') pr = S.carry ? '여기에 세우기' : S.placed ? near(S.placed.x, S.placed.z, 7) ? '발전기 옮기기' : '' : near(CR.x, CR.z, 4) ? '발전기 들기' : ''; } $('#act').hidden = !pr; $('#actt').textContent = pr; $('#hud').classList.toggle('cine', !!S.shot);
  if (ac) { wg.gain.setTargetAtTime(Math.min(.32, .015 + wHere * .011), ac.currentTime, .3); wf.frequency.setTargetAtTime(180 + wHere * 34, ac.currentTime, .3); }
}
const render = () => comp.render();
let last = 0, acc = 0, fr = 0, lv = 0, paused = false; function loop(n) { requestAnimationFrame(loop); if (paused) return; const dt = Math.min(.05, (n - last) / 1000 || .016); last = n; step(dt); render(); acc += dt; if (++fr === 90) { const f = fr / acc; fr = acc = 0; if (S.t > 6 && f < 40 && lv < 4) { lv++; if (lv === 1) PR = Math.min(PR, 1.25); if (lv === 2) { PR = 1; bloom.enabled = true; } if (lv === 3) { env.sun.castShadow = false; } if (lv === 4) { PR = .75; } size(); } } }
window.__g = { S, P, C, step, render, act, env, setPower, key, pause: v => paused = v, windBase, hAt, okSpot, place, renderer };
document.fonts.ready.then(() => { step(.016); render(); $('#load').hidden = true; if (!qs.has('hold')) requestAnimationFrame(loop); window.__ready = 1; });
