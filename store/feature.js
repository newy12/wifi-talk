// 구글 플레이 배너(1024 x 500)를 만든다. shots.js 와 같은 방법으로 Playwright 로 실행한다
async (page) => {
  const OUT = '/Users/kimyoungjae/Desktop/wifi-talk/store/android/', log = [];
  const cx = await page.context().browser().newContext({ viewport: { width: 1024, height: 500 }, locale: 'ko-KR' });
  await cx.route(/supabase\.co/, r => r.abort());
  const p = await cx.newPage(); p.on('pageerror', e => log.push(e.message));
  await p.goto('http://localhost:8123/'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  await p.evaluate(() => {
    quality = 2; fixedQ = true; resize(); titleHz = innerHeight * .72; scene = null; ov.style.display = 'none';
    const d = document.createElement('div'); d.innerHTML = '<b>첫닭: 귀신의 밤</b><br><span>첫닭이 울 때까지 12분을 버텨라</span>';
    d.style.cssText = 'position:fixed;left:0;right:0;top:14px;text-align:center;z-index:99';
    d.children[0].style.cssText = 'font:400 92px/1 "East Sea Dokdo";color:#fff3d0;text-shadow:0 5px 0 #17111f,0 0 18px #17111f';
    d.children[2].style.cssText = 'display:inline-block;margin-top:6px;padding:3px 16px;border-radius:8px;background:#17111fcc;color:#ffd968;font-size:24px';
    document.body.append(d);
  });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: OUT + 'feature-1024x500.jpg', type: 'jpeg', quality: 95 }); await cx.close(); return log;
}
