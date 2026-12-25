// 배경음악. 음원 파일 없이 악기를 계산으로 만들고, 마을마다 지은 곡을 이어서 연주한다.
// 다섯 곡 모두 "솔-도-레-미"로 시작하는 같은 가락을 품고 있어 한 섬의 음악으로 이어진다.
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = s => SEMI[s[0]] + (s[1] === '#' ? 1 : 0) + 12 * (+s.at(-1) + 1), hz = m => 440 * 2 ** ((m - 69) / 12);
const CH = { '': [0, 4, 7], m: [0, 3, 7], s: [0, 5, 7] };
const chord = s => { const m = /^([A-G]#?)(m|s)?$/.exec(s), r = SEMI[m[1][0]] + (m[1][1] ? 1 : 0); return { r, t: CH[m[2] || ''].map(x => (r + x) % 12) }; };
const near = (pc, lo) => lo + ((pc - lo) % 12 + 12) % 12;
const tune = s => s.trim().split('|').map(b => { let at = 0; return b.trim().split(/\s+/).map(q => { const [n, l] = q.split(':'), o = { at, l: +l, m: n === 'r' ? 0 : midi(n) }; at += +l; return o; }); });

// n: 한 마디를 이루는 8분음표 수, e: 8분음표 하나의 길이(초)
export const SONGS = {
  // 섬 지도: 하프와 현, 플루트
  map: { n: 8, e: .34, acc: 'harp', pad: 'strings', lead: 'flute', lead2: 'bell', drum: 0,
    A: 'D A Bm G D A G A', B: 'G A F#m Bm G D Em A',
    a: 'A4:1 D5:1 E5:1 F#5:5|E5:3 C#5:3 A4:2|B4:1 D5:1 F#5:1 B5:5|A5:2 G5:2 D5:4|A4:1 D5:1 E5:1 F#5:3 A5:2|G5:2 E5:4 C#5:2|D5:2 B4:2 D5:4|E5:6 r:2',
    b: 'G5:3 F#5:1 D5:4|E5:3 F#5:1 A5:4|F#5:4 C#5:4|D5:6 r:2|B4:1 D5:1 G5:1 F#5:3 E5:2|F#5:3 D5:5|E5:2 G5:2 B5:4|A5:6 r:2' },
  // 바람 곶: 파도처럼 흔들리는 8분의 6박자 뱃노래. 기타와 손풍금, 피리
  coast: { n: 6, e: .315, acc: 'guitar', pad: 'reed', lead: 'whistle', lead2: 'reedLead', drum: 1,
    A: 'D D C G D Bm G A', B: 'G D Em Bm G D C D',
    a: 'A4:1 D5:1 E5:1 F#5:3|E5:1 F#5:1 E5:1 D5:2 A4:1|G4:1 C5:1 D5:1 E5:3|D5:2 B4:1 G4:3|A4:1 D5:1 E5:1 F#5:2 G5:1|F#5:2 E5:1 D5:2 B4:1|B4:1 D5:1 B4:1 G4:2 B4:1|A4:5 r:1',
    b: 'B4:1 D5:1 G5:1 G5:2 F#5:1|F#5:2 E5:1 D5:3|E5:1 F#5:1 G5:1 B5:2 G5:1|F#5:5 r:1|G5:2 F#5:1 E5:2 D5:1|F#5:2 D5:1 A4:3|C5:1 D5:1 E5:1 G5:2 E5:1|D5:5 r:1' },
  // 물의 골짜기: 물방울처럼 흐르는 4분의 3박자. 하프와 칼림바, 플루트
  valley: { n: 6, e: .36, acc: 'harp', pad: 'strings', lead: 'flute', lead2: 'kalimba', drum: 0, run: 1,
    A: 'G Em C D G Bm C D', B: 'Em C G D Am C D G',
    a: 'D5:2 G5:2 A5:2|B5:4 A5:2|G5:3 E5:3|D5:6|D5:2 G5:2 A5:2|B5:3 D6:3|C6:2 B5:2 G5:2|A5:5 r:1',
    b: 'G5:4 F#5:2|E5:4 G5:2|D5:3 B4:3|A4:5 r:1|C5:2 E5:2 A5:2|G5:4 E5:2|F#5:3 A5:3|G5:5 r:1' },
  // 해 뜨는 들판: 볕 좋은 날의 걸음. 기타와 마림바, 클라리넷
  plain: { n: 8, e: .285, acc: 'guitar', pad: 0, lead: 'clarinet', lead2: 'whistle', drum: 2, mallet: 1,
    A: 'C F C G Am F G C', B: 'F C G Am F C Dm G',
    a: 'G4:1 C5:1 D5:1 E5:2 D5:1 C5:2|A4:1 C5:1 D5:1 C5:3 r:2|G4:1 C5:1 D5:1 E5:2 G5:1 E5:2|D5:6 r:2|E5:1 E5:1 D5:1 C5:2 D5:1 E5:2|C5:1 A4:2 C5:1 A4:4|B4:1 D5:1 G5:1 F5:2 D5:1 B4:2|C5:6 r:2',
    b: 'A5:2 G5:1 F5:2 E5:1 F5:2|G5:3 E5:5|D5:1 E5:1 F5:1 E5:2 D5:1 B4:2|C5:6 r:2|A4:1 C5:1 F5:1 E5:2 C5:1 A4:2|G4:2 C5:2 E5:4|F5:2 E5:2 D5:2 A4:2|D5:6 r:2' },
  // 눈 덮인 화산: 느리고 넓은 단조. 낮은 현과 종소리
  volcano: { n: 8, e: .46, acc: 'sparse', pad: 'strings', lead: 'bell', lead2: 'cello', drum: 0, low: 1,
    A: 'Am F C G Am F Em Am', B: 'F G Em Am F C G Em',
    a: 'E5:1 A5:1 B5:1 C6:5|B5:2 A5:6|G5:1 C6:1 D6:1 E6:5|D6:3 B5:5|E5:1 A5:1 B5:1 C6:3 B5:2|A5:3 F5:3 r:2|G5:2 B5:2 G5:4|A5:6 r:2',
    b: 'C6:4 A5:4|B5:3 D6:5|B5:2 G5:2 E5:4|A5:6 r:2|F5:2 A5:2 C6:4|E6:3 C6:5|D6:2 B5:2 G5:4|B5:6 r:2' },
};
for (const k in SONGS) { const s = SONGS[k]; for (const p of ['A', 'B']) s[p] = s[p].split(' ').map(chord); for (const p of ['a', 'b']) s[p] = tune(s[p]); }
// 한 바퀴: 전주 2마디, 가락, 가락 2, 쉬어 가기, 다른 악기로 가락, 함께
const FORM = [['A', 0, 2], ['A', 1, 8], ['B', 1, 8], ['A', 0, 4], ['A', 2, 8], ['B', 3, 8]];

export function makeMusic(ac, dest) {
  let out, tone, wet, BUS, live = new Set(); const sr = ac.sampleRate, rnd = (a, b) => a + Math.random() * (b - a), now = { vol: 1, full: 0, night: 0, storm: 0, duck: 0 };
  // 곡이 바뀌면 앞 곡의 소리 길을 통째로 닫고 새 길을 낸다. 같은 길을 쓰면 앞 곡의 여운이 새 곡에 겹친다
  function open() { out = ac.createGain(); tone = ac.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 9000; tone.Q.value = .3; out.gain.value = 0; tone.connect(out).connect(dest); wet = ac.createGain(); wet.gain.value = .26; const rev = ac.createConvolver(); rev.buffer = ir; wet.connect(rev).connect(tone); BUS = {}; }
  function close() { if (!out) return; const o = out, t = ac.currentTime, L = live; live = new Set(); o.gain.cancelScheduledValues(t); o.gain.setValueAtTime(o.gain.value, t); o.gain.linearRampToValueAtTime(0, t + .35); L.forEach(n => { try { n.stop(t + .4); } catch (e) { } }); if (ac.state === 'running') setTimeout(() => o.disconnect(), 600); else o.disconnect(); out = null; }
  const keep = n => { live.add(n); n.onended = () => live.delete(n); return n; };
  // 방 울림
  const ir = ac.createBuffer(2, sr * 1.6, sr); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; l += ((Math.random() * 2 - 1) - l) * (.55 * Math.exp(-t * 1.6) + .08); d[i] = t < .012 ? 0 : l * Math.exp(-t * 4.2); } } 
  const cache = {}, noise = ac.createBuffer(1, sr, sr); { const d = noise.getChannelData(0); for (let i = 0; i < sr; i++) d[i] = Math.random() * 2 - 1; }
  // 뜯는 줄(카플러스-스트롱)
  function string(m, bright, life) {
    const L = Math.floor(sr * life), b = ac.createBuffer(1, L, sr), y = b.getChannelData(0), f = hz(m), P = sr / f - .5, N = Math.floor(P), fr = P - N, ex = new Float32Array(N + 2), dl = new Float32Array(N + 2); let l = 0, w = 0; for (let i = 0; i < N; i++) { l += ((Math.random() * 2 - 1) - l) * bright; ex[i] = l; } const pk = Math.max(2, Math.floor(N * .19)); for (let i = 0; i < N; i++) dl[i] = ex[i] - ex[(i - pk + N) % N];
    const M = N + 2, g = .001 ** (1 / (f * life * .9)); let p1 = 0; for (let i = 0; i < L; i++) { let v; if (i < N) v = dl[i]; else { const a = y[i - N], q = i > N ? y[i - N - 1] : 0; const x = a * (1 - fr) + q * fr; v = g * .5 * (x + p1); p1 = x; } y[i] = v; }
    let mx = 0; for (let i = 0; i < L; i++) mx = Math.max(mx, Math.abs(y[i])); for (let i = 0; i < L; i++) y[i] = y[i] / mx * Math.min(1, i / 40) * Math.min(1, (L - i) / (sr * .15)); return b;
  }
  // 두드리는 음판: [배음 비율, 크기, 여운]
  function plate(m, parts, life) { const L = Math.floor(sr * life), b = ac.createBuffer(1, L, sr), y = b.getChannelData(0), f = hz(m); for (const [r, a, d] of parts) { if (f * r > sr * .42) continue; const w = 2 * Math.PI * f * r / sr; for (let i = 0; i < L; i++) y[i] += Math.sin(w * i) * a * Math.exp(-i / sr / d); } for (let i = 0; i < L; i++) y[i] *= Math.min(1, i / 60) * Math.min(1, (L - i) / (sr * .1)); return b; }
  const SAMP = { harp: m => string(m, .55, 3.2), guitar: m => string(m, .34, 2.2), marimba: m => plate(m, [[1, .8, .32], [3.93, .18, .07], [9.2, .05, .03]], 1.1), kalimba: m => plate(m, [[1, .8, .7], [5.4, .1, .09], [2, .1, .3]], 1.8), bell: m => plate(m, [[1, .6, 1.5], [2, .2, .9], [3.01, .12, .5], [5.4, .08, .22], [8.1, .03, .1]], 3.4) };
  const send = (n, pan, w) => { const p = ac.createStereoPanner(); p.pan.value = pan; n.connect(p); p.connect(tone); const s = ac.createGain(); s.gain.value = w; p.connect(s).connect(wet); };
  // 악기마다 자리와 울림을 한 번만 만든다
  const bus = (k, pan, w, lp) => BUS[k] ??= (() => { const g = ac.createGain(); if (lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = .4; g.connect(f); send(f, pan, w); } else send(g, pan, w); return g; })();
  function hit(k, m, t, v, pan = 0, w = .35, off = 0) { const b = cache[k + m] ??= SAMP[k](m), s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = 1 + rnd(-.0012, .0012); g.gain.setValueAtTime(v, t); s.connect(g).connect(bus(k, pan, w)); keep(s).start(t); if (off) { const q = Math.max(t + .12, off); g.gain.setTargetAtTime(0, q, .09); s.stop(q + .6); } }
  const WAVE = {}, wave = (k, h) => WAVE[k] ??= ac.createPeriodicWave(new Float32Array(h.length + 1), Float32Array.from([0, ...h]));
  // 부는 악기와 켜는 악기: [배음, 시작, 끝, 떨림 빠르기, 떨림 폭(센트), 숨소리, 두 번째 소리의 어긋남, 크기, 저역 통과]
  const SUS = {
    flute: [[1, .32, .13, .05, .02], .07, .16, 5.1, 13, .05, 0, .17, 5200], whistle: [[1, .2, .16, .05], .035, .09, 5.6, 10, .035, 0, .13, 6500], clarinet: [[1, .06, .5, .05, .24, .04, .1, .02, .05], .04, .1, 4.8, 6, .012, 0, .12, 3200],
    reedLead: [[1, .6, .5, .35, .28, .2, .15, .1, .08], .06, .1, 5, 3, 0, 9, .05, 2600], reed: [[1, .55, .4, .28, .2, .14, .1], .12, .16, 4, 2, 0, 6, .017, 1600],
    strings: [[1, .5, .34, .25, .2, .16, .13, .11, .1, .08], .4, .38, 5, 6, 0, 5, .022, 1200], cello: [[1, .62, .42, .3, .22, .16, .12, .08], .12, .2, 5.2, 12, 0, 3, .06, 1500] };
  function blow(k, m, t, l, v = 1, pan = 0) {
    const [h, at, re, vr, vd, br, det, vol, lp] = SUS[k], g = ac.createGain(), e = t + l; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + Math.min(at, l * .5)); g.gain.setTargetAtTime(vol * v * .82, t + at, .4); g.gain.setTargetAtTime(0, e, re / 3.2); const to = bus(k, pan, .55, lp); g.connect(to); const end = e + re * 2.2;
    const lfo = ac.createOscillator(), ld = ac.createGain(); lfo.frequency.value = vr * rnd(.95, 1.05); ld.gain.setValueAtTime(0, t); ld.gain.linearRampToValueAtTime(0, t + .18); ld.gain.linearRampToValueAtTime(vd, t + .6); lfo.connect(ld); keep(lfo).start(t); lfo.stop(end);
    for (const d of det ? [-det, det] : [0]) { const o = ac.createOscillator(); o.setPeriodicWave(wave(k, h)); o.frequency.value = hz(m); o.detune.value = d + rnd(-2, 2); ld.connect(o.detune); o.connect(g); keep(o).start(t); o.stop(end); }
    if (br) { const n = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain(); n.buffer = noise; n.loop = true; f.type = 'bandpass'; f.frequency.value = Math.min(9000, hz(m) * 2.4); f.Q.value = 1.1; a.gain.setValueAtTime(br * 9, t); a.gain.setTargetAtTime(br * 3, t + .04, .06); n.connect(f).connect(a).connect(g); keep(n).start(t, rnd(0, .8)); n.stop(end); }
  }
  function drum(t, v, f = 82) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f * 1.7, t); o.frequency.exponentialRampToValueAtTime(f, t + .06); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0004, t + .42); o.connect(g).connect(bus('drum', 0, .3)); keep(o).start(t); o.stop(t + .45); }
  function shake(t, v) { const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noise; f.type = 'highpass'; f.frequency.value = 5200; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .018); g.gain.exponentialRampToValueAtTime(.0003, t + .085); n.connect(f).connect(g).connect(bus('shake', .3, .15)); n.start(t, rnd(0, .8), .1); }

  let song = null, name = '', T = 0, sec = 0, bar = 0;
  function playBar(s, t) {
    const [p, who, len] = FORM[sec], c = s[p][bar], e = s.e, n = s.n, hu = () => rnd(-.008, .008) + .01, storm = now.storm > .5, night = now.night > .5, bass = near(c.r, 38), mid = c.t.map(x => near(x, 50)).sort((a, b) => a - b), up = c.t.map(x => near(x, 62)).sort((a, b) => a - b), full = now.full, end = t + n * e, V = i => (i === 0 ? 1 : i % (n === 6 ? 3 : 4) === 0 ? .85 : .62) * rnd(.86, 1.06);
    if (storm) { blow('cello', bass, t, n * e, 1.1); blow('strings', mid[0], t, n * e, 1.3, -.3); for (let i = 0; i < n; i++) drum(t + i * e + hu(), i % (n / 2) ? .1 : .3, 62); return; }
    // 반주
    if (s.acc === 'harp') { const seq = s.run ? [bass, mid[1], up[0], up[2], up[1], mid[2]] : [bass, mid[0], mid[1], mid[2], up[0], up[1], up[0], mid[2]]; seq.forEach((m, i) => hit('harp', m, t + i * e + hu(), .2 * V(i), -.25, .4, end)); if (s.run && (full || bar % 2)) [up[2] + 12, up[0] + 12, up[1] + 12].forEach((m, i) => Math.random() < .75 && hit('kalimba', m, t + (i * 2 + 1) * e + hu(), .055 * rnd(.7, 1), .4, .6)); }
    if (s.acc === 'guitar') { if (n === 6) [bass, mid[1], mid[2], mid[0], up[0], mid[2]].forEach((m, i) => hit('guitar', m, t + i * e + hu(), .24 * V(i), -.3, .22, end)); else { hit('guitar', bass, t + hu(), .28, -.1, .2, t + 4 * e); hit('guitar', near(c.t[2], 40), t + 4 * e + hu(), .22, -.1, .2, end); for (const i of [2, 3, 5, 6, 7]) if (i !== 5 || bar % 2) [...mid, up[0]].forEach((m, k) => hit('guitar', m, t + i * e + (i % 2 ? .03 - k * .009 : k * .011) + hu(), .085 * (i === 2 || i === 6 ? 1.15 : .8) * rnd(.85, 1.1), -.3, .22, t + (i + 1) * e)); } }
    if (s.acc === 'sparse') { hit('harp', bass + 12, t + hu(), .16, -.25, .6, end); hit('harp', mid[2], t + 2 * e + hu(), .1, -.25, .6, end); hit('harp', up[1], t + 5 * e + hu(), .1, -.25, .6, end); if (full) hit('bell', up[bar % 3] + 12, t + 6 * e + hu(), .035, .45, .9); }
    if (s.low) blow('cello', bass, t, n * e * .98, .55, .2);
    if (s.mallet && (who || full)) [0, 3, 6].forEach((i, k) => hit('marimba', up[(k + bar) % 3], t + i * e + hu(), .13 * rnd(.85, 1.05), .35, .25));
    if (s.pad) mid.forEach((m, i) => blow(s.pad, m + (s.pad === 'reed' ? 12 : i ? 0 : 12), t, n * e, who ? .85 : 1.1, [-.35, .1, .35][i]));
    // 하루를 넘겨 불이 돌아오면 북과 흔들개가 더해진다
    if (s.drum && full && !night) { if (n === 6) { drum(t + hu(), .2); drum(t + 3 * e + hu(), .11, 104); drum(t + 5 * e + hu(), .07, 118); } else { drum(t + hu(), .19); drum(t + 4 * e + hu(), .13, 100); for (let i = 0; i < 8; i++) shake(t + i * e + hu(), i % 2 ? .035 : .018); } }
    // 가락
    if (who) for (const q of s[p.toLowerCase()][bar]) if (q.m) { const at = t + q.at * e + rnd(0, .014), l = q.l * e * .94, one = (k, v, pan) => { if (SAMP[k]) hit(k, q.m + (k === 'kalimba' ? 0 : 0), at, (k === 'bell' ? .13 : .2) * v * rnd(.88, 1.05), pan, .6, at + l + .12); else { const low = k === 'cello' ? 12 : 0; if (s.drum && q.l >= 2 && k === 'whistle' && Math.random() < .45) { blow(k, q.m + 2, at, .055, .6, pan); blow(k, q.m, at + .06, l - .06, v * rnd(.9, 1.04), pan); } else blow(k, q.m - low, at, l, v * rnd(.9, 1.04), pan); } }; if (night) one('bell', .75, .1); else if (who === 1) one(s.lead, 1, .08); else if (who === 2) one(s.lead2, 1, -.1); else one(s.lead, 1, .08); }
  }
  return {
    now, get name() { return name; },
    // 곡을 바꾼다: 앞 곡을 줄이고 새 곡을 처음부터
play(k, wait = .5) { if (k === name) return; name = k; song = null; close(); if (!k) return; open(); T = -wait; song = SONGS[k]; sec = 0; bar = 0; },
    // 앞으로 a초 안에 시작할 마디를 예약한다
    tick(a = .5) { const t = ac.currentTime; if (!song) return; if (T <= 0) T = t - T; if (T < t - .05) T = t + .08; while (T < t + a) { playBar(song, T); T += song.n * song.e; if (++bar >= FORM[sec][2]) { bar = 0; sec = sec === FORM.length - 1 ? 1 : sec + 1; } } },
    mix() { if (!song || !out || T <= 0) return; const t = ac.currentTime; out.gain.setTargetAtTime(now.vol * (song.low ? 1.45 : 1) * (now.duck ? .45 : 1) * (now.storm > .5 ? .8 : 1), t, .5); tone.frequency.setTargetAtTime(now.storm > .5 ? 1500 : now.night > .5 ? 4200 : 9000, t, .8); },
  };
}
