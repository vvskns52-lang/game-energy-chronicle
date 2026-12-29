// 마을마다 다른 배경 음악: 0 A.D.의 연주곡(Wildfire Games, CC BY-SA 3.0)을 줄이거나 소리 크기를 맞춰 쓴다. 출처는 audio/출처.md
import coast from './audio/coast.mp3'; import valley1 from './audio/valley1.mp3'; import valley2 from './audio/valley2.mp3'; import plain from './audio/plain.mp3'; import volcano from './audio/volcano.mp3'; import map from './audio/map.mp3'; import boss from './audio/boss.mp3';
export const LIST = { coast: [coast], valley: [valley1, valley2], plain: [plain], volcano: [volcano], map: [map], ...(MON ? { boss: [boss] } : {}) };
const bytes = u => { const b = atob(u.slice(u.indexOf(',') + 1)), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
export function makeMusic(ac, to, small) {
  const now = { vol: 1, full: 0, night: 0, storm: 0, duck: 0 }, out = ac.createGain(), tone = ac.createBiquadFilter(); out.gain.value = .5; tone.type = 'lowpass'; tone.frequency.value = 16000; out.connect(tone).connect(to);
  let name = '', turn = 0, cur = null, next = 0, n = 0, busy = false;
  // 지금 곡을 부드럽게 줄여 끈다
  const stop = () => { if (!cur) return; const { s, g } = cur, t = ac.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .35); s.stop(t + 2); cur = null; };
  // 휴대폰에서는 소리를 낮은 밀도로 풀어 메모리를 절반만 쓴다(한 곡 70MB → 36MB)
  async function start() {
    const my = turn, L = LIST[name]; busy = true; try { const b = await (small ? new OfflineAudioContext(2, 1, 24000) : ac).decodeAudioData(bytes(L[n++ % L.length])); if (my !== turn) return; const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime + .05; s.buffer = b; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 1.5); s.connect(g).connect(out); s.start(t); cur = { s, g }; next = t + b.duration + 5; } catch (e) { next = Infinity; } finally { if (my === turn) busy = false; }
  }
  return {
    now, get name() { return name; }, get on() { return !!cur; },
    // 곡을 바꾼다: 앞 곡이 줄어든 뒤 새 곡이 처음부터 나온다
    play(k) { if (k === name) return; stop(); name = k; turn++; n = 0; busy = false; next = ac.currentTime + .9; },
    // 곡이 끝나면 잠깐 쉬었다가 다음 곡을 튼다
    tick() { if (name && !busy && ac.currentTime >= next) start(); },
    // 태풍이 오거나 밤이 되면 먹먹해지고, 말할 때는 작아진다
    mix() { const t = ac.currentTime; out.gain.setTargetAtTime(.5 * now.vol * (now.duck ? .5 : 1) * (now.storm > .5 ? .7 : 1), t, .5); tone.frequency.setTargetAtTime(now.storm > .5 ? 1800 : now.night > .5 ? 6000 : 16000, t, .8); },
  };
}
