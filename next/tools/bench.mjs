// 실제 기기에서 무엇이 무거운지 잰다. 준비: npm i playwright-core (임시 폴더에서) / 실행: node bench.mjs <soot.html 경로> [chrome|msedge]
import { chromium } from 'playwright-core'; import { pathToFileURL } from 'url'; import path from 'path';
const [, , file, channel = 'chrome'] = process.argv, url = pathToFileURL(path.resolve(file)).href;
const b = await chromium.launch({ channel, headless: false, args: ['--start-maximized', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'] });
for (const q of ['high', 'low']) for (const I of [2]) {
  const c = await b.newContext({ viewport: null }), p = await c.newPage(); p.setDefaultTimeout(120000); const t0 = Date.now(); await p.goto(url + '?hold&q=' + q); await p.waitForFunction('window.__ready'); const ready = Date.now() - t0;
  await p.evaluate(() => document.querySelector('#start').click()); await p.evaluate(i => __g.enter(i), I); await p.waitForTimeout(1500);
  const r = await p.evaluate(async () => {
    const g = __g, go = () => { let n = 0; while (g.S.hold && n++ < 9) document.querySelector('#note .go').click(); }; go(); g.step(.05); go(); for (let i = 0; i < 4; i++) g.step(.03);
    const gl = g.renderer.getContext(), px = new Uint8Array(4), e = gl.getExtension('WEBGL_debug_renderer_info'), med = a => a.sort((x, y) => x - y)[a.length >> 1];
    const T = async (n = 24) => { for (let i = 0; i < 4; i++) { g.render(); gl.readPixels(0, 0, 1, 1, 6408, 5121, px); await new Promise(requestAnimationFrame); } const a = []; for (let i = 0; i < n; i++) { const t = performance.now(); g.render(); gl.readPixels(0, 0, 1, 1, 6408, 5121, px); a.push(performance.now() - t); if (i % 4 === 3) await new Promise(requestAnimationFrame); } return +med(a).toFixed(1); };
    const o = { gpu: gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER), size: [innerWidth, innerHeight, devicePixelRatio, +g.renderer.getPixelRatio().toFixed(2)].join(' '), all: await T() };
    let root = g.W.g; while (root.parent) root = root.parent; const M = []; root.traverse(x => { if (x.isMesh && x.visible) { const G = x.geometry; M.push([x, (G.index ? G.index.count : G.attributes.position.count) / 3 * (x.isInstancedMesh ? x.count : G.isInstancedBufferGeometry ? G.instanceCount : 1)]); } }); M.sort((a, b) => b[1] - a[1]);
    for (const [x, c] of M.slice(0, 5)) { x.visible = false; o['없앰 ' + Math.round(c / 1000) + 'k' + (x.isInstancedMesh ? ' i' + x.count : '')] = await T(); x.visible = true; }
    g.env.sun.castShadow = false; o['그림자 없이'] = await T(); g.env.sun.castShadow = true; await T(4); const k = root.children.map(c => [c, c.visible]); for (const [c] of k) if (!c.isLight) c.visible = false; o['뒷처리만'] = await T(); for (const [c, v] of k) c.visible = v; await T(4);
    let s = performance.now(); for (let i = 0; i < 120; i++) g.step(.016); o['계산 1번'] = +((performance.now() - s) / 120).toFixed(2);
    for (let l = 1; l <= 5; l++) { g.lower(l); o['단계' + l] = await T(16); }
    return o; });
  console.log(JSON.stringify({ q, ready, ...r }, null, 1)); await c.close(); }
// 실제로 켜 놓았을 때 초당 몇 장면이 나오고 화질이 어느 단계에 머무는지
for (const I of [2, 0]) { const c = await b.newContext({ viewport: null }), p = await c.newPage(); p.setDefaultTimeout(120000); const t0 = Date.now(); await p.goto(url); await p.waitForFunction('window.__ready'); const ready = Date.now() - t0; await p.waitForTimeout(3000); await p.evaluate(() => document.querySelector('#start').click()); await p.evaluate(i => __g.enter(i), I);
  const o = []; for (let k = 0; k < 5; k++) o.push(await p.evaluate(() => new Promise(r => { const g = __g; let n = 0; while (g.S.hold && n++ < 9) document.querySelector('#note .go').click(); let f = 0, t = performance.now(); const go = () => { f++; const d = performance.now() - t; d < 5000 ? requestAnimationFrame(go) : r(`초당 ${(f / d * 1000).toFixed(0)}장 단계${g.lv} 배율${g.renderer.getPixelRatio().toFixed(2)}`); }; requestAnimationFrame(go); }))); console.log('실제로 켜 두기 마을' + I, ready + 'ms', o.join(' / ')); await c.close(); }
await b.close();
