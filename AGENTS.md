# 첫닭 (브라우저 생존 게임)

- 빌드 없는 순수 HTML/JS. `public/` 이 그대로 배포된다. 스크립트는 전역을 공유하며 순서가 중요하다: art → hero → audio → data → game → render → net → ui
- 밸런스 수치는 `public/data.js`. 바꾼 뒤에는 `npm test`
- `game.js` 는 화면(DOM, 캔버스)을 건드리지 않는다
- 기록은 `supabase/migrations/` 의 RPC(`game_join`, `game_progress`, `game_finish`, `game_board`, `game_stats`)로만 읽고 쓴다. 예전 담벼락 마이그레이션 파일은 운영 DB 이력과 맞아야 하므로 지우지 않는다
- `main` 에 푸시하면 자동 배포된다. DB 변경은 `npm run db:push` 로 따로 적용한다
