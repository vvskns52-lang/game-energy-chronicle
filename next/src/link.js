// 섬 잇기: 어느 마을끼리 이을지 직접 고르고, 하루를 돌려 보며 남는 전기가 어디로 가는지 본다
import { hm } from './ui.js';
const AT = [[21, 49.6], [44.3, 38.6], [78, 46.7], [51, 76.7]], MAX = 3;
// 이어진 마을끼리 남는 전기를 나눈다. 적게 모자란 마을부터 채워, 더 보낼 전기가 없으면 남은 마을만 꺼진다
export function balance(R, links, h) {
  const got = [0, 0, 0, 0], give = [0, 0, 0, 0], box = [0, 1, 2, 3]; links.forEach(([a, b]) => { const p = box[a], q = box[b]; box.forEach((v, i) => { if (v === q) box[i] = p; }); });
  for (const c of new Set(box)) {
    const m = [0, 1, 2, 3].filter(i => box[i] === c), over = i => Math.max(0, R[i].sum[h] - R[i].need[h]), lack = i => Math.max(0, R[i].need[h] - R[i].sum[h]); let pool = m.reduce((a, i) => a + over(i), 0); const all = pool;
    m.filter(lack).sort((a, b) => lack(a) - lack(b)).forEach(i => { got[i] = Math.min(pool, lack(i)); pool -= got[i]; }); if (all) m.forEach(i => give[i] = over(i) / all * (all - pool));
  }
  // 전선마다 흐르는 양: 끝 마을부터 거슬러 더한다
  const net = give.map((v, i) => v - got[i]), left = links.map((l, i) => i), flow = links.map(() => 0); while (left.length) { const k = left.findIndex(e => links[e].some(v => left.filter(q => links[q].includes(v)).length === 1)); const e = left[k], [a, b] = links[e], tip = left.filter(q => links[q].includes(a)).length === 1 ? a : b; flow[e] = tip === a ? net[a] : -net[b]; net[tip === a ? b : a] += net[tip]; net[tip] = 0; left.splice(k, 1); }
  return { got, give, flow, lit: R.map((r, i) => Math.min(r.need[h], r.sum[h]) + got[i] >= r.need[h] * .97) };
}
export function linkPage(el, R, onBack) {
  let links = [], from = -1, h = 20, msg = ''; const hours = L => R.map((_, i) => Array.from({ length: 24 }, (_, t) => balance(R, L, t).lit[i])), n = a => a.filter(Boolean).length, one = hours([]), alone = n(one.flat());
  const joined = (a, b) => { const s = new Set([a]); for (let k = 0; k < 4; k++) links.forEach(([p, q]) => { if (s.has(p)) s.add(q); if (s.has(q)) s.add(p); }); return s.has(b); };
  const kw = v => Math.round(v).toLocaleString();
  function paint() {
    const now = balance(R, links, h), L = hours(links), sum = n(L.flat());
    el.querySelector('#isle svg').innerHTML = links.map(([a, b], e) => { const f = now.flow[e], [p, q] = f < 0 ? [b, a] : [a, b]; return `<path data-e="${e}" class="${Math.abs(f) > 5 ? 'on' : ''}" d="M${AT[p][0] * 16} ${AT[p][1] * 9}L${AT[q][0] * 16} ${AT[q][1] * 9}"/>`; }).join('');
    el.querySelectorAll('.vil').forEach((b, i) => { const d = R[i].sum[h] - R[i].need[h]; b.className = 'vil' + (now.lit[i] ? ' lit' : '') + (from === i ? ' from' : ''); b.innerHTML = `<b>${R[i].name}</b><span>${now.got[i] > 5 ? `${kw(now.got[i])} kW 받는 중` : now.give[i] > 5 ? `${kw(now.give[i])} kW 보내는 중` : d >= 0 ? `${kw(d)} kW 남음` : `${kw(-d)} kW 모자람`}</span>`; });
    el.querySelector('#lh').textContent = hm(h); el.querySelector('#rows').innerHTML = R.map((r, i) => `<span>${r.name}${r.mine ? '' : '<small>본보기 시설</small>'}</span><div class="cells">${L[i].map((v, t) => `<i class="${v ? one[i][t] ? 'on' : 'got' : ''}${t === h ? ' at' : ''}"></i>`).join('')}</div><b>${n(L[i])}시간</b>`).join('');
    el.querySelector('#lmsg').textContent = msg || (!links.length ? `따로 있을 때 네 마을에 불이 켜진 시간은 모두 ${alone}시간이다. 마을 두 곳을 차례로 눌러 전선을 놓아 보자. 전선은 세 줄까지 놓을 수 있다.` : `전선 ${links.length}줄로 ${alone}시간이 ${sum}시간이 되었다.${sum === 96 ? ' 네 마을이 하루 내내 환하다.' : links.length < MAX ? ' 다음에는 언제나 남는 마을과 자주 모자라는 마을 가운데 어디를 이을까?' : ' 아직 꺼지는 시간에는 네 마을 전기를 다 합쳐도 모자란다. 전선을 두 줄만 쓴다면 어디를 이을까?'}`);
    el.querySelector('#undo').disabled = !links.length;
  }
  el.innerHTML = `<h2>어느 마을끼리 이으면 좋을까?</h2><div class="isle" id="isle"><svg viewBox="0 0 1600 900" preserveAspectRatio="none"></svg>${AT.map(([x, y], i) => `<button class="vil" data-i="${i}" style="left:${x}%;top:${y}%"></button>`).join('')}</div><label class="lhr"><b id="lh"></b><input type="range" min="0" max="23" value="${h}" id="lr" aria-label="시각"></label><p class="big" id="lmsg"></p><div class="link" id="rows"></div><p class="key"><i class="on"></i>제힘으로 켠 시간<i class="got"></i>이웃 전기로 켠 시간<i></i>꺼진 시간</p><p>마을마다 가장 힘든 하루가 같은 날 왔다고 치고, 저장소 없이 그 시각에 만든 전기만으로 견준다. 전선에서 잃는 전기는 셈하지 않았다.</p><p class="big">바람, 해, 물, 땅속 열이 모두 한꺼번에 쉬는 시간은 얼마나 될까? 우리가 사는 곳에는 어떤 힘이 있을까?</p><div class="btns"><button class="go" id="bk">섬 지도로 돌아가기</button><button class="ghost" id="undo">마지막 전선 거두기</button></div>`;
  el.querySelectorAll('.vil').forEach((b, i) => b.onclick = () => { msg = ''; if (from < 0) { from = i; msg = `${R[i].name}에서 어디로 전선을 놓을까?`; } else if (from === i) from = -1; else { const k = links.findIndex(l => l.includes(from) && l.includes(i)); if (k >= 0) links.splice(k, 1); else if (links.length >= MAX) msg = '전선이 다 떨어졌다. 이어 둔 두 마을을 다시 눌러 거둔 뒤 다른 곳에 놓아 보자.'; else if (joined(from, i)) msg = '두 마을은 다른 마을을 거쳐 이미 이어져 있다.'; else links.push([from, i]); from = -1; } paint(); });
  el.querySelector('#lr').oninput = e => { h = +e.target.value; paint(); }; el.querySelector('#undo').onclick = () => { links.pop(); from = -1; msg = ''; paint(); }; el.querySelector('#bk').onclick = onBack; paint();
}
