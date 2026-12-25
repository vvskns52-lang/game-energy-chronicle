// 3D Builds에서 내보낸 built.json을 게임용 사람 모형으로 바꾼다: 점 줄이기, 피부 화장, 뼈대 붙이기.
// node people/convert.mjs <built.json> <rig.json> <people.bin.json>
import fs from 'fs'; import { MeshoptSimplifier as MS } from 'meshoptimizer'; await MS.ready;
const [, , src, rigf, out] = process.argv, D = JSON.parse(fs.readFileSync(src)), RIG = JSON.parse(fs.readFileSync(rigf));
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], nz = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const lin = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); };
// 부품별: [남길 오차(mm), 거칠기, 천이면 1]
const KIND = { face: [.42, .55], hands: [.9, .6], white: [.3, .12], iris: [.2, .08], pupil: [.2, .05], brow: [.4, .8], hair: [1.5, .5], beard: [1.1, .7], default: [2, .92] };
const BONES = ['hips', 'spine', 'chest', 'head', 'armR', 'foreR', 'handR', 'armL', 'foreL', 'handL', 'legR', 'shinR', 'footR', 'legL', 'shinL', 'footL'], bi = Object.fromEntries(BONES.map((b, i) => [b, i]));
function weights(kind, p, r) {
  const w = new Float32Array(16), R = p[0] >= 0, s = R ? 1 : -1, m = v => [v[0] * s, v[1], v[2]], S = m(r.S), E = m(r.E), W = m(r.W), H = m(r.H), K = m(r.K), A = m(r.A), c = R ? 'R' : 'L';
  if (['white', 'iris', 'pupil', 'brow', 'hair', 'beard', 'hat', 'hatband', 'glasses'].includes(kind)) { w[bi.head] = 1; return w; }
  if (kind === 'face') { const k = ss(r.neck - 36, r.neck + 34, p[2]); w[bi.head] = k; w[bi.chest] = 1 - k; return w; }
  if (kind === 'hands') { w[bi['hand' + c]] = 1; return w; }
  if (['pack', 'roll', 'scarf', 'strap'].includes(kind)) { w[bi.chest] = 1; return w; }
  const leg = q => { const side = ss(-22, 22, p[0]), down = 1 - ss(H[2] - 95, H[2] + 40, p[2]), kn = 1 - ss(K[2] - 60, K[2] + 55, p[2]), an = 1 - ss(A[2] - 25, A[2] + 45, p[2]); w[bi.hips] += q * (1 - down); for (const [e, f] of [['R', side], ['L', 1 - side]]) { w[bi['leg' + e]] += q * down * f * (1 - kn); w[bi['shin' + e]] += q * down * f * kn * (1 - an); w[bi['foot' + e]] += q * down * f * kn * an; } };
  if (['pants', 'boots', 'sole'].includes(kind)) { leg(1); return w; }
  const d1 = nz(sub(E, S)), v = sub(p, S), t = dot(v, d1), L = Math.hypot(...sub(E, S)), d2 = nz(sub(W, E)), v2 = sub(p, E), t2 = dot(v2, d2), n1 = Math.hypot(...v.map((q, i) => q - d1[i] * Math.min(L, Math.max(-20, t)))), n2 = Math.hypot(...v2.map((q, i) => q - d2[i] * Math.max(0, t2))), near = Math.min(n1, n2);
  let arm = ss(-25, 75, t) * (1 - ss(66, 88, near)); const fo = ss(-45, 45, t2); w[bi['arm' + c]] += arm * (1 - fo); w[bi['fore' + c]] += arm * fo; const rest = 1 - arm;
  const lo = 1 - ss(H[2] - 60, H[2] + 90, p[2]), up = ss(r.S[2] - 330, r.S[2] - 130, p[2]), hi = ss(H[2] + 60, H[2] + 190, p[2]);
  const sk = lo * .62; const side = ss(-90, 90, p[0]); w[bi.legR] += rest * sk * side; w[bi.legL] += rest * sk * (1 - side); const q = rest * (1 - sk); w[bi.hips] += q * (1 - hi); w[bi.spine] += q * hi * (1 - up); w[bi.chest] += q * hi * up; return w;
}
const people = {};
for (const b of D.bodies) {
  const [who, ...k] = b.file.replace(/\.part$/, '').split('_'), kind = k[0], r = RIG[who], sh = D.shapes[b.shape], raw = (q, T) => { const u = Buffer.from(sh[q], 'base64'); return new T(u.buffer.slice(u.byteOffset, u.byteOffset + u.length)); }; const P = raw('positions', Float32Array), I0 = raw('indices', Uint32Array);
  // 같은 자리 점을 합치고 매끈한 법선을 다시 구한다
  const map = new Map(), pos = [], I = new Uint32Array(I0.length); for (let i = 0; i < I0.length; i++) { const j = I0[i] * 3, key = `${Math.round(P[j] * 20)},${Math.round(P[j + 1] * 20)},${Math.round(P[j + 2] * 20)}`; let q = map.get(key); if (q === undefined) { q = pos.length / 3; map.set(key, q); pos.push(P[j], P[j + 1], P[j + 2]); } I[i] = q; }
  const V = new Float32Array(pos), Nn = new Float64Array(pos.length); for (let i = 0; i < I.length; i += 3) { const [a, c, d] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [V[c] - V[a], V[c + 1] - V[a + 1], V[c + 2] - V[a + 2]], v = [V[d] - V[a], V[d + 1] - V[a + 1], V[d + 2] - V[a + 2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const q of [a, c, d]) for (let e = 0; e < 3; e++) Nn[q + e] += n[e]; }
  const [err, rough] = KIND[kind] || KIND.default, sc = MS.getScale(V, 3), clean = I.filter((_, i) => { const t = i - i % 3; return I[t] !== I[t + 1] && I[t + 1] !== I[t + 2] && I[t] !== I[t + 2]; });
  const me = people[who] ??= { lod: [{ p: [], n: [], c: [], s: [], w: [], i: [] }, { p: [], n: [], c: [], s: [], w: [], i: [] }], rig: r }; const base = lin(b.color);
  [err, err * 5 + 2].forEach((e, li) => { const [ix] = MS.simplify(clean, V, 3, 0, e / sc, ['Prune']); const o = me.lod[li], re = new Map(); (o.k ??= []).push([kind, o.p.length / 3, b.color]); for (const q of ix) { let z = re.get(q); if (z === undefined) { z = o.p.length / 3; re.set(q, z); const p = [V[q * 3], V[q * 3 + 1], V[q * 3 + 2]], n = nz([Nn[q * 3], Nn[q * 3 + 1], Nn[q * 3 + 2]]); let c = [...base], ro = rough;
        if (kind === 'face') { const h = r.hs, x = Math.abs(p[0]) / h, y = p[1] / h, zz = (p[2] - r.hc[2]) / h + 1588; const tint = (t, k) => { c = c.map((v, i) => lerp(v, t[i], k)); }; const lipT = lin(r.lip), L = Math.max(0, 1 - ((x / 31) ** 2 + ((zz - 1520.8 - x * x * .0085) / 7.6) ** 2)); tint(lipT, ss(0, .45, L) * (y < -78 ? .85 : 0)); if (L > .2 && y < -78) ro = .4;
          const red = [base[0] * 1.02, base[1] * .62, base[2] * .55]; tint(red, .5 * Math.exp(-(((x - 42) / 20) ** 2) - ((zz - 1550) / 17) ** 2) * (y < -30 ? 1 : 0)); tint(red, .42 * Math.exp(-((x / 13) ** 2) - ((zz - 1556) / 11) ** 2) * (y < -92 ? 1 : 0)); if (x > 70) tint(red, .35); const eye = Math.exp(-(((x - 33) / 21) ** 2) - ((zz - 1584) / 12) ** 2) * (y < -55 ? 1 : 0); tint([base[0] * .5, base[1] * .4, base[2] * .4], .5 * eye); }
        else if (kind === 'hands') { } else if (kind === 'hair' || kind === 'beard') { const v = .75 + .5 * Math.abs(Math.sin(p[0] * .09 + p[2] * .02)); c = c.map(q => q * v); }
        else { const lo = 1 - .22 * (1 - ss(-.7, .3, n[2])); c = c.map(q => q * lo); }
        const wt = [...weights(kind, p, r)].map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, 4), sm = wt.reduce((a, b) => a + b[0], 0) || 1; let u = wt.map(v => Math.round(v[0] / sm * 255)); u[0] += 255 - u.reduce((a, b) => a + b);
        o.p.push(Math.round(p[0] * 10), Math.round(p[2] * 10), Math.round(-p[1] * 10)); o.n.push(Math.round(n[0] * 127), Math.round(n[2] * 127), Math.round(-n[1] * 127)); o.c.push(...c.map(v => Math.round(Math.sqrt(Math.min(1, v)) * 255)), Math.round(ro * 255)); o.s.push(...wt.map(v => v[1])); o.w.push(...u); } o.i.push(z); } me['t' + li] = (me['t' + li] || 0) + ix.length / 3; });
}
const b64 = a => Buffer.from(a.buffer).toString('base64'), R = {}; for (const w in people) { const m = people[w]; R[w] = { rig: m.rig, lod: m.lod.map(o => { if (o.p.length / 3 > 65535) throw w; return { p: b64(new Int16Array(o.p)), n: b64(new Int8Array(o.n)), c: b64(new Uint8Array(o.c)), s: b64(new Uint8Array(o.s)), w: b64(new Uint8Array(o.w)), i: b64(new Uint16Array(o.i)), k: o.k }; }) }; console.log(w, 'tris', m.t0, m.t1); }
fs.writeFileSync(out, JSON.stringify({ bones: BONES, people: R })); console.log((fs.statSync(out).size / 1e6).toFixed(2) + 'MB');
