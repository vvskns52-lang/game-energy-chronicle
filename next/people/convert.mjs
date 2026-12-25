// 3D Builds에서 내보낸 built.json을 게임용 사람 모형으로 바꾼다: 점 줄이기, 피부 화장, 뼈대 붙이기.
// node people/convert.mjs <built.json> <rig.json> <people.bin.json>
import fs from 'fs'; import { MeshoptSimplifier as MS } from 'meshoptimizer'; await MS.ready;
const [, , src, rigf, out] = process.argv, D = JSON.parse(fs.readFileSync(src)), RIG = JSON.parse(fs.readFileSync(rigf));
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], nz = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const lin = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); };
// 부품별: [남길 오차(mm), 거칠기, 천이면 1]
// 거칠기 값은 만화식 빛이 재질을 알아보는 표시도 겸한다: .70 얼굴(그림을 얹음), .60 피부, .55 머리카락, .90 천, .86 무늬 옷, .96 뜨개, .80 가죽·고무
const KIND = { face: [.12, .7], hands: [.4, .6], arms: [.5, .6], legs: [.5, .6], glasses: [.2, .35], metal: [.2, .3], pin: [.2, .3], hair: [.5, .55], beard: [.5, .55], scarf: [.6, .96], boots: [.8, .8], sole: [.8, .8], strap: [.4, .8], belt: [.4, .8], brace: [.5, .8], glove: [.4, .8], pack: [.7, .8], band: [.4, .4], default: [.7, .9] };
const KNIT = new Set(['fisher_hat', 'fisher_shirt', 'child_socks']), DECAL = new Set(['hero_coat', 'haenyeo_vest', 'scholar_coat', 'child_shirt']), GLOSS = { engineer_hat: .4, fisher_bib: .5 };
const BONES = ['hips', 'spine', 'chest', 'head', 'armR', 'foreR', 'handR', 'armL', 'foreL', 'handL', 'legR', 'shinR', 'footR', 'legL', 'shinL', 'footL'], bi = Object.fromEntries(BONES.map((b, i) => [b, i]));
function weights(kind, p, r) {
  const hip = kind === 'pack2'; kind = kind.replace(/[23]$/, ''); const w = new Float32Array(16), R = p[0] >= 0, s = R ? 1 : -1, m = v => [v[0] * s, v[1], v[2]], S = m(r.S), E = m(r.E), W = m(r.W), H = m(r.H), K = m(r.K), A = m(r.A), c = R ? 'R' : 'L';
  if (hip) { w[bi.hips] = 1; return w; }
  if (['tie', 'eye', 'shine', 'mouth', 'brow', 'hair', 'beard', 'hat', 'hatband', 'glasses', 'iris', 'pin'].includes(kind)) { w[bi.head] = 1; return w; }
  if (kind === 'face') { const k = ss(r.neck - 20, r.neck + 40, p[2]); w[bi.head] = k; w[bi.chest] = 1 - k; return w; }
  if (kind === 'hands' || kind === 'glove') { w[bi['hand' + c]] = 1; return w; }
  if (['pack', 'roll', 'scarf', 'strap'].includes(kind)) { w[bi.chest] = 1; return w; }
  const leg = q => { const side = ss(-22, 22, p[0]), down = 1 - ss(H[2] - 95, H[2] + 40, p[2]), kn = 1 - ss(K[2] - 60, K[2] + 55, p[2]), an = 1 - ss(A[2] - 25, A[2] + 45, p[2]); w[bi.hips] += q * (1 - down); for (const [e, f] of [['R', side], ['L', 1 - side]]) { w[bi['leg' + e]] += q * down * f * (1 - kn); w[bi['shin' + e]] += q * down * f * kn * (1 - an); w[bi['foot' + e]] += q * down * f * kn * an; } };
  if (['pants', 'boots', 'sole'].includes(kind)) { leg(1); return w; }
  const d1 = nz(sub(E, S)), v = sub(p, S), t = dot(v, d1), L = Math.hypot(...sub(E, S)), d2 = nz(sub(W, E)), v2 = sub(p, E), t2 = dot(v2, d2), n1 = Math.hypot(...v.map((q, i) => q - d1[i] * Math.min(L, Math.max(-20, t)))), n2 = Math.hypot(...v2.map((q, i) => q - d2[i] * Math.max(0, t2))), near = Math.min(n1, n2);
  let arm = ss(-25, 75, t) * (1 - ss(44, 62, near)); if (kind === 'vest') arm = 0; const fo = ss(-45, 45, t2); w[bi['arm' + c]] += arm * (1 - fo); w[bi['fore' + c]] += arm * fo; const rest = 1 - arm;
  const lo = 1 - ss(H[2] - 60, H[2] + 90, p[2]), up = ss(r.S[2] - 330, r.S[2] - 130, p[2]), hi = ss(H[2] + 60, H[2] + 190, p[2]);
  const sk = lo * .62; const side = ss(-90, 90, p[0]); w[bi.legR] += rest * sk * side; w[bi.legL] += rest * sk * (1 - side); const q = rest * (1 - sk); w[bi.hips] += q * (1 - hi); w[bi.spine] += q * hi * (1 - up); w[bi.chest] += q * hi * up; return w;
}
// 긴 삼각형을 잘라 그늘이 길게 번지지 않게 한다. 모서리 길이만 보고 자르므로 이웃과 틈이 생기지 않는다
function split(ix, V, N, max) {
  for (let r = 0; r < 3; r++) { const mid = new Map(), out = []; const m = (a, b) => { const A = a * 3, B = b * 3; if (Math.hypot(V[A] - V[B], V[A + 1] - V[B + 1], V[A + 2] - V[B + 2]) < max) return -1; const k = a < b ? a * 4194304 + b : b * 4194304 + a; let q = mid.get(k); if (q === undefined) { q = V.length / 3; mid.set(k, q); const na = nz([N[A], N[A + 1], N[A + 2]]), nb = nz([N[B], N[B + 1], N[B + 2]]); for (let e = 0; e < 3; e++) { V.push((V[A + e] + V[B + e]) / 2); N.push(na[e] + nb[e]); } } return q; };
    for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [ix[i], ix[i + 1], ix[i + 2]], x = m(a, b), y = m(b, c), z = m(c, a), s = (x >= 0) + (y >= 0) + (z >= 0);
      if (!s) out.push(a, b, c); else if (s === 3) out.push(a, x, z, x, b, y, z, y, c, x, y, z);
      else { const P = []; for (const [v, h] of [[a, x], [b, y], [c, z]]) { P.push(v); if (h >= 0) P.push(h); } const st = P.findIndex((v, i) => P[i] === (x >= 0 ? x : y >= 0 ? y : z)); for (let k = 1; k < P.length - 1; k++) out.push(P[st], P[(st + k) % P.length], P[(st + k + 1) % P.length]); } }
    if (out.length === ix.length) break; ix = out; }
  return ix;
}
const people = {};
// 가려진 정도: 사람마다 12mm 칸에 겉면을 표시해 두고, 점마다 바깥으로 빛줄기 40개를 보내 막히는 만큼 어둡게 한다
const VX = 12, vox = {}, DIR = Array.from({ length: 40 }, (_, i) => { const z = 1 - (i + .5) / 20, a = i * 2.39996, q = Math.sqrt(1 - z * z); return [Math.cos(a) * q, Math.sin(a) * q, z]; }), vk = (x, y, z) => (Math.floor(x / VX) + 512) * 1048576 + (Math.floor(y / VX) + 512) * 1024 + Math.floor(z / VX) + 128;
for (const b of D.bodies) { const who = b.file.split('_')[0], u = Buffer.from(D.shapes[b.shape].positions, 'base64'), P = new Float32Array(u.buffer.slice(u.byteOffset, u.byteOffset + u.length)), S = vox[who] ??= new Set(); if (/shine|eye|iris|mouth|brow/.test(b.file)) continue; for (let i = 0; i < P.length; i += 3) S.add(vk(P[i], P[i + 1], P[i + 2])); }
const occ = (S, p, n) => { let hit = 0, all = 0; for (const d of DIR) { const c = dot(d, n); if (c < .1) continue; all += c; for (let t = 10; t < 170; t += 11) if (S.has(vk(p[0] + n[0] * 17 + d[0] * t, p[1] + n[1] * 17 + d[1] * t, p[2] + n[2] * 17 + d[2] * t))) { hit += c * (1 - t / 190); break; } } return 1 - hit / all; };
for (const b of D.bodies) {
  const [who, ...k] = b.file.replace(/\.part$/, '').split('_'), kind = k[0], r = RIG[who], sh = D.shapes[b.shape], raw = (q, T) => { const u = Buffer.from(sh[q], 'base64'); return new T(u.buffer.slice(u.byteOffset, u.byteOffset + u.length)); }; const P = raw('positions', Float32Array), I0 = raw('indices', Uint32Array);
  // 같은 자리 점을 합치고 매끈한 법선을 다시 구한다
  const map = new Map(), pos = [], I = new Uint32Array(I0.length); for (let i = 0; i < I0.length; i++) { const j = I0[i] * 3, key = `${Math.round(P[j] * 20)},${Math.round(P[j + 1] * 20)},${Math.round(P[j + 2] * 20)}`; let q = map.get(key); if (q === undefined) { q = pos.length / 3; map.set(key, q); pos.push(P[j], P[j + 1], P[j + 2]); } I[i] = q; }
  let V = new Float32Array(pos), Nn = new Float64Array(pos.length); for (let i = 0; i < I.length; i += 3) { const [a, c, d] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [V[c] - V[a], V[c + 1] - V[a + 1], V[c + 2] - V[a + 2]], v = [V[d] - V[a], V[d + 1] - V[a + 1], V[d + 2] - V[a + 2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const q of [a, c, d]) for (let e = 0; e < 3; e++) Nn[q + e] += n[e]; }
  const kd = kind.replace(/[23]$/, ''), nm = who + '_' + kd; let [err, rough] = KIND[kd] || KIND.default; if (KNIT.has(nm)) rough = .96; if (DECAL.has(nm) && kd === kind) rough = .86; if (GLOSS[nm]) rough = GLOSS[nm]; const sc = MS.getScale(V, 3), clean = I.filter((_, i) => { const t = i - i % 3; return I[t] !== I[t + 1] && I[t + 1] !== I[t + 2] && I[t] !== I[t + 2]; });
  const me = people[who] ??= { lod: [{ p: [], n: [], c: [], s: [], w: [], i: [] }, { p: [], n: [], c: [], s: [], w: [], i: [] }], rig: r }; const base = lin(b.color), NF = new Float32Array(Nn.length); for (let i = 0; i < NF.length; i += 3) { const n = nz([Nn[i], Nn[i + 1], Nn[i + 2]]); NF.set(n, i); }
  const V0 = V; V = [...V]; Nn = [...Nn]; [err, err * 5 + 2].forEach((e, li) => { let [ix] = MS.simplifyWithAttributes(clean, V0, 3, NF, 3, li ? [0, 0, 0] : [.01, .01, .01], null, 0, e / sc, ['Prune']); if (!li) ix = split(ix, V, Nn, 50); const o = me.lod[li], re = new Map(); (o.k ??= []).push([kind, o.p.length / 3, b.color]); for (const q of ix) { let z = re.get(q); if (z === undefined) { z = o.p.length / 3; re.set(q, z); const p = [V[q * 3], V[q * 3 + 1], V[q * 3 + 2]], n0 = nz([Nn[q * 3], Nn[q * 3 + 1], Nn[q * 3 + 2]]); let n = n0, c = [...base], ro = rough;
        // 얼굴은 코와 볼의 굴곡 대신 매끈한 달걀꼴 법선을 써서 그늘이 지저분하게 끊기지 않게 한다
        if (kind === 'face') { const x = p[0] / r.hs, y = p[1] / r.hs, z = (p[2] - r.c) / r.hs, k = .85 * ss(-92, -70, z) * ss(20, -30, y), e = nz([x / 6400, (y - 5) / 9000, (z + 5) / 15000]); n = nz([0, 1, 2].map(i => lerp(n[i], e[i], k))); }
        else if (kind === 'hands') { } else if (kind === 'hair' || kind === 'beard') { const v = .9 + .14 * ss(-.5, .9, n[2]); c = c.map(q => q * v); }
        else { const lo = 1 - .1 * (1 - ss(-.7, .3, n[2])); c = c.map(q => q * lo); }
        if (!/eye|iris|shine|mouth|brow/.test(kind)) { const a = occ(vox[who], p, n0), sk = /face|hands|arms|legs/.test(kind); c = c.map((q, i) => q * Math.pow(lerp(.5, 1, ss(0, .85, a)), sk ? [.6, 1, 1.15][i] : 1)); }
        const wt = [...weights(kind, p, r)].map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, 4), sm = wt.reduce((a, b) => a + b[0], 0) || 1; let u = wt.map(v => Math.round(v[0] / sm * 255)); u[0] += 255 - u.reduce((a, b) => a + b);
        o.p.push(Math.round(p[0] * 10), Math.round(p[2] * 10), Math.round(-p[1] * 10)); o.n.push(Math.round(n[0] * 127), Math.round(n[2] * 127), Math.round(-n[1] * 127)); o.c.push(...c.map(v => Math.round(Math.sqrt(Math.min(1, v)) * 255)), Math.round(ro * 255)); o.s.push(...wt.map(v => v[1])); o.w.push(...u); } o.i.push(z); } me['t' + li] = (me['t' + li] || 0) + ix.length / 3; });
}
const b64 = a => Buffer.from(a.buffer).toString('base64'), R = {}; for (const w in people) { const m = people[w]; R[w] = { rig: m.rig, lod: m.lod.map(o => { if (o.p.length / 3 > 65535) throw w; return { p: b64(new Int16Array(o.p)), n: b64(new Int8Array(o.n)), c: b64(new Uint8Array(o.c)), s: b64(new Uint8Array(o.s)), w: b64(new Uint8Array(o.w)), i: b64(new Uint16Array(o.i)), k: o.k }; }) }; console.log(w, 'tris', m.t0, m.t1); }
fs.writeFileSync(out, JSON.stringify({ bones: BONES, people: R })); console.log((fs.statSync(out).size / 1e6).toFixed(2) + 'MB');
