// 네 지역: 기후, 쓸 수 있는 시설, 사람들, 사흘 동안 일어나는 일. 숫자는 놀이에 맞게 정한 값이다.
const C1 = ['#d9cdb8', '#cdbba0', '#c9c6bd', '#d6c0a4'];
const win = (h, a, b, w = .8) => 1 / (1 + Math.exp(-(h - a) / w * 3)) * (1 - 1 / (1 + Math.exp(-(h - b) / w * 3)));
export const REGIONS = [
  { id: 'coast', name: '바람 곶', kind: '바닷가 마을', peak: 1750, money: 92, wind: [5.2, .42, .075, 13], wood: [.5, 17], sunEl: 55, haze: .8, walls: C1, roofs: ['#8a4b38', '#6e4238', '#4d5866', '#7c5540'], ring: true, spot: [-31, 23], start: [12.5, 62],
    path: [[14, 74], [9, 52], [3, 34], [2, 16], [0, 0], [13, -15], [25, -13], [32, -24], [40, -20], [45, -31], [51, -37]], shop: ['wind', 'solar', 'tidal', 'battery'],
    about: '바람이 많고 밀물과 썰물이 드나든다. 아침마다 바다 안개가 낀다.', grow: { id: 'school', name: '학교', add: h => 20 + 240 * win(h, 8, 17), text: '아이들이 돌아와 학교가 문을 열었다. 낮에 쓰는 전기가 늘어난다.' },
    days: [{ name: '맑은 날', text: '낮에는 바람이 약하고 밤에 세진다.', need: 21 }, { name: '학교 여는 날', text: '아침 안개가 짙고, 바람은 어제와 비슷하다.', cloud: .6, need: 21 }, { name: '태풍', text: '저녁부터 태풍이 지나간다. 높은 능선에는 초속 25미터가 넘는 바람이 분다.', cloud: .25, storm: [17.5, 23.5], need: 20 }],
    people: [
      { who: 'haenyeo', name: '순덕 할머니', at: [6.4, 34], say: ['내 평생 물질을 했지만 저 능선에는 모자 쓰고 못 올라가. 다 날아가거든.', '바다 쪽 곶을 봐. 물살이 하루에 네 번 세졌다가 네 번 멈춰. 달이 시키는 일이라 태풍이 와도 때를 안 어겨.'] },
      { who: 'fisher', name: '선장 태오', at: [-42, 8], say: ['부두 앞은 배가 드나드는 길이야. 거기 뭘 세우면 우리는 바다로 못 나가.', '물살은 곶 앞이 제일 빨라. 부두 앞은 잔잔하고.'] },
      { who: 'child', name: '하늘이', at: [-4, 6], walk: [5, 9], say: ['밤에 화장실 갈 때 불이 꺼져 있으면 무서워요.', '학교가 다시 열리면 좋겠어요. 컴퓨터도 켜고요!'] }] },
  { id: 'valley', name: '물의 골짜기', kind: '산골 마을', peak: 1350, money: 90, wind: [2.2, .14, .035, 9], wood: [.38, 46], sunEl: 50, haze: 1, walls: ['#cfc5b4', '#b9a88f', '#a99a86', '#c7b79c'], roofs: ['#3f4a55', '#4b4a4a', '#5a4238', '#39444a'], spot: [-13, 42], start: [6, 58],
    path: [[8, 80], [6, 52], [3, 30], [0, 0], [3, -20], [9, -37], [-12, -46], [-34, -52], [-14, -68], [2, -80], [9, -98]], ramp: [[9, -37, 7.5], [-12, -46, 15], [-34, -52, 25], [-14, -68, 25.5], [2, -80, 26], [9, -98, 27]], spur: [[-34, -52, 25], [-56, -57, 33]], shop: ['hydro', 'solar', 'wind', 'pumped'],
    about: '높은 산이 바람과 햇빛을 가린다. 눈 녹은 물이 일 년 내내 흐른다.', grow: { id: 'clinic', name: '병원', add: h => 230, text: '골짜기에 병원이 생겼다. 병원은 밤에도 전기를 쓴다.' },
    days: [{ name: '맑은 날', text: '해는 산 위로 늦게 뜨고 일찍 진다.', need: 21 }, { name: '병원 여는 날', text: '구름이 조금 낀다. 물은 평소만큼 흐른다.', cloud: .75, need: 21 }, { name: '가뭄', text: '한 달째 비가 오지 않았다. 냇물이 평소의 절반으로 줄었고, 하늘은 맑다.', flow: .5, need: 20 }],
    people: [
      { who: 'engineer', name: '기사 도윤', at: [9, -22], say: ['물은 많이 흐르는 것만으로는 모자라요. 높은 데서 떨어져야 힘이 세지죠.', '북쪽 산길로 올라가 보세요. 물소리가 커지는 곳이 두 군데 있어요.'] },
      { who: 'haenyeo', name: '약초 할머니', tint: { vest: '#5c6b43', shirt: '#d9c7a0', pants: '#6b4a3a' }, at: [-5, 7], walk: [4, 10], say: ['우리 마을은 겨울이면 해가 세 시에 져. 산 그림자가 마을을 덮거든.', '봄마다 산천어가 폭포 아래까지 올라와. 물길이 막히면 못 돌아와.'] },
      { who: 'child', name: '솔이', tint: { shirt: '#4d8a4a', pants: '#5a4a3c', hair: '#4a2c1a', boots: '#d9a13a' }, at: [4, 32], say: ['서쪽 산 중턱에 평평한 데가 있어요. 거기서 돌을 굴리면 한참 내려가요!'] }] },
  { id: 'plain', name: '해 뜨는 들판', kind: '들판 마을', peak: 1350, money: 88, wind: [3.4, .3, .05, 7.5], wood: [.56, 26], sunEl: 60, haze: 1, walls: ['#e0d2b4', '#d5c19a', '#cfc7b2', '#dcc7a2'], roofs: ['#a0583c', '#7f5a3a', '#8e6b45', '#6b5a4c'], spot: [-31, 23], start: [6, 60],
    path: [[8, 84], [7, 56], [4, 30], [0, 0], [6, -24], [16, -44], [24, -62], [28, -80]], shop: ['solar', 'biogas', 'wind', 'battery'],
    about: '하늘이 넓고 해가 오래 비친다. 논과 소 축사가 마을을 둘러싼다.', grow: { id: 'bus', name: '전기 버스 차고', add: h => 340 * (win(h, 20.5, 27) + win(h, -4, 3)), text: '전기 버스가 다니기 시작했다. 버스는 밤새 충전한다.' },
    days: [{ name: '맑은 날', text: '아침부터 저녁까지 해가 난다.', need: 21 }, { name: '버스 첫 운행', text: '맑다. 밤에 버스 세 대를 충전해야 한다.', need: 21 }, { name: '장마', text: '하루 종일 비가 온다. 햇빛은 맑은 날의 5분의 1이다.', cloud: .2, rain: 1, need: 18 }],
    people: [
      { who: 'farmer', name: '농부 만수', at: [5.5, 33], say: ['논에 그늘이 지면 벼가 안 여물어. 밥은 먹어야 할 것 아닌가.', '북쪽 길 끝에 돌밭이 있어. 십 년째 아무것도 못 심은 땅이지.'] },
      { who: 'haenyeo', name: '외양간 할머니', tint: { vest: '#a3533a', shirt: '#4c6f8f', pants: '#3f4a3c', hair: '#8b857e' }, at: [22, -25], say: ['섬 목장에서 소 삼천 마리 거름이 날마다 여기로 모여. 냄새가 고약해서 집 가까이는 못 둬.', '거름을 통에 넣고 덮어 두면 가스가 나와. 그걸로 불도 때고 밥도 지었지.'] },
      { who: 'child', name: '보리', tint: { shirt: '#e0a93a', pants: '#4a6478', boots: '#4f8a63' }, at: [-4, 6], walk: [5, 9], say: ['해가 지면 뭐로 불을 켜요? 해를 병에 담아 두면 안 돼요?'] }] },
  { id: 'volcano', name: '눈 덮인 화산', kind: '화산 마을', peak: 1900, money: 112, wind: [4.2, .3, .045, 9.5], wood: [.54, 24], sunEl: 24, haze: .8, walls: ['#8d5a45', '#4f6470', '#a08a62', '#71504a'], roofs: ['#dfe6ec', '#d3dde5', '#e6ebee', '#c9d5de'], snow: true, spot: [-31, 23], start: [6, 60],
    path: [[8, 82], [7, 54], [3, 30], [0, 0], [10, -18], [22, -26], [30, -46], [40, -62], [46, -78]], shop: ['geo', 'wind', 'solar', 'battery'],
    about: '겨울이 길고 해가 낮게 뜬다. 눈 밑 땅은 군데군데 뜨겁다.', grow: { id: 'green', name: '온실', add: h => 320 - 200 * win(h, 7.5, 16.5), text: '눈 속에 온실을 지었다. 추운 밤에 난방 전기를 더 쓴다.' },
    days: [{ name: '맑고 추운 날', text: '해가 아홉 시에 떠서 네 시에 진다.', need: 21 }, { name: '온실 여는 날', text: '구름이 많다. 바람은 보통이다.', cloud: .55, need: 21 }, { name: '한파', text: '기온이 영하 25도까지 떨어진다. 바람이 멎고, 집집마다 난방을 켠다.', cloud: .6, calm: .45, dem: 1.2, need: 20 }],
    people: [
      { who: 'scholar', name: '지질 연구원 유나', at: [7, -20], say: ['온통 눈밭인데 눈이 녹아 있는 곳이 있어요. 왜 그럴까요?', '땅속이 뜨거운 곳은 세 군데예요. 하나는 온천 바로 옆이고요.'] },
      { who: 'haenyeo', name: '온천 할머니', tint: { vest: '#6b4a7a', shirt: '#e6e0d2', pants: '#3b4656' }, at: [27, -24], say: ['이 온천물로 마을 사람들이 겨울을 나. 땅속 뜨거운 물을 옆에서 다 뽑아 쓰면 온천이 식어.'] },
      { who: 'child', name: '눈송이', tint: { shirt: '#c9505a', pants: '#3f4a63', socks: '#e8d9b0', boots: '#5a4a44' }, at: [-4, 6], walk: [5, 9], say: ['서쪽 눈밭에 김이 모락모락 나는 데가 있어요. 손을 대면 따뜻해요.'] }] },
];
export const TYPES = {
  wind: { name: '풍력 발전기', cost: 34, res: 'wind', col: '#8fd6ea', foot: 5 },
  solar: { name: '태양광 발전소', cost: 17, res: 'sun', col: '#ffcf4a', foot: 9 },
  hydro: { name: '소수력 발전소', cost: 26, res: 'water', col: '#5b9cf5', foot: 8 },
  tidal: { name: '조류 발전기', cost: 30, res: 'tide', col: '#3fc6a6', foot: 7 },
  geo: { name: '지열 발전소', cost: 46, res: 'heat', col: '#ff8257', foot: 10 },
  biogas: { name: '바이오가스 발전소', cost: 24, res: 'none', col: '#a6cf55', foot: 8 },
  battery: { name: '배터리 저장소', cost: 13, res: 'none', col: '#c9a2f5', foot: 5, store: true },
  pumped: { name: '양수 저장소', cost: 24, res: 'high', col: '#c9a2f5', foot: 10, store: true },
};
