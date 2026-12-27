// 공개용 값이다(브라우저에 그대로 내려간다). 보안은 Supabase 의 RLS 와 RPC 검증이 맡는다.
// 앱스토어 앱 안에서는 계좌로 후원받을 수 없어서 숨긴다
window.IN_APP = !!window.Capacitor?.isNativePlatform?.();
window.SITE = 'https://wifi-graffiti.wifi-graffiti.workers.dev';
window.CONTACT = 'newy12@naver.com';
window.DONATE = { bank: 'KB국민은행', number: '630901-04-116491', holder: '김영재' };
window.SUPABASE = { url: 'https://rwxfbdfjfpyzzqjxuvpn.supabase.co', key: 'sb_publishable_Cn5jLCiAWZtvyScaiEW9Eg__dt087gc' };
