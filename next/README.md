# 에너지 크로니클 전면 개편 시안: 바람 언덕

기존 게임(저장소 루트)은 그대로 두고 새로 만드는 폴더입니다. `index.html`을 열면 인터넷 없이 실행됩니다.

- 다시 만들기: `npm install` → `pip install fonttools brotli` → `npm run build`
- `src/land.js` 땅 모양과 바람 계산(높고 트인 곳은 세고, 숲 뒤와 골짜기는 약함), 전력은 바람 세기의 세제곱
- `src/env.js` 하늘·빛·안개·바다, `src/flora.js` 풀·나무·바위, `src/build3d.js` 마을·발전기·주인공·전선
- `src/main.js` 놀이 흐름: 발전기 들기 → 세우기 → 불빛 확인 → 옮기기 → 폭풍에서 멈추기 → 결과
- `?q=low`를 붙이면 가벼운 화질. 느리면 화질을 스스로 낮춤
- 확인용: `?hold`로 열면 멈춘 채 시작하고 `__g.step(초)`, `__g.render()`로 한 걸음씩 진행
