// 하루 24시간의 전기: 시설마다 시간별 발전량, 마을의 사용량, 저장, 정전을 계산한다.
import { REG, hAt, slopeAt, windBase, powerKW, forest, riverX, riverY, hasRiver, heatAt, FIELD, ss, mix } from './land.js';
import { TYPES } from './regions.js';
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
// ── 해의 길: 동(+x) → 남(+z) → 서(-x) ──
export function sunAt(h) { const el = REG.sunEl, half = el < 30 ? 3.7 : 6.4, k = (h - 12.3) / half, a = k * Math.PI / 2; const y = Math.cos(a) * Math.sin(el * Math.PI / 180); return [-Math.sin(a), y, Math.cos(a) * Math.cos(el * Math.PI / 180)]; }
export function sunSite(x, z, tilt = 31) { const cT = .96 * Math.cos(tilt * Math.PI / 180), sT = .96 * Math.sin(tilt * Math.PI / 180);
  const y0 = hAt(x, z) + 1.5, out = [], tree = 1 - .45 * (forest(x + 11, z) + forest(x - 11, z) + forest(x, z + 11)) / 3; // 둘레 숲이 드리우는 그늘
  const gx = (hAt(x + 2, z) - hAt(x - 2, z)) / 4, gz = (hAt(x, z + 2) - hAt(x, z - 2)) / 4;
  for (let h = 0; h < 24; h++) { const [sx, sy, sz] = sunAt(h); let v = 0; if (sy > .03) { v = Math.min(1, Math.max(0, cT * sy + sT * sz + .12 * Math.abs(sx) - (gz * sz + gx * sx) * .8) * 1.02) * ss(.02, .2, sy); const hl = Math.hypot(sx, sz) || 1; for (let d = 8; d < 150; d *= 1.35) if (hAt(x + sx / hl * d, z + sz / hl * d) > y0 + sy / hl * d) { v *= .12; break; } } out.push(v * tree); }
  return out;
}
export const TIDE = [-74, -56], PIER = [-67, 6], SPRING = [27, -31], BARN = [38, -30];
export const tideMax = (x, z) => REG.id === 'coast' && hAt(x, z) < -1.6 ? 1.3 + 2.0 * Math.exp(-((x - TIDE[0]) ** 2 + (z - TIDE[1]) ** 2) / 700) : 0;
export const headAt = z => Math.max(0, riverY(z - 13) - riverY(z + 7)), FLOW = 8.5;
export function measure(x, z) { return { wind: windBase(x, z), sun: sunSite(x, z).reduce((a, b) => a + b, 0), water: hasRiver() && Math.abs(x - riverX(z)) < 9 ? headAt(z) : 0, tide: tideMax(x, z), heat: heatAt(x, z), high: Math.max(0, hAt(x, z) - 4) }; }
export const homes = []; // 마을 집 위치(집을 지을 때 채운다)
const nearHome = (x, z) => homes.reduce((a, [hx, hz]) => Math.min(a, Math.hypot(x - hx, z - hz)), 1e9);
// 세울 수 있는 자리인가: 안 되면 까닭을 돌려준다
export function why(type, x, z, all) {
  const h = hAt(x, z), s = slopeAt(x, z), r = Math.hypot(x, z); if (r > 118) return '섬 바깥이다';
  if (type === 'tidal') { if (h > -1.6) return '물이 흐르는 바다에만 세울 수 있다'; } else if (type === 'hydro') { if (!hasRiver() || Math.abs(x - riverX(z)) > 9) return '냇물이 있어야 한다'; } else { if (h < 1.8) return '물이 드는 땅이다'; if (hasRiver() && Math.abs(x - riverX(z)) < TYPES[type].foot * .5 + 4) return '냇물이 지나는 길이다'; if (r < (type === 'battery' ? 21 : 23)) return '집들 사이에는 자리가 없다'; const m = { wind: .75, solar: .6, geo: .6, biogas: .4, battery: .5, pumped: .8 }[type]; if (s > m) return '땅이 너무 가파르다'; if (type === 'pumped' && h < 16) return '물을 퍼 올릴 만큼 높지 않다'; }
  for (const o of all) if (Math.hypot(o.x - x, o.z - z) < (o.type === 'hydro' && type === 'hydro' ? 24 : ((o.foot || TYPES[o.type].foot) + TYPES[type].foot) * .85)) return '다른 시설과 너무 가깝다'; return '';
}
export const lineCost = (x, z) => Math.max(1, Math.round((Math.hypot(x, z) - 20) / 11));
export function site(type, x, z) { if (type === 'hydro') x = riverX(z); return retune({ type, x, z, m: measure(x, z), cost: TYPES[type].cost + lineCost(x, z), broken: false, brake: false, ladder: false, tune: { wind: 60, solar: 15, tidal: 0, hydro: 90, geo: 2 }[type] }); }
// 직접 맞춘 값(기둥 높이, 기울기, 방향, 물의 양, 깊이)을 발전량에 반영한다
export function retune(o) { const v = o.tune; if (o.type === 'wind') o.vk = (v / 60) ** .16; if (o.type === 'solar') o.sun = sunSite(o.x, o.z, v); if (o.type === 'tidal') o.vk = Math.max(0, Math.cos((v - 35) * Math.PI / 180)); if (o.type === 'geo') o.heat = o.m.heat + (v - 2) * 50; return o; }
// 같은 폭포에 여러 기를 세우면 흐르는 물을 나누어 쓴다
export const share = list => list.forEach(o => { if (o.type === 'hydro') o.part = list.filter(q => q.type === 'hydro' && Math.abs(q.z - o.z) < 30).length; });
export const windAt = o => o.m.wind * (o.vk || 1);
export const extra = []; // 들어준 주민 부탁이 쓰는 전기
// 주민의 반대
export function objection(o) {
  const d = nearHome(o.x, o.z), id = REG.id;
  if (o.type === 'wind' && d < 40) return { k: 'noise', who: id === 'coast' ? 0 : id === 'valley' ? 1 : id === 'plain' ? 0 : 1, text: `날개 도는 소리에 잠을 못 자겠어. 우리 집에서 ${Math.round(d)}미터밖에 안 되잖아.` };
  if (o.type === 'tidal' && Math.hypot(o.x - PIER[0], o.z - PIER[1]) < 34) return { k: 'boat', who: 1, text: '배가 다니는 길 한가운데야. 이러면 바다에 못 나가.' };
  if (o.type === 'hydro' && !o.ladder) return { k: 'fish', who: 1, text: '둑이 물길을 막아서 산천어가 못 올라와. 물고기가 지나갈 길을 내 줘.' };
  if (o.type === 'hydro' && o.tune > 90) return { k: 'dry', who: 1, text: '폭포 아래 냇물이 말라 버렸어. 물고기도 살 물은 남겨 둬야지.' };
  if (o.type === 'solar' && id === 'plain' && FIELD(o.x, o.z) > .5) return { k: 'rice', who: 0, text: '하필 논 위에 세웠나. 그늘진 벼는 여물지 않아.' };
  if (o.type === 'solar' && id === 'valley' && forest(o.x, o.z) > .35) return { k: 'tree', who: 0, text: '나무를 베어 낸 비탈은 큰비에 무너질 수 있어요. 다른 자리는 없을까요?' };
  if (o.type === 'biogas' && d < 38) return { k: 'smell', who: 1, text: '창문을 못 열겠어. 거름 냄새가 집 안까지 들어와.' };
  if (o.type === 'geo' && Math.hypot(o.x - SPRING[0], o.z - SPRING[1]) < 24) return { k: 'spring', who: 1, text: '온천물이 미지근해졌어. 뜨거운 물을 다 뽑아 가니 그렇지.' }; return null;
}
// ── 시간별 값 ──
export const windK = (h, day) => { const night = .5 + .5 * Math.cos((h - 1) / 24 * 6.283); let k = .80 + .32 * night; k += .035 * Math.sin(h * 2.3) + .03 * Math.sin(h * 5.1); if (day.calm) k *= day.calm; if (day.storm) { const [a, b] = day.storm; k = mix(k, 2.55, ss(a - 1.5, a + 1.3, h) * (1 - ss(b - 1, b + .5, h))); } return k; };
export const tideK = h => Math.abs(Math.sin((h - 1.6) / 12.4 * 6.283));
export const sunK = (h, day) => { let c = day.cloud ?? 1; if (REG.id === 'coast') c *= h < 10 ? .45 + .55 * ss(7, 10, h) : 1; return c; };
export function demand(h, dayN, day) { const g = (m, s, a) => a * Math.exp(-((h - m) ** 2) / (2 * s * s)); let d = .43 + g(7.6, 1.2, .26) + g(13, 2.6, .14) + g(20.2, 2.1, .55) + g(-3.8, 2.1, .55); d *= REG.peak; if (dayN >= 1) d += REG.grow.add(h); for (const e of extra) if (dayN >= e.day) d += e.f(h); return d * (day.dem || 1); }
export function output(o, h, day) {
  if (o.broken || o.brake || o.stuck) return 0; const lerp = a => { const i = Math.floor(h) % 24, f = h - Math.floor(h); return mix(a[i], a[(i + 1) % 24], f); };
  switch (o.type) {
    case 'wind': return powerKW(windAt(o) * windK(h, day)); // 초속 25미터부터는 보호 장치가 날개를 멈춘다
    case 'solar': return 1250 * lerp(o.sun) * sunK(h, day);
    case 'hydro': return 9.8 * FLOW / (o.part || 1) * (day.flow || 1) * o.m.water * .85 * o.tune / 100; case 'tidal': { const v = o.m.tide * o.vk * tideK(h); return v < .7 ? 0 : Math.min(1300, 1300 * (v / 2.9) ** 3); }
    case 'geo': return 1500 * cl((o.heat - 90) / 110, 0, 1);
  } return 0;
}
export const capOf = o => o.type === 'battery' ? 3600 : o.type === 'pumped' ? Math.round(o.m.high * 190) : 0, effOf = o => o.type === 'battery' ? .92 : .78;
export const FUEL = 8400, BIO = 700;
export function newDay(list, kept) { const st = list.filter(o => TYPES[o.type].store), cap = st.reduce((a, o) => a + capOf(o), 0); return { h: 0, cap, soc: Math.min(cap, kept ?? cap * .35), cut: -1, fuel: list.some(o => o.type === 'biogas') ? FUEL : 0, log: [], lit: 0, kwh: {}, gen: {}, need: 0, wasted: 0, maxIn: st.reduce((a, o) => a + (o.type === 'battery' ? 1200 : 1500), 0), eff: st.length ? st.reduce((a, o) => a + effOf(o), 0) / st.length : 1 }; }
export function tick(D, list, dayN, day, dt) {
  const h = D.h, need = demand(h, dayN, day) * (D.cut > h ? .8 : 1), by = {}; let sum = 0; for (const o of list) { const p = output(o, h, day); if (p > 0) { by[o.type] = (by[o.type] || 0) + p; sum += p; o.kwh = (o.kwh || 0) + p * dt; o.now = p; D.gen[o.type] = (D.gen[o.type] || 0) + p * dt / list.filter(q => q.type === o.type).length; } else o.now = 0; }
  let sup = Math.min(sum, need), left = need - sum; const row = { h, need, by: {}, store: 0, bio: 0 }; const f = sum > need ? need / sum : 1; for (const k in by) row.by[k] = by[k] * f;
  if (left < 0) { const put = Math.min(-left, D.maxIn, (D.cap - D.soc) / dt / D.eff); D.soc += put * dt * D.eff; D.wasted += (-left - put) * dt; row.put = put; }
  else { const bios = D.gasOff ? [] : list.filter(o => o.type === 'biogas' && !o.stuck), g = Math.min(left, bios.length * BIO, D.fuel / dt); if (g > 0) { row.by.biogas = g; D.fuel -= g * dt; sup += g; left -= g; bios.forEach(o => { o.kwh = (o.kwh || 0) + g * dt / bios.length; o.now = g / bios.length; }); } const t = D.hold ? 0 : Math.min(left, D.maxIn, D.soc / dt); if (t > 0) { row.store = t; D.soc -= t * dt; sup += t; } }
  row.sup = sup; row.soc = D.soc; row.sum = sum; D.need += need * dt; for (const k in row.by) D.kwh[k] = (D.kwh[k] || 0) + row.by[k] * dt; if (row.store) D.kwh.store = (D.kwh.store || 0) + row.store * dt; if (sup >= need * .97) D.lit += dt; D.log.push(row); D.h += dt; return row;
}

// 전기가 모자랐던 시각에 무슨 일이 있었나
export function reasons(log, r, list, cap, clock, day) {
  const out = [], has = t => list.some(o => o.type === t), top = k => Math.max(0, ...log.map(q => q.by[k] || 0)), now = k => r.by[k] || 0;
  if (r.stuck) out.push('고장 난 시설이 멈춰 있었다.'); if (r.brake && has('wind')) out.push('바람이 초속 25미터를 넘어 풍력 발전기가 보호 장치로 멈춘 때였다.'); if (r.held) out.push('저장한 전기나 가스를 아껴 두고 있었다.');
  if (day.flow < 1 && has('hydro')) out.push('가뭄으로 냇물이 줄어 수력이 평소의 절반만 만들었다.'); if (day.calm && has('wind') && !r.brake) out.push('바람이 하루 종일 약해 풍력이 거의 돌지 못했다.');
  if (has('solar') && now('solar') < 30) out.push(sunAt(r.h)[1] < .06 ? '해가 없어 태양광 발전이 멈췄다.' : '햇빛이 약해 태양광 발전이 거의 멈췄다.');
  if (has('wind') && !day.calm && !r.brake && top('wind') > 0 && now('wind') < top('wind') * .5) out.push(`바람이 약해 풍력은 가장 셀 때의 ${Math.max(1, Math.round(now('wind') / top('wind') * 100))}%만 만들었다.`);
  if (has('tidal') && now('tidal') < top('tidal') * .25) out.push('밀물과 썰물이 바뀌는 때라 물살이 멈췄다.');
  if (has('biogas') && !now('biogas') && !r.held) out.push('모아 둔 거름 가스를 다 써 버렸다.');
  if (cap && r.soc < cap * .01) { let i = log.indexOf(r); while (i > 0 && log[i - 1].soc < cap * .01) i--; out.push(i ? `저장한 전기는 ${clock(log[i].h)}쯤 바닥났다.` : '저장소는 처음부터 비어 있었다.'); }
  if (r.need > .9 * Math.max(...log.map(q => q.need))) out.push('마을이 하루 가운데 전기를 가장 많이 쓰는 때였다.');
  return out.length ? out.slice(0, 4) : ['시설은 돌고 있었지만, 만든 전기가 마을이 쓰는 양에 못 미쳤다.'];
}
