// 얼굴과 옷 자수를 붓으로 그리듯 캔버스에 그린다. 모형에는 눈·눈썹·입을 빚지 않는다.
import * as THREE from 'three';
const F = { // 사람마다 얼굴: iris 눈동자 색, eye 눈 크기, brow [색, 굵기, 기울기], old 나이 듦, smile 감은 눈
  hero: { iris: ['#2c4a3c', '#7fb08a'], eye: 1, brow: ['#4a2a1f', 4.6, 0], lash: 1 }, child: { iris: ['#4a2a18', '#c08a4e'], eye: 1.16, brow: ['#3f271c', 4.4, 2], lash: .8, blush: 1.4, mouth: 'open' },
  scholar: { iris: ['#2b4660', '#7fb2cf'], eye: 1, brow: ['#7d3b26', 4, 1], lash: 1.25 }, engineer: { iris: ['#3b2618', '#94693c'], eye: .9, brow: ['#251a17', 6, -1], lash: .55 }, farmer: { iris: ['#33211a', '#8a5c34'], eye: .9, brow: ['#2a1b15', 6.2, 0], lash: .5, mouth: 'grin' },
  fisher: { iris: ['#33485a', '#8fb0c2'], eye: .8, brow: ['#c4bbae', 7.5, 1.5], lash: .4, old: 1, mouth: 'none' }, haenyeo: { smile: 1, brow: ['#b9b0a6', 3, 4], lash: .7, old: 1, blush: 1.3, mouth: 'grin' } };
const INK = '#3a211b';
const taper = (c, P, w, col) => { // 끝이 가늘어지는 붓 획. P: 곡선 위의 네 점, w: 굵기
  const L = [], R = [], b = t => { const u = 1 - t; return [0, 1].map(i => u * u * u * P[0][i] + 3 * u * u * t * P[1][i] + 3 * u * t * t * P[2][i] + t * t * t * P[3][i]); };
  for (let i = 0; i <= 20; i++) { const t = i / 20, a = b(Math.max(0, t - .01)), d = b(Math.min(1, t + .01)), p = b(t), l = Math.hypot(d[0] - a[0], d[1] - a[1]) || 1, q = w * (typeof w === 'number' ? Math.pow(Math.sin(Math.PI * (.08 + .84 * t)), .7) : 1) / 2; L.push([p[0] - (d[1] - a[1]) / l * q, p[1] + (d[0] - a[0]) / l * q]); R.unshift([p[0] + (d[1] - a[1]) / l * q, p[1] - (d[0] - a[0]) / l * q]); }
  c.fillStyle = col; c.beginPath(); [...L, ...R].forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); c.fill(); };
const glow = (c, x, y, r, col, a, sy = 1) => { c.save(); c.translate(x, y); c.scale(1, sy); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, col + Math.round(a * 255).toString(16).padStart(2, '0')); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore(); };
function eye(c, s, f) {
  c.save(); c.translate(s * 33, -12); c.scale(s * f.eye, f.eye);
  const lid = new Path2D(); lid.moveTo(-16, -3.5); lid.bezierCurveTo(-11, 7, -3, 11.5, 5, 11); lid.bezierCurveTo(13, 10.5, 18, 5, 19.5, .5); lid.bezierCurveTo(15, -7, 9, -9.6, 2, -9.8); lid.bezierCurveTo(-6, -10, -12, -8, -16, -3.5);
  c.save(); c.clip(lid); c.fillStyle = '#fbf6ef'; c.fillRect(-25, -20, 50, 40);
  let g = c.createLinearGradient(0, 13, 0, -12); g.addColorStop(0, f.iris[0]); g.addColorStop(.45, f.iris[0]); g.addColorStop(1, f.iris[1]); c.fillStyle = g; c.beginPath(); c.ellipse(1.5, .6, 10.2, 11.6, 0, 0, 7); c.fill(); c.lineWidth = 1.3; c.strokeStyle = f.iris[0]; c.stroke();
  c.fillStyle = '#17100f'; c.beginPath(); c.ellipse(1.5, 1.4, 4.3, 5.6, 0, 0, 7); c.fill();
  g = c.createLinearGradient(0, 12, 0, 2); g.addColorStop(0, '#2a1a20c0'); g.addColorStop(1, '#2a1a2000'); c.fillStyle = g; c.fillRect(-25, 0, 50, 14);
  c.fillStyle = '#fff'; c.beginPath(); c.ellipse(1.5 - 4 * s, 5, 2.7, 3.2, 0, 0, 7); c.fill(); c.globalAlpha = .75; c.beginPath(); c.ellipse(1.5 + 4 * s, -4.5, 1.5, 1.8, 0, 0, 7); c.fill(); c.globalAlpha = 1; c.restore();
  const k = 2.2 + 1.8 * f.lash; taper(c, [[-17.5, -4], [-9, 13.5], [12, 16], [22.5 + f.lash, .5 + f.lash * 2]], k, INK); taper(c, [[14, 9], [17, 7], [21, 4.5], [24 + 2 * f.lash, 4 + 3 * f.lash]], 1.6 * f.lash + .4, INK);
  taper(c, [[-3, -10.4], [4, -11.4], [13, -9.5], [18.5, -2]], 1.2, '#8a4f40'); taper(c, [[-14, 4.5], [-6, 16.5], [10, 18.5], [19, 9.5]], 1.1, '#a8654f'); c.restore(); }
export function paintFace(name) {
  const f = F[name] || F.hero, cv = document.createElement('canvas'); cv.width = cv.height = 1024; const c = cv.getContext('2d'); c.scale(1024 / 180, -1024 / 180); c.translate(90, -60); // 단위 mm, 가운데가 얼굴 중심
  for (const s of [-1, 1]) { glow(c, s * 45, -38, 24, '#e8604a', .20 * (f.blush || 1), .6); if (f.old) { taper(c, [[s * 15, -26], [s * 22, -33], [s * 32, -36], [s * 44, -33]], 1.3, '#a8654f90'); taper(c, [[s * 17, -40], [s * 24, -47], [s * 28, -54], [s * 28, -62]], 1.5, '#a8654fa0'); for (const d of [-1, 0, 1]) taper(c, [[s * 58, -12 + d * 4], [s * 61, -12 + d * 5.5], [s * 64, -12 + d * 7.5], [s * 67, -12 + d * 10]], 1.1, '#a8654f90'); }
    if (f.smile) { taper(c, [[s * 17, -17], [s * 25, -5], [s * 41, -4], [s * 51, -16]], 3.6, INK); taper(c, [[s * 47, -13], [s * 51, -13], [s * 54, -14], [s * 57, -13]], 1.6, INK); } else eye(c, s, f);
    const [col, w, t] = f.brow, y = f.smile ? 9 : 10 + 5 * f.eye; taper(c, [[s * 14, y - 1 + (t < 0 ? t * 2 : 0)], [s * 25, y + 5 + t], [s * 40, y + 7 + t], [s * 54, y - 1 - Math.max(0, t)]], w, col); }
  if (f.old) for (const y of [34, 42]) taper(c, [[-24, y], [-8, y + 3], [8, y + 3], [24, y]], 1, '#a8654f70');
  glow(c, 4, -36, 11, '#b8573c', .34, .5); taper(c, [[-5, -36.5], [-3, -39.5], [3, -39.5], [5.5, -36.5]], 1.4, '#a1523cb0'); glow(c, -1, -27, 6, '#fff3dc', .55, 1.6);
  const m = f.mouth; if (m !== 'none') { glow(c, 0, -72, 10, '#b8573c', .28, .35);
    if (m === 'open') { c.fillStyle = '#8c3530'; c.beginPath(); c.moveTo(-10, -61); c.quadraticCurveTo(0, -64, 10, -61); c.quadraticCurveTo(6, -72, 0, -72); c.quadraticCurveTo(-6, -72, -10, -61); c.fill(); c.fillStyle = '#e88a78'; c.beginPath(); c.ellipse(0, -70, 4.5, 2, 0, 0, 7); c.fill(); taper(c, [[-11.5, -60.5], [-4, -64], [4, -64], [11.5, -60.5]], 1.8, '#7a3229'); }
    else { const u = m === 'grin' ? 4 : 1.6; taper(c, [[-13, -64 + u * .6], [-5, -66 - u * .5], [5, -66 - u * .5], [13, -64 + u * .6]], 2, '#8c4034'); taper(c, [[-6, -64.4], [-2, -62.4], [2, -62.4], [6, -64.4]], 1.6, '#c9705c90'); } }
  return tex(cv); }
const tex = cv => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.premultiplyAlpha = true; return t; };
// 옷 무늬: 몸통을 한 바퀴 두른 띠(가로 1바퀴, 세로 몸통 높이). 바람·물·해를 단순하게 옮긴 무늬다
const swirl = (c, x, y, r) => { c.beginPath(); for (let i = 0; i <= 26; i++) { const a = i / 26 * 7.6, q = r * (1 - i / 34); c.lineTo(x + Math.cos(a) * q, y - Math.sin(a) * q); } c.stroke(); };
const C = {
  hero(c, Y) { c.strokeStyle = c.fillStyle = '#f3e4c0'; c.lineWidth = 11; for (const z of [618, 672]) { c.fillRect(0, Y(z), 2048, 8); } for (let i = 0; i < 16; i++) { const x = i * 128 + 64; swirl(c, x, Y(645), 24); c.beginPath(); c.moveTo(x + 24, Y(645)); c.quadraticCurveTo(x + 50, Y(632), x + 110, Y(650)); c.stroke(); }
    c.lineWidth = 11; for (const s of [-1, 1]) { c.save(); c.translate(1024, 0); c.scale(s, 1); c.beginPath(); c.moveTo(30, Y(1075)); c.quadraticCurveTo(60, Y(1000), 6, Y(955)); c.stroke(); swirl(c, 118, Y(965), 36); c.beginPath(); c.moveTo(154, Y(965)); c.quadraticCurveTo(190, Y(1010), 150, Y(1060)); c.stroke(); c.restore(); } },
  haenyeo(c, Y) { for (let j = 0; j < 7; j++) for (let i = 0; i < 16; i++) { const x = i * 128 + (j % 2) * 64, y = Y(660 + j * 62); c.fillStyle = '#f4dfc0'; for (let k = 0; k < 5; k++) { const a = k * 1.2566; c.beginPath(); c.ellipse(x + Math.cos(a) * 12, y + Math.sin(a) * 10, 10, 7, a, 0, 7); c.fill(); } c.fillStyle = '#e2a43c'; c.beginPath(); c.ellipse(x, y, 7, 6, 0, 0, 7); c.fill(); } },
  scholar(c, Y) { c.fillStyle = c.strokeStyle = '#f0dfb6'; for (const z of [482, 536]) c.fillRect(0, Y(z), 2048, 9); c.lineWidth = 9; for (let i = 0; i < 32; i++) { const x = i * 64 + 32; c.beginPath(); c.moveTo(x - 26, Y(494)); c.lineTo(x, Y(526)); c.lineTo(x + 26, Y(494)); c.stroke(); c.beginPath(); c.arc(x, Y(498), 8, 0, 7); c.fill(); } },
  child(c, Y) { c.fillStyle = '#f7ecd0'; c.fillRect(0, Y(905), 2048, 16); c.fillRect(0, Y(872), 2048, 7); } };
export const CLOTH = [460, 1140]; // 무늬 그림이 덮는 높이(키 1일 때 mm)
export function paintCloth(name) { const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 1024; const c = cv.getContext('2d'); C[name]?.(c, z => 1024 - (z - CLOTH[0]) / (CLOTH[1] - CLOTH[0]) * 1024); const t = tex(cv); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; }
