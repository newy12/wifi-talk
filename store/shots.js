// 앱스토어 스크린샷을 만든다. public/ 을 8123 포트로 띄운 뒤 Playwright 로 실행한다.
//   python3 -m http.server 8123 -d public
// 기록 서버는 막아 두므로 운영 DB 에 아무것도 남지 않는다. 결과는 1320 x 2868 (6.9인치)
async (page) => {
  const OUT = '/Users/kimyoungjae/Desktop/wifi-talk/store/screenshots/', URL = 'http://localhost:8123/';
  const SHOTS = [
    ['1-night', '첫닭이 울 때까지\n12분을 버텨라', ['mudang', 'field', 365, 'crowd']],
    ['2-boss', '밤의 끝에서\n두목이 기다린다', ['geomgaek', 'hell', 663, 'play']],
    ['3-levelup', '무기와 장신구를 골라\n나만의 조합으로', ['hunter', 'snow', 200, 'level']],
    ['4-awaken', '짝을 맞추면\n무기가 각성한다', ['seonbi', 'bamboo', 420, 'evo']],
    ['5-heroes', '기술이 저마다 다른\n여섯 캐릭터', ['mudang', 'field', 0, 'home']],
    ['6-maps', '들판에서 저승길까지\n네 곳의 밤', ['mudang', 'field', 0, 'maps']]
  ];
  const browser = page.context().browser(), log = [];
  const shoot = async ([file, title, [ch, map, until, scene]]) => {
    const cx = await browser.newContext({ viewport: { width: 440, height: 956 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'ko-KR' });
    await cx.route(/supabase\.co/, r => r.abort());
    await cx.addInitScript(() => {
      window.Capacitor = { isNativePlatform: () => true, nativePromise: async () => ({ value: null }) };
      localStorage.setItem('firstrooster.v1', JSON.stringify({ name: '달빛나그네', seen: 1, free4: 1, coins: 340, chars: ['mudang', 'geomgaek', 'duri'], opt: { snd: false, mus: false } }));
    });
    const p = await cx.newPage(); p.on('pageerror', e => log.push(file + ': ' + e.message));
    await p.goto(URL); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
    const info = await p.evaluate(([ch, map, until, scene]) => {
      quality = 1.5; fixedQ = true; resize();
      if (scene === 'home') { save.sel = ch; home(); return 'home'; }
      if (scene === 'maps') { maps(); return 'maps'; }
      save.sel = ch; save.map = map; newRun(ch, map); G.name = save.name; gearKey = '';
      document.querySelector('#skill img').src = ICON['sk_' + ch]; document.querySelector('#hud').hidden = false; show('', false);
      const evoAt = () => G.wep.some(canEvo);
      // 실제 규칙으로 그 시각까지 돌린다. 무기 짝을 먼저 고른다
      const want = c => scene === 'crowd' && /^(salt|drum|fire)$/.test(c.id) ? 0 : c.k === 'w' && c.up ? 5 : c.k === 'p' && G.wep.some(w => WEAPONS[w.id].p === c.id) ? 6 - (G.pas[c.id] || 0) * 2 : c.k === 'w' ? 3 : 1;
      for (let i = 0; i < 60 * 800; i++) {
        G.p.hp = Math.max(G.p.hp, G.s.hp * .8); G.state = 'play';
        const a = i / 150; input.x = Math.cos(a); input.y = Math.sin(a * 2.3);
        if (G.t > 30 && G.p.sk <= 0 && G.t < until - 3) skill();
        update(1 / 60);
        if (scene === 'evo' && G.t > 150 && evoAt()) break;
        while (G.chests.length) openChest(G.chests.shift());
        if (scene === 'level' && G.t > until && G.pend > 0) break;
        while (G.pend > 0) { take(choices().sort((x, y) => want(y) - want(x))[0]); G.pend--; }
        if (scene === 'play' && G.t > until) break;
        if (scene === 'crowd' && G.t > until) {          // 주인공이 보이면서 요괴가 화면에 알맞게 찬 순간
          const near = G.en.map(e => [Math.abs(e.x - G.p.x), Math.abs(e.y - G.p.y)]), seen = near.filter(([x, y]) => x < VIEW.w * .45 && y < VIEW.h * .4).length;
          if (seen > 34 && !near.some(([x, y]) => Math.hypot(x, y) < 70) || G.t > 700) break;
        }
      }
      G.flash = 0; G.shake = 0; document.querySelector('#toast').style.display = 'none';
      if (scene === 'level') levelUp(); else if (scene === 'evo') { G.chests = [1]; chest(); } else G.state = 'pause';
      hud(); return { t: G.t, lv: G.lv, kills: G.kills, en: G.en.length, wep: G.wep.map(w => w.id + w.lv + (w.evo ? 'e' : '')) };
    }, [ch, map, until, scene]);
    await p.waitForTimeout(700);
    const raw = (await p.screenshot({ type: 'png' })).toString('base64');
    // 문구를 얹어 한 장으로 만든다
    const f = await cx.newPage(); await f.goto(URL + 'privacy.html');
    await f.setContent(`<link rel="stylesheet" href="/fonts/fonts.css"><style>*{margin:0;box-sizing:border-box}body{width:440px;height:956px;overflow:hidden;background:linear-gradient(#17102c,#3b2560 55%,#7a3f5c);text-align:center}
      h1{font:400 50px/1.08 "East Sea Dokdo";color:#ffd968;white-space:pre-line;height:176px;display:grid;place-items:center;padding-top:18px;text-shadow:0 3px 0 #17111f}
      img{display:block;width:352px;height:765px;margin:0 auto;border-radius:16px;border:5px solid #17111f;box-shadow:0 0 0 2px #ffd96866,0 14px 40px #0008}</style><h1>${title}</h1><img src="data:image/png;base64,${raw}">`);
    await f.evaluate(() => document.fonts.load('400 50px "East Sea Dokdo"', document.querySelector('h1').textContent)); await f.waitForTimeout(400);
    await f.screenshot({ path: OUT + file + '.jpg', type: 'jpeg', quality: 94 }); await cx.close(); return [file, info];
  };
  const res = []; for (let i = 0; i < SHOTS.length; i += 3) res.push(...await Promise.all(SHOTS.slice(i, i + 3).map(shoot)));
  return { res, log };
}
