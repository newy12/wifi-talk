// 공개용 값이다(브라우저에 그대로 내려간다). 보안은 Supabase 의 RLS 와 RPC 검증이 맡는다.
// 앱스토어 앱 안에서는 계좌로 후원받을 수 없어서 숨긴다
window.IN_APP = !!window.Capacitor?.isNativePlatform?.();
window.SITE = 'https://wifi-graffiti.wifi-graffiti.workers.dev';
window.STORE_ID = '6852682796';       // 앱스토어 앱 번호
window.CONTACT = 'newy12@naver.com';
window.DONATE = { bank: 'KB국민은행', number: '630901-04-116491', holder: '김영재' };
window.SUPABASE = { url: 'https://rwxfbdfjfpyzzqjxuvpn.supabase.co', key: 'sb_publishable_Cn5jLCiAWZtvyScaiEW9Eg__dt087gc' };
// 웹 배너(카카오 애드핏, 320x50). unit 을 비우면 꺼진다. 앱에서는 나오지 않는다. 주소에 ?ad 를 붙이면 자리만 보인다. 바꾸면 privacy.html 의 광고 설명도 맞춘다
window.AD = { unit: 'DAN-wvfbJV68KZ5X6mak', w: 320, h: 50 };
// 아이폰 앱의 보상형 광고(AdMob). 비워 두면 구글의 시험용 광고가 나온다. 스토어에 올리기 전에 꼭 채우고, Info.plist 의 GADApplicationIdentifier 도 함께 바꾼다
window.ADMOB = { revive: 'ca-app-pub-3492930999583965/5205061223', double: 'ca-app-pub-3492930999583965/3632747222' };
