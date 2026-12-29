// 인터넷 없이 여는 파일 하나로 묶는다. 글꼴은 쓰는 글자만 남긴다(pip install fonttools brotli).
import { build } from 'esbuild'; import fs from 'fs'; import { execFileSync } from 'child_process'; import os from 'os'; import path from 'path';
// index.html은 온섬, soot.html은 몬스터가 나오는 버전(온섬: 그을음의 밤)이다.
for (const [MON, out] of [[false, 'index.html'], [true, 'soot.html']]) {
const r = await build({ define: { MON: String(MON) }, entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020', loader: { '.jpg': 'dataurl', '.mp3': 'dataurl' } });
let h = fs.readFileSync('src/index.html', 'utf8'); const cut = (h, k) => h.replace(new RegExp(`(<!--|/\\*)${k}(-->|\\*/)[^]*?(<!--|/\\*)/${k}(-->|\\*/)\\n?`, 'g'), ''); h = cut(h, MON ? 'BASE' : 'MON').replace(/(<!--|\/\*)\/?(MON|BASE)(-->|\*\/)/g, ''); const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script'), txt = path.join(os.tmpdir(), 'ec-chars.txt');
fs.writeFileSync(txt, [...new Set(h + ['main', 'regions', 'sim', 'works', 'ui', 'link', 'play', 'fly', 'ride', 'splash', ...(MON ? ['soot'] : [])].map(f => fs.readFileSync(`src/${f}.js`, 'utf8')).join('') + 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,%?!/·')].join(''));
const f = (src, name, w) => { const o = path.join(os.tmpdir(), name + w + '.woff2'); execFileSync('pyftsubset', [src, '--text-file=' + txt, '--flavor=woff2', '--output-file=' + o]); return `@font-face{font-family:${name};font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(o).toString('base64')})}`; };
const P = 'node_modules/pretendard/dist/public/static/Pretendard-', css = f('node_modules/@fontsource/gowun-batang/files/gowun-batang-korean-700-normal.woff2', 'G', 700) + f(P + 'Medium.otf', 'P', 500) + f(P + 'SemiBold.otf', 'P', 600) + f(P + 'Bold.otf', 'P', 700);
h = h.replace('/*FONT*/', () => css).replace('/*JS*/', () => js); fs.writeFileSync(out, h); if (MON) fs.writeFileSync('soot-max.html', h.replace('</title>', () => ' (최대 사양 버전)</title><script>window.ONSEOM_MAX=1</script>')); console.log(out, (h.length / 1e6).toFixed(2) + 'MB');
}
