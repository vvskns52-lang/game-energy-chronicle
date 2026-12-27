// 놀이 내용: 조사 지점, 시설 맞추기, 하루 중 고장, 주민 부탁, 처음 하는 사람을 위한 안내
import * as Sim from './sim.js';
const wind = m => h => m.wind * Sim.windK(h, {}), tide = m => h => m.tide * Sim.tideK(h), sun = (m, x, z) => { const a = Sim.sunSite(x, z); return h => { const i = Math.floor(h) % 24, f = h - Math.floor(h); return (a[i] * (1 - f) + a[(i + 1) % 24] * f) * 10; }; };
// at: 말뚝이 선 곳, m: 재는 곳(없으면 말뚝 자리), k: 재는 것, by: 재는 방법(없으면 하루를 돌려 본다), h: 재기 전에 읽는 글, t: 다 잰 뒤 읽는 글
export const SURVEY = {
  coast: [
    { n: '마을 들머리', at: [12, 47], k: 'wind', f: wind, h: '막대를 끌어 하루를 돌려 보자. 바람은 언제 세지고 언제 잦아들까?', t: '바람은 새벽 1시쯤 가장 세고 낮에 약해진다. 여기서는 밤바람도 세지 않다. 능선에 올라가면 얼마나 달라질까?' },
    { n: '동쪽 능선', at: [45, -43], k: 'wind', f: wind, h: '같은 바람이 능선에서는 얼마나 셀까? 하루를 돌려 가며 재 보자.', t: '바람이 두 배 세지면 만들 수 있는 전기는 여덟 배쯤 된다(발전기가 낼 수 있는 가장 큰 힘에 이를 때까지). 그래서 자리가 중요하다.' },
    { n: '물살 센 곶', at: [-46, -48], m: [-74, -56], k: 'tide', f: tide, h: '바다를 보면서 하루를 돌려 보자. 물살이 몇 번 빨라지고 몇 번 멈출까?', t: '밀물 때 두 번, 썰물 때 두 번 빨라진다. 사이사이에는 물이 멈춘다. 멈춘 동안은 무엇으로 불을 켤까?' }],
  valley: [
    { n: '아래 폭포', at: [13, -38], m: [32, -52], k: 'water', by: 'drop', h: '폭포 위에서 줄자를 내려 보자. 물은 얼마나 높은 데서 떨어질까?', t: '1초에 물 8.5톤이 이 높이에서 떨어진다. 밤에도 똑같이 떨어지지만, 가뭄이 들면 흐르는 물이 절반으로 준다.' },
    { n: '위 폭포', at: [9, -94], m: [32, -104], k: 'water', by: 'drop', h: '여기서도 줄자를 내려 보자. 아래 폭포와 견주면 어떨까?', t: '두 폭포에는 같은 양의 물이 흐른다. 같은 물이라도 낮은 데서 떨어지면 만드는 전기가 적다.' },
    { n: '산 중턱 평지', at: [-52, -56], m: [-66, -58], k: 'high', by: 'drop', h: '여기서 마을까지 줄자를 내려 보자. 이 높이를 어디에 쓸 수 있을까?', t: '남는 전기로 물을 여기까지 퍼 올려 두면, 모자랄 때 떨어뜨려 다시 전기를 만들 수 있다. 이런 방법을 양수라고 한다.' }],
  plain: [
    { n: '북쪽 돌밭', at: [22, -57], k: 'sun', f: sun, h: '해를 하늘에서 직접 옮겨 보자. 햇빛은 언제 세고, 언제 사라질까?', t: '해가 높이 뜬 한낮에 가장 세고, 저녁부터 아침까지는 하나도 없다. 마을은 저녁에 전기를 가장 많이 쓴다.' },
    { n: '소 축사', at: [45, -43], k: 'gas', by: 'gas', h: '하루 동안 모인 거름 가스로 발전기 한 기를 돌려 보자. 몇 시간이나 버틸까?', t: '해나 바람과 달리 아무 때나 태울 수 있다. 하지만 하루에 모이는 소 삼천 마리 거름만큼만 쓸 수 있다. 가장 모자란 때를 골라 써야 한다.' },
    { n: '마을 앞 들', at: [-20, 32], k: 'wind', f: wind, h: '이 들에도 바람 곶 능선처럼 센 바람이 불까? 하루를 돌려 가며 재 보자.', t: '바람 곶 능선의 바람은 초속 12미터쯤이었다. 여기 바람은 그 절반도 안 된다. 풍력 발전기를 세우면 얼마나 돌까?' }],
  volcano: [
    { n: '서쪽 김 나는 땅', at: [-43, -28], m: [-50, -30], k: 'heat', by: 'probe', h: '땅속으로 온도계를 넣어 보자. 깊이 들어갈수록 어떻게 될까?', t: '땅 위가 아무리 추워도 땅속 열은 그대로다. 밤에도, 눈이 와도 같은 전기를 낼 수 있다. 깊이 팔수록 돈이 많이 든다.' },
    { n: '온천 옆', at: [32, -40], k: 'heat', by: 'probe', h: '온천 옆 땅속도 뜨거울까? 온도계를 넣어 견주어 보자.', t: '이곳은 온천과 같은 물을 나눠 쓴다. 뜨거운 물을 많이 뽑으면 온천이 식을 수 있다. 뜨거운 자리라고 해서 다 좋은 자리는 아니다.' },
    { n: '마을 앞 눈밭', at: [5, 42], k: 'sun', f: sun, h: '겨울 해를 하늘에서 옮겨 보자. 몇 시에 떠서 몇 시에 질까?', t: '해가 짧고 낮게 뜬다. 낮은 해를 똑바로 보게 하려면 태양광 패널을 가파르게 기울여야 한다.' }],
};
// 깃발에서 재는 도구: 막대를 움직인 만큼만 값이 드러난다
const UNIT = { wind: ['바람', ' m/s', 1], tide: ['물살', ' m/s', 1], sun: ['햇빛 세기', '', 1], water: ['떨어지는 높이', ' m', 1], high: ['마을보다 높은 정도', ' m', 0], heat: ['땅속 온도', '도', 0], gas: ['남은 가스', ' kWh', 0] };
export const show1 = (k, v) => Math.round(v * 10 ** UNIT[k][2]) / 10 ** UNIT[k][2] + UNIT[k][1];
export const best = (q, m) => q.k === 'gas' ? '하루 8,400 kWh' : q.k === 'sun' ? '센 햇빛 ' + m.sun.toFixed(1) + '시간' : show1(q.k, q.k === 'wind' ? m.wind * Sim.windK(1, {}) : m[q.k]);
export function tool(q, m, x, z, clock) {
  const v = m[q.k];
  if (q.by === 'drop') return { max: Math.ceil(v * 1.15), step: .1, name: '줄자 내리기', end: v, say: d => d >= v ? `바닥에 닿았다. ${show1(q.k, v)}` : `${d.toFixed(1)} m 내렸다` };
  if (q.by === 'probe') return { max: 3, step: .05, name: '온도계 넣기', f: d => d < 1 ? (v - 50) * d : v + (d - 2) * 50, tick: [[0, '땅 위'], [1, '1 km'], [2, '2 km'], [3, '3 km']], say: d => `땅속 ${d.toFixed(1)} km, ${show1('heat', d < 1 ? (v - 50) * d : v + (d - 2) * 50)}` };
  if (q.by === 'gas') return { max: 14, step: .25, name: '발전기 돌리기', f: h => Math.max(0, Sim.FUEL - Sim.BIO * h), tick: [[0, '0시간'], [4, '4시간'], [8, '8시간'], [12, '12시간']], say: h => h >= 12 ? '12시간 만에 가스가 바닥났다' : `${h.toFixed(1)}시간 돌렸다. 남은 가스 ${Math.round(Sim.FUEL - Sim.BIO * h).toLocaleString()} kWh` };
  const f = q.f(m, x, z); return { max: 24, step: .25, name: '하루 돌리기', time: true, f: h => f(Math.min(23.99, h)), tick: [[0, '0시'], [6, '6시'], [12, '12시'], [18, '18시'], [24, '24시']], say: h => `${clock(Math.min(23.9, h))}, ${UNIT[q.k][0]} ${show1(q.k, f(Math.min(23.99, h)))}` };
}
// seen: 여기까지 재 봤다, other: 앞서 같은 것을 잰 곳들 [이름, 도구, 값]
export function gauge(cv, q, T, at, seen, other = []) {
  const r = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight; cv.width = W * r; cv.height = H * r; const c = cv.getContext('2d'); c.scale(r, r); c.font = '600 14px P, sans-serif'; const ink = '#f3ead9';
  if (T.end !== undefined) { // 줄자: 같은 눈금으로 나란히 세운다
    const all = [...other.map(o => [o[0], o[1].end, o[1].end]), [q.n, T.end, Math.min(at, T.end)]], mx = Math.max(...all.map(a => a[1])) * 1.12, top = 14, bot = H - 26, w = Math.min(150, (W - 20) / all.length), x0 = (W - w * all.length) / 2;
    all.forEach(([n, full, d], i) => { const x = x0 + w * i, cx = x + w / 2, y = v => top + v / mx * (bot - top), me = i === all.length - 1, done = d >= full; c.fillStyle = '#6f7f79'; c.fillRect(x + 8, top - 5, w * .42 - 8, 5); if (done) { c.fillRect(x + 8, y(full), w - 16, 5); c.fillStyle = 'rgba(91,156,245,.45)'; c.fillRect(cx - 16, top, 10, y(full) - top); } c.strokeStyle = me ? '#ffc36b' : ink; c.lineWidth = 3; c.beginPath(); c.moveTo(cx, top - 3); c.lineTo(cx, y(d)); c.stroke(); for (let v = 0; v <= d; v += mx > 25 ? 5 : 1) { c.fillStyle = me ? '#ffc36b' : ink; c.fillRect(cx, y(v), 7, 1.5); } c.fillStyle = ink; c.textAlign = 'left'; if (d > 0) c.fillText(d.toFixed(1) + ' m', cx + 12, Math.max(top + 12, y(d) - 4)); c.textAlign = 'center'; c.fillText(n, cx, H - 6); }); return; }
  const X = v => 8 + v / T.max * (W - 16); let mx = 0; for (const g of [T, ...other.map(o => o[1])]) for (let i = 0; i <= 96; i++) mx = Math.max(mx, g.f(i / 96 * T.max)); mx = mx * 1.22 || 1; const Y = v => H - 26 - v / mx * (H - 44), path = (g, to) => { c.beginPath(); for (let i = 0; i <= 192; i++) { const v = Math.min(to, i / 192 * T.max); i ? c.lineTo(X(v), Y(g.f(v))) : c.moveTo(X(0), Y(g.f(0))); } };
  other.forEach(([n, g]) => { path(g, T.max); c.strokeStyle = 'rgba(243,234,217,.55)'; c.lineWidth = 2; c.setLineDash([5, 5]); c.stroke(); c.setLineDash([]); c.fillStyle = ink; c.textAlign = 'right'; c.fillText(n, W - 10, Y(g.f(T.max)) - 7); });
  path(T, seen); c.strokeStyle = '#ffc36b'; c.lineWidth = 3; c.stroke(); c.lineTo(X(seen), Y(0)); c.lineTo(X(0), Y(0)); c.fillStyle = 'rgba(255,195,107,.28)'; c.fill();
  c.fillStyle = 'rgba(243,234,217,.35)'; c.fillRect(8, Y(0), W - 16, 1); c.fillStyle = ink; for (const [v, t] of T.tick) { c.textAlign = v === 0 ? 'left' : v === T.max ? 'right' : 'center'; c.fillText(t, X(v), H - 7); }
  if (at >= 0) { c.beginPath(); c.arc(X(at), Y(T.f(at)), 7, 0, 7); c.fillStyle = '#fff'; c.fill(); }
}
// 세운 뒤에 직접 맞추는 것
export const TUNE = {
  wind: { l: '기둥 높이', min: 40, max: 100, st: 10, u: 'm', cost: v => (v - 60) * .15, t: '높을수록 바람이 세지만 돈이 더 든다.' },
  solar: { l: '패널 기울기', min: 0, max: 80, st: 5, u: '도', t: '패널이 해를 똑바로 볼 때 전기가 가장 많이 나온다.' },
  tidal: { l: '날개 방향', min: 0, max: 90, st: 5, u: '도', t: '물살과 똑바로 마주 봐야 잘 돈다. 돌려 가며 찾아보자.' },
  hydro: { l: '끌어 쓰는 물', min: 50, max: 100, st: 5, u: '%', t: '많이 끌어 쓸수록 냇물에 남는 물이 줄어든다.' },
  geo: { l: '파는 깊이', min: 1, max: 3, st: .5, u: 'km', cost: v => (v - 2) * 16, t: '깊이 팔수록 뜨겁지만 돈이 많이 든다. 200도면 충분하다.' },
};
// 하루 중에 생기는 고장: [알림, 고치는 말]
export const TROUBLE = {
  wind: ['발전기 축이 뜨거워져 날개가 저절로 멈췄다', '축에 기름 치기'], solar: ['패널이 흙먼지로 뒤덮였다', '패널 닦기'], tidal: ['떠내려온 그물이 날개에 감겼다', '그물 걷기'],
  hydro: ['물 들어가는 곳이 나뭇가지로 막혔다', '나뭇가지 치우기'], geo: ['뜨거운 물이 지나는 관에 찌꺼기가 끼었다', '관 청소하기'], biogas: ['가스관이 거름으로 막혔다', '가스관 뚫기'],
};
const bt = (a, b, v) => h => h >= a && h < b ? v : 0;
// 주민 부탁: [누구, 부탁, 더 쓰는 전기, 받는 돈, 때]
export const ASK = {
  coast: [null, { p: 1, t: '밤배가 돌아올 때 등대가 꺼져 있으면 바위에 부딪혀. 저녁부터 새벽까지 등대를 켜 줄 수 있겠나?', f: h => h >= 18 || h < 6 ? 110 : 0, w: '저녁 6시부터 아침 6시까지 110 kW', g: 8 }, { p: 2, t: '학교 컴퓨터실을 낮에 더 쓰고 싶어요. 친구들이랑 섬 신문을 만들 거예요!', f: bt(10, 16, 150), w: '아침 10시부터 오후 4시까지 150 kW', g: 6 }],
  valley: [null, { p: 0, t: '멈춘 제재소를 낮에만 다시 돌리면 집을 고칠 나무를 켤 수 있어요. 전기를 나눠 줄 수 있을까요?', f: bt(9, 16, 170), w: '아침 9시부터 오후 4시까지 170 kW', g: 8 }, { p: 1, t: '약초를 말리는 방은 밤낮으로 따뜻해야 해. 하루 종일 전기를 쓰는데, 괜찮겠나?', f: () => 70, w: '하루 종일 70 kW', g: 7 }],
  plain: [null, { p: 0, t: '논에 물을 대는 양수기를 돌려야 하네. 해가 쨍쨍한 낮에만 쓰면 되는데, 어떤가?', f: bt(10, 15, 220), w: '아침 10시부터 오후 3시까지 220 kW', g: 7 }, { p: 2, t: '마당에서 밤 영화를 보면 안 돼요? 해가 지고 나서요!', f: bt(19, 22, 150), w: '저녁 7시부터 밤 10시까지 150 kW', g: 7 }],
  volcano: [null, { p: 0, t: '화산 관측기를 밤낮으로 켜 두면 땅이 흔들리기 전에 알아챌 수 있어요. 전기를 조금 써도 될까요?', f: () => 80, w: '하루 종일 80 kW', g: 8 }, { p: 2, t: '저녁에 스케이트장 불을 켜 주세요. 추워도 탈 수 있어요!', f: bt(17, 21, 130), w: '오후 5시부터 밤 9시까지 130 kW', g: 7 }],
};
// 마을에서 처음 만난 사람이 바람 재는 연을 준다
export const KITE = {
  coast: ['이 연을 가져가. 뱃사람들이 헌 돛천을 기워 만든 거야. 배를 띄우기 전에 높은 데 바람을 이걸로 쟀지.', '능선에서 맞바람을 받으면 사람도 띄울 만큼 커. 위로 오를수록 바람이 어떻게 달라지는지 재어 와.'],
  valley: ['이 연을 가져가세요. 바람 곶 뱃사람들이 높은 데 바람을 재던 연이에요.', '절벽이나 폭포 위에서 펴면 천천히 내려올 수 있어요.'],
  plain: ['이 연 좀 가져가게. 바람 곶 뱃사람들이 높은 데 바람을 재던 물건이야.', '평지에서는 안 뜨네. 북쪽 언덕 비탈에 올라가 뛰어내리며 펴 보게.'],
  volcano: ['이 연을 가져가세요. 바람 곶 뱃사람들이 높은 데 바람을 재던 연이에요.', '땅에서 김이 솟는 자리에서 펴면 연이 김을 받아 떠올라요.'],
};
// 연으로 잰 바람 그림: 땅 위부터 잰 높이까지는 화살표, 그 위 기둥 높이까지는 점선
export function profile(cv, w, up, k) {
  const r = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight; cv.width = W * r; cv.height = H * r; const c = cv.getContext('2d'); c.scale(r, r); c.font = '600 14px P, sans-serif'; const Y = h => H - 14 - h / 66 * (H - 26), X = v => 92 + v / (w * 1.15) * (W - 210), ink = '#f3ead9';
  c.fillStyle = 'rgba(243,234,217,.35)'; c.fillRect(8, Y(0), W - 16, 1); c.setLineDash([5, 5]); c.strokeStyle = 'rgba(243,234,217,.6)'; c.lineWidth = 2; c.beginPath(); for (let h = up; h <= 60; h += 2) h === up ? c.moveTo(X(w * k(h)), Y(h)) : c.lineTo(X(w * k(h)), Y(h)); c.lineTo(X(w), Y(60)); c.stroke(); c.setLineDash([]);
  const row = (h, on, t) => { const v = w * k(h), y = Y(h); c.strokeStyle = c.fillStyle = on ? '#ffc36b' : ink; c.lineWidth = 3; c.beginPath(); c.moveTo(92, y); c.lineTo(X(v) - 6, y); c.stroke(); c.beginPath(); c.moveTo(X(v), y); c.lineTo(X(v) - 9, y - 5); c.lineTo(X(v) - 9, y + 5); c.fill(); c.fillStyle = ink; c.textAlign = 'right'; c.fillText(t, 84, y + 5); c.textAlign = 'left'; c.fillText(v.toFixed(1) + ' m/s', X(v) + 8, y + 5); };
  row(2, true, '땅 위'); row(up, true, Math.round(up) + ' m'); row(60, false, '기둥 60 m');
}
// 처음 만나는 순간마다 한 번씩 뜨는 안내: [제목, 글, 밝게 비출 곳]
export const COACH = {
  kite: ['바람 재는 연을 받았다', '등에 멨다. 평지에서는 펴지지 않는다. 바람을 맞는 비탈이나 높은 곳에서 Space를 누르고 있으면 펴지고, 놓으면 접힌다. 장대에 걸리거나 바람에 떠다니는 천 조각을 찾아 기우면 연이 커진다. 놀이라서 되는 일이다. 진짜 연으로 사람이 날면 크게 다친다.', '#shn'],
  build: ['시설을 세우는 화면', '오른쪽 조사 지도에서 밝은 곳이 힘이 센 땅이다. 아래에서 시설을 고른 뒤 땅을 누르면 세워진다. 아직 걸어가 보지 않은 어두운 땅에는 세울 수 없다.', '#ov,#cards'],
  tune: ['세운 뒤에는 직접 맞추기', '막대를 움직이면 이 시설이 하루 동안 만들 전기가 바로 바뀐다. 색칠한 부분이 흰 선, 곧 마을이 쓰는 전기를 얼마나 채우는지 보면서 맞춘다.', '#sel'],
  run: ['하루가 흘러간다', '흰 선은 마을이 쓰는 전기, 색칠한 부분은 우리가 보낸 전기다. 색이 흰 선까지 차지 않으면 마을 불이 꺼진다. 하루에 21시간 넘게 불을 켜면 다음 날로 넘어간다.', '#ch,#clock'],
  raft: ['물살 타고 내려가기', '뗏목은 물이 흐르는 빠르기로 움직인다. A와 D로 좌우를 고르고 바위를 피한다. 물길이 가파를수록 빨라진다. 폭포에서 Space를 누르고 있으면 연이 펴진다.', ''],
  cart: ['햇빛으로 달리기', '지붕의 태양광 패널이 전기를 모은다. 햇빛 아래에서는 계속 달리지만 숲 그늘에 들어가면 전기가 줄어든다. 길을 따라 장대에 걸린 천 조각도 찾아보자.', '#dial'],
  vent: ['솟는 김 타기', '땅속에서 데워진 물이 김이 되어 뿜어져 나온다. 주황빛이 깜빡이면 곧 솟는다. 그 위에 서 있다가 떠오르면 Space를 누르고 있어 연을 편다. 주인공은 열을 막는 옷을 입었다. 진짜 김은 살이 델 만큼 뜨거우니 가까이 가면 안 된다.', ''],
  zip: ['줄 타고 내려가기', '높은 곳에 있는 것은 내려오면서 빨라진다. 산 위의 물이 떨어지며 전기를 만드는 것과 같은 힘이다. Space를 누르면 줄을 놓고 연을 펼 수 있다. 진짜 전깃줄은 절대로 만지면 안 된다. 이 줄은 따로 맨 밧줄이다.', ''],
  dark: ['전기가 모자란다', '전기를 아껴 써 달라고 부탁하면 두 시간 반 동안 마을이 쓰는 전기가 5분의 1쯤 줄어든다. 하루에 두 번까지 할 수 있다. 언제 쓰는 것이 좋을까? 저장한 전기로도 다 채우지 못할 때는 아껴 두었다가, 마을을 다 밝힐 수 있을 때 꺼내 쓰는 방법도 있다.', '#ask,#keep'],
  trouble: ['고장이 났다', '느낌표가 뜬 시설은 고칠 때까지 전기를 만들지 못한다. 직접 달려가면 빨리 고칠 수 있고, 가는 동안 시간은 천천히 흐른다. 사람을 보내면 세 시간이 걸리지만 그동안 마을을 지켜볼 수 있다.', '#fix,#brk'],
};
export const HELP = touch => `<h2>어떻게 하는 놀이일까?</h2><div class="help"><b>목표</b><p>불 꺼진 마을에 발전 시설을 세워 며칠 동안 불을 지킨다. 마을마다 센 힘이 다르다.</p><b>조사하기</b><p>${touch ? '왼쪽 원을 밀어 걷고, 끝까지 밀면 달린다. 빈 곳을 밀면 둘러본다. 사람이나 깃발 가까이 가면 오른쪽에 단추가 뜬다. 연을 받은 뒤에는 바람 받는 비탈이나 높은 곳에서 뛰어오르기를 누르고 있으면 연이 펴진다.' : 'WASD로 걷고 마우스를 끌어 둘러본다. Shift는 달리기, E는 말 걸기와 기록하기, Space는 뛰어오르기다. 연을 받은 뒤에는 바람 받는 비탈이나 높은 곳에서 Space를 누르고 있으면 연이 펴진다.'} 깃발이 선 곳에서 바람, 해, 물, 땅속을 직접 재면 조사비 2억 원을 받는다. 잰 값은 시설을 세울 때 땅 위에 다시 뜬다.</p><b>세우기</b><p>조사 지도를 보고 자리를 고른 뒤 높이, 기울기, 깊이를 맞춘다. 마을 사람이 불편해하면 지원금이 줄어든다.</p><b>하루 보내기</b><p>고장이 나면 직접 달려가거나 사람을 보내 고치고, 모자랄 것 같으면 전기를 아껴 달라고 부탁한다. 날마다 날씨가 달라진다.</p><b>숫자 읽기</b><p>kW는 지금 이 순간 전기를 만들거나 쓰는 빠르기, kWh는 그렇게 모은 양이다. 100 kW로 두 시간 돌리면 200 kWh다. 값은 놀이에 맞게 단순하게 정했다.</p><b>화질</b><p>화면이 끊기면 ‘가볍게’를 고른다. 고르면 게임이 다시 열리고, 하던 일은 그대로 남는다.<span id="qsel"><button data-q="">자동</button><button data-q="low">가볍게</button><button data-q="high">곱게</button></span></p><b>음악</b><p>0 A.D. 음악, Wildfire Games (wildfiregames.com). CC BY-SA 3.0 (creativecommons.org/licenses/by-sa/3.0). 길이와 소리 크기를 고쳐 썼다.</p></div><div class="btns"><button class="go">알겠어요</button></div>`;
// 하루 변화 그림
export function curve(cv, f, unit, guess = null) {
  const r = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight; cv.width = W * r; cv.height = H * r; const c = cv.getContext('2d'); c.scale(r, r); let mx = 0; for (let h = 0; h <= 24; h += .1) mx = Math.max(mx, f(h)); mx = mx * 1.25 || 1; const X = h => 6 + h / 24 * (W - 12), Y = v => H - 28 - v / mx * (H - 56);
  c.beginPath(); c.moveTo(X(0), Y(0)); for (let h = 0; h <= 24; h += .1) c.lineTo(X(h), Y(f(Math.min(23.99, h)))); c.lineTo(X(24), Y(0)); c.fillStyle = 'rgba(255,195,107,.32)'; c.fill(); c.beginPath(); for (let h = 0; h <= 24; h += .1) h ? c.lineTo(X(h), Y(f(Math.min(23.99, h)))) : c.moveTo(X(0), Y(f(0))); c.strokeStyle = '#ffc36b'; c.lineWidth = 3; c.stroke();
  c.font = '600 14px P, sans-serif'; c.fillStyle = '#f3ead9'; for (const h of [0, 6, 12, 18, 24]) { c.textAlign = h === 0 ? 'left' : h === 24 ? 'right' : 'center'; c.fillText(h + '시', X(h), H - 6); } let hi = 0; for (let h = 0; h < 24; h += .1) if (f(h) > f(hi) + 1e-6) hi = h; const top = f(hi); c.textAlign = hi < 3 ? 'left' : hi > 21 ? 'right' : 'center'; c.fillText(`${unit.split(' ').slice(0, -1).join(' ') || '가장 셀 때'} ${top < 20 ? top.toFixed(1) : Math.round(top)}${/ /.test(unit) ? ' ' + unit.split(' ').at(-1) : ''}`, X(hi), Y(top) - 9);
}
