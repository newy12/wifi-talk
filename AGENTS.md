# 첫닭 (브라우저 생존 게임)

- 빌드 없는 순수 HTML/JS. `public/` 이 그대로 배포된다. 스크립트는 전역을 공유하며 순서가 중요하다: art → hero → audio → data → game → render → net → app → ui
- 밸런스 수치는 `public/data.js`. 바꾼 뒤에는 `npm test`
- `game.js` 는 화면(DOM, 캔버스)을 건드리지 않는다
- 기록은 `supabase/migrations/` 의 RPC(`game_join`, `game_progress`, `game_finish`, `game_board`, `game_stats`, `game_report`, `game_unreport`, `game_forget`)로만 읽고 쓴다. 예전 담벼락 마이그레이션 파일은 운영 DB 이력과 맞아야 하므로 지우지 않는다
- `main` 에 푸시하면 자동 배포된다. DB 변경은 `npm run db:push` 로 따로 적용한다
- 신고된 이름은 `private.game_reports` 에 쌓인다. 관리자가 SQL 편집기에서 `select private.game_hide_name('이름')` 으로 바꾼다
- iOS 앱은 `ios/` 에 있다. `public/` 을 고친 뒤 `npm run ios:sync` 로 앱에 복사한다. 앱에서만 하는 일(저장 이중 보관, 진동)은 `public/app.js`
- 앱(Capacitor) 안에서는 `IN_APP` 이 true 이고 후원 계좌를 숨긴다. 저장하는 정보가 바뀌면 `public/privacy.html` 도 고친다
- 글꼴은 `public/fonts/` 에 나눠 담았다. 게임 문구에 쓰인 글자는 작은 파일에, 나머지 한글은 `-rest` 파일에 있어 새 글자를 써도 깨지지 않는다
- 안드로이드 앱은 `android/` 에 있다. `npm run android:apk` 는 시험용(.dev), `npm run android:bundle` 은 스토어용이다. 뒤로 가기, 전체 화면, 시작 그림은 `MainActivity.java`, 게임 쪽 처리는 `public/app.js` 의 `onBack`. 업로드 키는 저장소 밖에 둔다
- 광고: 웹은 카카오 배너(`config.js` 의 `AD`), 아이폰 앱은 보상형 애드몹(`ADMOB`, `public/app.js` 의 `Ads`)이다. 광고 단위 ID 를 비우면 시험용 광고가 나오므로 스토어에 올리기 전에 `ADMOB` 과 `Info.plist` 의 `GADApplicationIdentifier` 를 확인한다. 안드로이드에는 플러그인을 넣지 않는다(`capacitor.config.json`)
- 아이폰 앱은 켤 때 앱스토어 버전을 확인해 새 버전을 알린다(`public/ui.js` 의 `nudge`). 새 버전을 낼 때 `package.json` 의 `version` 과 Xcode 의 `MARKETING_VERSION` 을 함께 올린다
- 스크립트끼리 전역 이름이 겹치면 게임이 켜지지 않는다. 새 전역 함수를 만들면 `npm test` 가 잡아 준다
- 저승 계약(`data.js` 의 `PACTS`)은 이득과 대가가 한 쌍이다. 수치를 바꾸면 `g`, `p` 문구도 함께 고친다
