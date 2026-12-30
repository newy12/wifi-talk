// 화면 없이 게임 규칙만 돌려 본다: 오류 없이 진행되고, 난이도가 오르고, 새벽이 오는지.
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import { Worker } from 'node:worker_threads';
import assert from 'node:assert/strict';
const src = ['data', 'game'].map(f => readFileSync(new URL(`../public/${f}.js`, import.meta.url), 'utf8')).join('\n');
const run = `const TAU = Math.PI * 2, INK = '', Snd = { play() {} };\n${src}
;(ch, immortal, map) => { newRun(ch, map); let peak = 0;
  for (let i = 0; i < 60 * 730 && !['over', 'win'].includes(G.state); i++) {
    input.x = Math.cos(i / 80); input.y = Math.sin(i / 80); if (immortal) G.p.hp = 1e6; update(1 / 60); peak = Math.max(peak, G.en.length);
    while (G.chests.length) openChest(G.chests.shift()); while (G.pend > 0) { take(choices()[0]); G.pend--; }
    if (!Number.isFinite(G.p.x + G.p.hp + G.xp)) throw new Error('NaN at ' + G.t);
  } return { state: G.state, t: G.t, kills: G.kills, lv: G.lv, peak }; }`;
// 무기마다 1단계와 각성 상태에서 실제로 피해를 주는지, 기술이 듣는지
const one = vm.runInNewContext(run.replace(/;\(ch, immortal, map\)[\s\S]*$/, '') + `
;() => { const r = {}; for (const id in WEAPONS) for (const evo of [0, 1]) { newRun('mudang'); G.t = 300; G.ev = 99; G.wep = [{ id, lv: evo ? 6 : 1, evo, t: .1, a: 0 }]; for (let i = 0; i < 40; i++) foe('gangsi', 60 + i * 6, (i % 7 - 3) * 30); for (let i = 0; i < 600; i++) { G.p.hp = 100; input.x = Math.cos(i / 60); input.y = Math.sin(i / 60); update(1 / 60); } r[id + evo] = Math.round(G.by[id] || 0); }
  for (const ch in SKILLS) { newRun(ch); G.wep = []; for (let i = 0; i < 12; i++) foe('gangsi', 40 + i * 12, 0); skill(); for (let i = 0; i < 30; i++) update(1 / 60); r[ch] = Math.round(G.by.skill || 0); if (skill()) throw new Error('재사용 대기 무시'); } return r; }`, { Math, console })();
console.log(one); for (const k in one) assert.ok(one[k] > 0, k + ' 피해 없음');
// 전용 보물은 그 캐릭터에게만 나온다
vm.runInNewContext(run.replace(/;\(ch, immortal, map\)[\s\S]*$/, '') + `
;() => { for (const ch in CHARS) { newRun(ch); const t = pool().filter(c => PASSIVES[c.id]?.ch).map(c => c.id); if (t.join() !== 't_' + ch) throw new Error(ch + ' 보물: ' + t); } }`, { Math, console })();
// 다 키운 뒤에는 끝없는 강화가 나오고, 벼리기는 고른 무기의 피해를 올린다
vm.runInNewContext(run.replace(/;\(ch, immortal, map\)[\s\S]*$/, '') + `
;() => { newRun('mudang'); while (pool().length) take(pool()[0]); const d = G.s.dmg, c = choices(); if (c.map(x => x.id).join() !== 'might,reach,vigor,cake') throw new Error('끝없는 강화: ' + c.map(x => x.id));
  for (let i = 0; i < 10; i++) { take(c[0]); take(c[1]); } if (Math.abs(G.s.dmg - d - .6) > 1e-9 || choices().some(x => x.id === 'reach')) throw new Error('강화가 쌓이지 않거나 한도를 넘는다');
  const w = G.wep[0], b = wst(w).dmg; take({ k: 'f', id: w.id }); if (Math.abs(wst(w).dmg / b - 1.25) > 1e-9) throw new Error('벼리기');
  const boss = on => { G.endless = on; G.items = []; const e = foe('dokkaebi', 0, 0); die(e); return !!G.items.find(i => i.k === 'chest').forge; }; if (boss(false) || !boss(true)) throw new Error('벼리기는 끝없는 밤의 두목만 준다');
  newRun('mudang'); if (G.forge || Object.keys(G.boon).length) throw new Error('다음 판에 강화가 남는다'); }`, { Math, console })();
// 새 도구: 허수아비, 저승 명부, 여우구슬, 금방망이
vm.runInNewContext(run.replace(/;\(ch, immortal, map\)[\s\S]*$/, '') + `
;() => { const set = () => { newRun('mudang'); G.wep = []; G.ev = 99; G.spawn = -999; G.potT = 999; input.x = input.y = 0; }, use = k => { G.items.push({ k, x: G.p.x, y: G.p.y, t: 0 }); pickups(1 / 60); }, run = s => { for (let i = 0; i < s * 60; i++) { G.p.hp = 100; update(1 / 60); } }, ok = (v, m) => { if (!v) throw new Error(m); };
  set(); let e = foe('gangsi', 200, 0), b = foe('dokkaebi', 220, 0); const h = e.hp, bh = b.hp; use('ledger'); ok(Math.abs(e.hp - h / 2) < 1e-6 && b.hp > bh * .9, '저승 명부');
  set(); use('doll'); G.p.x = 500; e = foe('gangsi', 260, 0); run(4); ok(e.x < 180, '허수아비를 쫓지 않는다'); run(2.2); ok(!G.doll && G.by.doll > 0, '허수아비가 터지지 않는다');
  set(); use('orb'); for (let i = 0; i < 6; i++) foe('gangsi', 300 + i * 12, 0); die(G.en[0]); run(.1); ok(G.by.orb > 0, '여우구슬'); G.orb = 0; G.pops = []; const n = G.en.length; if (n) { die(G.en[0]); ok(!G.pops.length, '여우구슬이 끝나지 않는다'); }
  set(); for (let i = 0; i < 14; i++) foe('gangsi', 150 + i * 9, 0); foe('dokkaebi', 100, 0); use('club'); ok(G.kills === 10 && !G.en.some(q => q.b.boss && q.dead) && G.items.filter(i => i.k === 'coin').length >= 10, '금방망이'); }`, { Math, console })();
// 새 버전 안내는 package.json 의 버전을 앱 버전으로 여긴다. 스토어에 올리는 버전과 다르면 안내가 잘못 뜬다
{ const v = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version.replace(/\.0$/, ''), x = readFileSync(new URL('../ios/App/App.xcodeproj/project.pbxproj', import.meta.url), 'utf8');
  for (const [, m] of x.matchAll(/MARKETING_VERSION = ([\d.]+);/g)) assert.equal(m, v, 'package.json 과 iOS 앱 버전이 다르다'); }
// 서버가 받아 주는 무기 수와 종류가 게임과 같아야 기록이 거부되지 않는다
{ const dir = new URL('../supabase/migrations/', import.meta.url), sql = readdirSync(dir).sort().map(f => readFileSync(new URL(f, dir), 'utf8')).filter(s => s.includes('function private.game_apply')).at(-1);
  const g = vm.runInNewContext(src + ';({ ids: Object.keys(WEAPONS), n: SLOTS })', { Math }); assert.ok(+sql.match(/p_kills > p_seconds \* (\d+)/)[1] >= 60); assert.equal(+sql.match(/cardinality\(w\) > (\d+)/)[1], g.n); for (const id of g.ids) assert.ok(sql.includes(`'${id}'`), '서버가 모르는 무기: ' + id); }
// 서버가 모르는 캐릭터로는 기록을 시작할 수 없다
{ const dir = new URL('../supabase/migrations/', import.meta.url), sql = readdirSync(dir).sort().map(f => readFileSync(new URL(f, dir), 'utf8')).filter(s => s.includes('function public.game_join')).at(-1);
  for (const id of vm.runInNewContext(src + ';Object.keys(CHARS)', { Math })) assert.ok(sql.includes(`'${id}'`), '서버가 모르는 캐릭터: ' + id);
  for (const id of vm.runInNewContext(src + ';Object.keys(MAPS)', { Math })) assert.ok(sql.includes(`'${id}'`), '서버가 모르는 맵: ' + id); }
// 광대와 어부: 홀린 요괴는 나를 해치지 않고 서로 때리며, 만선은 모아서 내리치고, 전용 보물이 듣는다
vm.runInNewContext(run.replace(/;\(ch, immortal, map\)[\s\S]*$/, '') + `
;() => { const ok = (v, m) => { if (!v) throw new Error('새 캐릭터: ' + m); }, set = ch => { newRun(ch); G.wep = []; G.ev = 99; G.spawn = -9999; G.potT = G.altarT = G.kidT = 9999; input.x = input.y = 0; }, run = s => { for (let i = 0; i < s * 60; i++) update(1 / 60); };
  set('gwangdae'); for (let i = 0; i < 6; i++) foe('gangsi', 60 + i * 20, 0).hp = 1e6; const boss = foe('dokkaebi', -200, 0); regrid(); skill(); ok(G.en.every(e => e.b.boss ? !e.charm : e.charm > 0), '홀리지 않는다'); boss.dead = true; const s0 = G.by.skill, h = G.p.hp; G.en[0].x = 0; run(3); ok(G.by.skill > s0 + 100, '서로 때리지 않는다'); ok(G.p.hp === h, '홀린 요괴가 나를 해친다'); run(3); ok(G.en.every(e => !(e.charm > 0)), '풀리지 않는다'); run(6); ok(G.p.hp < h, '풀린 뒤에는 다시 덤벼야 한다');
  set('eobu'); for (const y of [-200, 0, 200]) foe('egg', 170, y).hp = 1e6; const w0 = 400; regrid(); skill(); run(1.4); ok(Math.max(...G.en.map(e => e.y)) - Math.min(...G.en.map(e => e.y)) < w0 / 3, '만선이 모으지 않는다'); const s1 = G.by.skill; run(.4); ok(G.by.skill > s1, '내리치지 않는다'); ok(!G.nets.length, '그물이 남는다');
  set('gwangdae'); G.pas.t_gwangdae = 1; for (let i = 0; i < 8; i++) foe('shade', Math.cos(i) * 80, Math.sin(i) * 80).hp = 1e6; run(2); ok(G.by.treasure > 0, '상모');
  set('eobu'); G.pas.t_eobu = 1; foe('shade', 200, 0).hp = 1e6; G.gems.push({ x: 260, y: 0, v: 3, go: 0 }); G.trT = 0; run(2.5); ok(G.by.treasure > 0, '작살'); ok(!G.gems.length, '구슬을 낚지 않는다'); newRun('mudang'); ok(!pool().some(c => c.id === 't_eobu' || c.id === 't_gwangdae'), '남의 보물이 나온다'); }`, { Math, console })();
// 산신령: 백호를 탄 동안 다치지 않고 더 빨리 달리며 들이받고, 때가 되면 내린다. 영지 지팡이는 둘레를 밀어낸다
vm.runInNewContext(run.replace(/;\(ch, immortal, map\)[\s\S]*$/, '') + `
;() => { const ok = (v, m) => { if (!v) throw new Error('산신령: ' + m); }, set = () => { newRun('sansin'); G.wep = []; G.ev = 99; G.spawn = -9999; G.potT = G.altarT = G.kidT = 9999; input.x = input.y = 0; }, run = s => { for (let i = 0; i < s * 60; i++) update(1 / 60); };
  set(); input.x = 1; run(1); const v = G.p.x; set(); foe('dokkaebi', 60, 0).hp = 1e7; regrid(); skill(); ok(G.ride, '타지 않는다'); input.x = 1; const hp = G.p.hp, x0 = G.p.x; run(1); ok(G.p.x - x0 > v * 1.3, '빠르지 않다'); input.x = 0; run(4.5); ok(G.p.hp >= hp, '타고도 다친다'); ok(G.by.skill > 300, '들이받지 않는다 ' + G.by.skill); run(RIDE.t - 5); ok(!G.ride, '내리지 않는다'); G.p.sk = 0; skill(); newRun('sansin'); ok(!G.ride, '다음 판에 남는다'); input.x = 0;
  set(); G.pas.t_sansin = 3; const e = foe('shade', 100, 0); e.hp = e.max = 1e6; G.trT = 1; run(.9); ok(!G.by.treasure, '지팡이가 이르다'); G.p.inv = 9; run(.3); ok(G.by.treasure > 0, '지팡이'); }`, { Math, console })();
// 도사와 저승차사: 분신이 곁에서 싸우다 사라지고, 사슬은 끌어와 묶고 다친 요괴를 데려가며, 전용 보물이 듣는다
vm.runInNewContext(run.replace(/;\(ch, immortal, map\)[\s\S]*$/, '') + `
;() => { const ok = (v, m) => { if (!v) throw new Error('도사와 차사: ' + m); }, set = ch => { newRun(ch); G.wep = []; G.ev = 99; G.spawn = -9999; G.potT = G.altarT = G.kidT = 9999; input.x = input.y = 0; }, run = s => { for (let i = 0; i < s * 60; i++) { G.p.inv = 9; update(1 / 60); } };
  set('dosa'); foe('shade', 220, 0).hp = 1e7; regrid(); skill(); ok(G.clones.length === 2, '분신 수'); run(3); ok(G.by.skill > 200, '분신이 싸우지 않는다'); G.p.x += 400; run(1); ok(G.clones.every(c => Math.hypot(c.x - G.p.x, c.y - G.p.y) < 100), '분신이 뒤처진다'); run(CLONE.t); ok(!G.clones.length, '분신이 남는다'); skill(); newRun('dosa'); ok(!G.clones.length, '다음 판에 분신이 남는다');
  set('chasa'); const far = foe('gangsi', 260, 0), weak = foe('gangsi', -200, 0), el = foe('gangsi', 0, 220, { elite: 1 }), boss = foe('dokkaebi', 0, -250); far.hp = far.max = 1e6; weak.hp = weak.max * .3; el.max = 1e6; el.hp = 1e5; boss.hp = boss.max * .2; regrid(); skill(); ok(weak.dead && !el.dead && !boss.dead, '데려가기'); run(.8); ok(far.x < 160 && far.stun > 0, '끌어오지 않는다 ' + far.x);
  set('chasa'); G.pas.t_chasa = 2; for (let i = 0; i < 4; i++) { const e = foe('shade', 200 + i * 40, 60); e.max = 1e6; e.hp = 1e5 * (i + 1); } G.trT = 0; run(.05); ok(G.kills === 2 && G.by.treasure > 0, '적패지 ' + G.kills);
  set('dosa'); G.pas.t_dosa = 5; G.wep = [{ id: 'bolt', lv: 1, evo: 0, t: 99, a: 0 }]; G.trT = 1; foe('shade', 100, 0).hp = 1e6; run(.9); ok(!G.by.bolt, '비서가 너무 이르다'); run(.6); ok(G.by.bolt > 0, '비서'); }`, { Math, console })();
// 무기는 여섯까지. 투망은 모으고, 용오름은 빨아들이고, 청심환은 기술을 채운다
vm.runInNewContext(run.replace(/;\(ch, immortal, map\)[\s\S]*$/, '') + `
;() => { const ok = (v, m) => { if (!v) throw new Error(m); }, set = () => { newRun('mudang'); G.wep = []; G.ev = 99; G.spawn = -999; G.potT = 999; input.x = input.y = 0; }, run = s => { for (let i = 0; i < s * 60; i++) { G.p.hp = 100; update(1 / 60); } };
  newRun('mudang'); while (pool().length) take(pool().find(c => c.k === 'w') || pool()[0]); ok(G.wep.length === 6, '무기 칸');
  const wide = () => Math.max(...G.en.map(e => Math.abs(e.x - 260))), put = () => { for (const x of [200, 260, 320]) foe('egg', x, 0).hp = 1e6; };
  set(); put(); regrid(); G.nets.push({ x: 260, y: 0, r: 100, t: 1, T: 1, dmg: 1, evo: 0 }); run(.9); ok(wide() < 45, '투망이 모으지 않는다 ' + wide());
  set(); put(); G.items.push({ k: 'gale', x: 0, y: 0, t: 0 }); run(4); ok(G.by.gale > 0, '용오름'); run(4); ok(!G.gale, '용오름이 끝나지 않는다');
  set(); skill(); G.items.push({ k: 'tonic', x: 0, y: 0, t: 0 }); update(1 / 60); ok(skill(), '청심환'); const a = G.p.sk; run(1); ok(a - G.p.sk > 2.9, '청심환 속도'); }`, { Math, console })();
// 새 무기 넷: 장승은 서 있다 사라지고, 별은 피해를 나누며, 연줄이 베고, 항아리는 혼이 차야 나간다
vm.runInNewContext(run.replace(/;\(ch, immortal, map\)[\s\S]*$/, '') + `
;() => { const ok = (v, m) => { if (!v) throw new Error('새 무기: ' + m); }, set = (id, evo = 0) => { newRun('mudang'); G.wep = [{ id, lv: evo ? 6 : 1, evo, t: 0, a: 0 }]; G.ev = 99; G.spawn = -9999; G.potT = G.altarT = G.kidT = 9999; input.x = input.y = 0; }, run = s => { for (let i = 0; i < s * 60; i++) { G.p.inv = 9; update(1 / 60); } }, big = (x, y = 0, t = 'egg') => { const e = foe(t, x, y); e.hp = e.max = 1e6; e.v = 0; return e; };
  set('totem'); run(.1); ok(G.posts.length === 1, '장승이 서지 않는다'); G.wep[0].t = 99; G.p.x = 900; const a = big(60), b = big(400); run(2); ok(a.hp < a.max && b.hp === b.max, '장승 범위'); run(TOTEM.t); ok(!G.posts.length, '장승이 남는다');
  set('totem', 1); run(.1); G.wep[0].t = 99; const q = G.posts[0]; ok(Math.hypot(q.x2 - q.x, q.y2 - q.y) > 100, '부부 장승');
  set('stars'); const L = [big(100), big(180), big(260)]; const far = big(330, 330); regrid(); run(.05); ok(G.stars.length === 1 && L.every(e => e.star), '별이 이어지지 않는다'); G.wep[0].t = 99; const h = L[2].hp, w0 = L[0].hp; hurt(L[0], 1000, 'talis'); const mine = w0 - L[0].hp; run(.4); const got = h - L[2].hp; ok(Math.abs(got / mine - .16) < .01, '나눠 받는 몫 ' + got / mine); ok(w0 - L[0].hp - mine < 1, '때린 요괴가 또 다친다'); run(STARS.t); ok(!G.stars.length && L.every(e => !e.star), '별이 남는다');
  set('stars', 1); for (let i = 0; i < 16; i++) big(100 + i * 20, (i % 3) * 30); regrid(); run(.05); ok(G.stars.length === 2, '별자리 둘');
  set('kite'); const k = big(80); run(4.5); ok(k.hp < k.max, '연줄에 베이지 않는다'); ok(Math.hypot(G.wep[0].fly[0].x - G.p.x, G.wep[0].fly[0].y - G.p.y) > 90, '연이 뜨지 않는다');
  set('jar'); big(200); run(1); ok(!G.lobs.length && !G.by.jar, '혼이 차기 전에 나간다'); for (let i = 0; i < 14; i++) die(foe('egg', 60, 0)); run(.8); ok(G.by.jar > 0, '항아리가 터지지 않는다'); ok(G.wep[0].soul < 6, '혼이 비지 않는다'); for (const e of [0, 1]) { set('deung', e); const d = big(150); regrid(); run(.5); ok(G.lamps.length && !G.by.deung, '연등이 바로 터진다'); G.wep[0].t = 99; run(1); const one = G.by.deung; ok(one > 0 && d.hp < d.max, '연등이 터지지 않는다'); run(1); ok(e ? G.by.deung > one : G.by.deung === one, '불꽃 비 ' + e); run(4); ok(!G.lamps.length && !G.rains.length, '연등이 남는다'); }
  set('sun'); const f = big(220), bk = big(-260), out = big(700); regrid(); run(.05); G.wep[0].t = 99; ok(G.beams.length === 1, '빛줄기'); run(1); ok(f.hp < f.max && bk.hp === bk.max && out.hp === out.max && !G.beams.length, '해거울 범위'); set('sun', 1); const m = big(220), n = big(-200); regrid(); run(1); ok(m.hp < m.max && n.hp < n.max, '일월경 앞뒤');
  newRun('mudang'); ok(!G.posts.length && !G.stars.length && !G.lamps.length && !G.beams.length, '다음 판에 남는다');
  const c = {}; for (const w of Object.values(WEAPONS)) { ok(PASSIVES[w.p] && !PASSIVES[w.p].ch, w.n + ' 짝'); c[w.p] = (c[w.p] || 0) + 1; } ok(Object.values(c).every(n => n <= 2), '짝 하나에 무기 셋'); }`, { Math, console })();
// 서낭당: 나타났다 사라지고, 닿으면 서로 다른 소원 셋이 나오며, 소원마다 약속한 일이 일어난다
vm.runInNewContext(run.replace(/;\(ch, immortal, map\)[\s\S]*$/, '') + `
;() => { const ok = (v, m) => { if (!v) throw new Error('서낭당: ' + m); }, set = () => { newRun('mudang'); G.ev = 99; G.spawn = -9999; G.potT = 9999; input.x = input.y = 0; }, run = s => { for (let i = 0; i < s * 60; i++) { G.p.inv = 9; update(1 / 60); } };
  for (const k in WISH) ok(WISHES[k], k); set(); G.altarT = .1; run(.5); ok(G.altar, '나타나지 않는다'); run(ALTAR.stay + 1); ok(!G.altar && G.altarT > 0, '사라지지 않는다');
  G.altar = { x: G.p.x + 20, y: G.p.y, t: 9 }; run(.1); ok(new Set(G.wish).size === 3 && !G.altar, '소원 셋'); ok(!G.wish.includes('awaken') && !G.wish.includes('feast'), '못 비는 소원이 나온다');
  set(); const w = G.wep[0]; WISH.train.go(); ok(w.lv === 3 && G.p.hp === G.s.hp / 2, '수련'); w.lv = 6; ok(WISH.awaken.ok(), '각성 조건'); WISH.awaken.go(); ok(w.evo === 1, '각성');
  set(); const d = G.s.dmg; WISH.vow.go(); ok(Math.abs(G.s.dmg - d - .2) < 1e-9, '저주'); G.p.hp = 100; G.p.inv = 0; hitPlayer(20); ok(Math.abs(G.p.hp - 76) < 1e-9, '저주 피해 ' + G.p.hp);
  set(); G.coins = 130; WISH.feast.go(); ok(G.coins === 30 && G.s.hp === 120 && G.p.hp === 120, '제사상'); const e = G.en.length; WISH.duel.go(); ok(G.en.length === e + 2 && G.en.every(q => q.elite), '맞대결');
  set(); WISH.horde.go(); ok(!WISH.horde.ok(), '잔치 겹침'); G.horde = .1; run(.2); ok(G.items.filter(i => i.k === 'chest').length + G.chests.length === 3, '잔치 보물함');
  newRun('mudang'); ok(!G.vow && !G.feast && !G.altar && G.s.hp === 100, '다음 판에 남는다'); while (pool().length) take(pool()[0]); ok(Object.keys(G.pas).filter(k => !PASSIVES[k].ch).length === 6, '장신구 칸'); }`, { Math, console })();
// 길 잃은 혼령: 울다가, 따라오고, 서낭당에서 지킴이가 되고, 한 번 대신 막아 주고 떠난다
vm.runInNewContext(run.replace(/;\(ch, immortal, map\)[\s\S]*$/, '') + `
;() => { const ok = (v, m) => { if (!v) throw new Error('혼령: ' + m); }, set = () => { newRun('mudang'); G.wep = []; G.ev = 99; G.spawn = -9999; G.potT = 9999; G.altarT = 9999; input.x = input.y = 0; }, run = s => { for (let i = 0; i < s * 60; i++) { G.p.inv = 9; update(1 / 60); } };
  const lost = () => { set(); G.kidT = .05; run(.2); ok(G.kid.st === 'lost', '나타나지 않는다'); };
  lost(); run(KID.stay + 1); ok(!G.kid && G.kidT > 0, '사라지지 않는다');
  lost(); G.kid.x = G.p.x + 30; G.kid.y = G.p.y; run(.1); ok(G.kid.st === 'follow' && G.altarT < 3, '따라오지 않는다'); run(4); ok(G.altar, '서낭당이 곧 나타나야 한다'); const t = G.altar.t; run(2); ok(G.altar.t === t, '데려가는 동안 서낭당이 사라지면 안 된다');
  G.p.x += 600; run(3); ok(Math.hypot(G.kid.x - G.p.x, G.kid.y - G.p.y) < 60, '뒤처진다'); G.altar.x = G.p.x; G.altar.y = G.p.y; run(.1); ok(G.kid.st === 'guard' && G.kidNew && G.wish, '지킴이가 되지 않는다');
  foe('shade', G.p.x + 200, G.p.y).hp = 1e6; run(3); ok(G.by.kid > 0, '돕지 않는다'); G.en = []; G.p.inv = 0; G.p.hp = 5; hitPlayer(99); ok(G.state === 'play' && !G.kid && Math.abs(G.p.hp - G.s.hp * KID.save) < 1e-9, '대신 막아 주지 않는다'); G.p.inv = 0; hitPlayer(999); ok(G.state === 'dying', '두 번 막아 주면 안 된다');
  lost(); G.kid.st = 'follow'; G.kid.x = G.p.x; G.kid.y = G.p.y; for (let i = 0; i < 600 && G.kid; i++) { G.p.inv = 9; if (!G.en.length) foe('shade', G.p.x, G.p.y).hp = 1e6; update(1 / 60); } ok(!G.kid && G.kidT > 100, '달아나지 않는다'); newRun('mudang'); ok(!G.kid && G.kidT === KID.first, '다음 판에 남는다'); }`, { Math, console })();
// 장산범은 숨었다가 드러내고 덮치며, 불가사리는 먹고 자랐다가 모두 토해 낸다
vm.runInNewContext(run.replace(/;\(ch, immortal, map\)[\s\S]*$/, '') + `
;() => { const ok = (v, m) => { if (!v) throw new Error('요괴: ' + m); }, set = () => { newRun('mudang'); G.wep = []; G.ev = 99; G.spawn = -9999; G.potT = 9999; G.altarT = G.kidT = 9999; input.x = input.y = 0; }, run = (s, f) => { for (let i = 0; i < s * 60; i++) { G.p.inv = 9; update(1 / 60); f?.(); } };
  for (const w of WAVES) for (const k in w[2]) ok(FOES[k], k); set(); let e = foe('beom', 420, 0), hid = 0, vis = 0, near0 = 1e9; run(9, () => { hid = Math.max(hid, e.veil || 0); if (e.da) { vis = Math.max(vis, 1 - e.veil); near0 = Math.min(near0, Math.hypot(e.x, e.y)); } }); ok(hid === 1, '숨지 않는다'); ok(vis === 1 && near0 < 60, '드러내고 덮치지 않는다 ' + near0);
  set(); happen('eater'); e = G.en[0]; e.x = 300; e.y = 0; const r = e.r, h = e.max; for (let i = 0; i < 12; i++) G.gems.push({ x: 300 + i * 12, y: 40, v: 2, go: 0 }); G.items.push({ k: 'coin', x: 320, y: 20, t: 0 }); run(8); ok(e.ate === 13 && e.meal === 24 && e.gold === 1 && e.r > r && e.max > h, '먹지 않는다 ' + e.ate); ok(!G.gems.length, '먹은 구슬이 남는다');
  G.p.x = 9000; die(e); ok(Math.abs(G.gems.reduce((a, g) => a + g.v, 0) - 36 - FOES.bulga.xp) < 1e-9 && G.items.filter(i => i.k === 'coin').length >= 4, '토해 내지 않는다'); }`, { Math, console })();
// 용궁과 도깨비 대궐: 앞 맵을 버텨야 열리고, 방패와 가짜와 물살과 정전이 약속대로 돌며, 두목이 모든 기술을 쓴다
vm.runInNewContext(run.replace(/;\(ch, immortal, map\)[\s\S]*$/, '') + `
;() => { const ok = (v, m) => { if (!v) throw new Error('새 맵: ' + m); }, set = map => { newRun('mudang', map); G.wep = []; G.ev = 99; G.spawn = -9999; G.potT = G.altarT = G.kidT = 9999; G.envT = 9999; input.x = input.y = 0; }, run = (s, f) => { for (let i = 0; i < s * 60; i++) { G.p.inv = 9; update(1 / 60); f?.(); } };
  save.mb = {}; ok(Object.keys(MAPS).filter(mapOpen).join() === 'field', '처음에는 들판만 열린다'); save.mb = { field: 719 }; ok(!mapOpen('bamboo'), '719초에 대숲이 열린다'); for (const [a, b] of [['field', 'bamboo'], ['bamboo', 'snow'], ['snow', 'hell']]) { save.mb = { [a]: 720 }; ok(mapOpen(b), b + ' 열림'); } save.mb = { snow: 40 }; ok(mapOpen('snow') && !mapOpen('hell'), '해 본 맵은 열려 있다'); save.mb = { hell: 719 }; ok(!mapOpen('sea'), '719초에 열린다'); save.mb = { hell: 720 }; ok(mapOpen('sea') && !mapOpen('palace'), '용궁이 열리지 않는다'); save.mb.sea = 900; ok(mapOpen('palace'), '대궐이 열리지 않는다'); save.mb = {};
  for (const m of Object.values(MAPS)) { ok(LEVELS[m.lv], '난이도'); for (const k of [...Object.values(m.swap), ...m.bosses]) ok(FOES[k], k); }
  set('sea'); let e = foe('turtle', 200, 0); e.hp = e.max = 1e6; run(.1); let h = e.hp; for (let i = 0; i < 200; i++) hurt(e, 10, 'talis'); const front = h - e.hp; h = e.hp; for (let i = 0; i < 200; i++) hurt(e, 10, 'talis', -50, 0); const back = h - e.hp; ok(front < back * .45, '방패 ' + front + ' ' + back);
  set('sea'); e = foe('egg', 300, 0); G.envT = 0; const x = G.p.x, y = G.p.y; run(3); ok(G.wind > 0 && Math.hypot(G.p.x - x, G.p.y - y) > 40, '물살');
  set('palace'); e = foe('mask', 200, 0); e.hp = 1e6; e.t = 0; run(.1); ok(G.en.length === 3 && G.en.filter(q => q.fake).length === 2, '가짜 ' + G.en.length); const n = G.kills; hurt(G.en.find(q => q.fake), 5, 'talis'); ok(G.kills === n && !G.gems.length, '가짜가 구슬을 준다'); e.t = 99; run(FAKE.t + .5); ok(G.en.length === 1 && !e.dead, '가짜가 남는다');
  set('palace'); e = foe('statue', 330, 0); e.hp = 1e6; run(.2); ok(e.st === 1 && Math.abs(e.vx) < 1e-9, '돌이 되지 않는다'); G.p.x = 170; let fast = 0; run(1.2, () => { fast = Math.max(fast, Math.hypot(e.vx, e.vy)); }); ok(e.st >= 3 && fast > 250, '깨어나 달려들지 않는다 ' + fast); run(2); ok(e.st === 4, '돌진이 끝나지 않는다'); set('palace'); e = foe('statue', 330, 0); run(STONE.t + .5); ok(e.st >= 2, '멀리 있으면 영영 멈춘다');
  set('palace'); e = foe('lantern', 300, 0); run(.1); const slow = Math.hypot(e.vx, e.vy); G.dark = 3; run(.1); ok(Math.hypot(e.vx, e.vy) > slow * 1.6, '초롱귀신');
  set('palace'); G.envT = 0; run(.1); ok(G.dark > 6 && G.en.length >= 6, '정전'); run(DARK); ok(!(G.dark > 0) && G.envT > 20, '등불이 돌아오지 않는다');
  for (const [map, b] of [['sea', 'yongwang'], ['palace', 'imgeum']]) { set(map); e = foe(b, 250, 0); let z = 0, s = 0; run(30, () => { input.x = Math.cos(G.t); input.y = Math.sin(G.t); e.hp = e.max * .4; z = Math.max(z, G.zones.length); s = Math.max(s, G.bad.length); }); ok(e.n > 6 && z > 8 && s > 10 && Number.isFinite(e.x + G.p.x), b); } }`, { Math, console })();
// 저승 계약과 새 도구: 약속한 이득과 대가가 모두 있고, 다음 판에 남지 않는다
vm.runInNewContext(run.replace(/;\(ch, immortal, map\)[\s\S]*$/, '') + `
;() => { const ok = (v, m) => { if (!v) throw new Error('계약: ' + m); }, near1 = (a, b) => Math.abs(a - b) < 1e-9, set = (...k) => { newRun('mudang', 'field', k); G.wep = []; G.ev = 99; G.spawn = -9999; G.potT = G.altarT = G.kidT = 9999; input.x = input.y = 0; }, use = k => { G.items.push({ k, x: G.p.x, y: G.p.y, t: 0 }); pickups(1 / 60); }, run = s => { for (let i = 0; i < s * 60; i++) { G.p.inv = 9; update(1 / 60); } };
  set(); const base = { ...G.s }; ok(Object.keys(PACTS).length > PACT_N, '고를 것이 없다');
  set('rope'); G.p.inv = 0; hitPlayer(20); ok(G.s.cd < base.cd && near1(G.p.hp, 100 - 20 * PACT.hurt), '외줄'); set('blood'); ok(G.s.dmg > base.dmg && G.s.hp === 65 && G.p.hp === 65, '피의 계약'); set('mark'); ok(near1(G.s.gold, base.gold * 2) && G.s.xp > base.xp, '표적');
  set('hunger'); G.p.hp = 50; die(foe('egg', 300, 0)); ok(near1(G.p.hp, 50 + PACT.feed), '굶주린 칼'); G.pas.persim = 5; calc(); ok(G.s.regen === 0, '굶주린 칼 회복'); for (let i = 0; i < 2000; i++) dropItem(0, 0, true); ok(!G.items.some(i => i.k === 'cake' || i.k === 'dew'), '떡이 나온다');
  set('pawn'); for (const h of [50, 25]) { G.p.inv = 0; hitPlayer(999); ok(G.state === 'play' && G.s.hp === h && G.p.hp <= h, '저당 ' + G.s.hp); } G.p.inv = 0; hitPlayer(999); ok(G.state === 'dying', '세 번 일어난다');
  newRun('mudang', 'field', ['lone']); while (pool().length) take(pool().find(c => c.k === 'w') || pool()[0]); ok(G.wep.length === 3, '독불장군'); newRun('mudang', 'field', []); ok(near1(G.s.dmg, base.dmg) && !G.pawned && !G.revives, '다음 판에 남는다');
  set(); let e = foe('gangsi', 150, 0); e.hp = e.max = 1e6; use('pearl'); ok(G.dragon, '여의주'); run(3); ok(G.by.pearl > 0, '청룡이 싸우지 않는다'); run(TRICK.pearlT); ok(!G.dragon, '청룡이 남는다');
  set(); e = foe('gangsi', 200, 0); const far = foe('gangsi', 900, 0), b = foe('dokkaebi', 260, 0); use('moon'); run(.5); ok(!e.dead && G.moon, '달이 너무 빨리 떨어진다'); run(1.3); ok(!G.moon && G.by.moon > 0 && !(far.hp < far.max) && b.hp > b.max * .8, '달 조각'); }`, { Math, console })();
// 성황당에 바친 엽전은 그대로 돌려준다
{ const f = o => vm.runInNewContext(src + ';({ c: save.coins, up: Object.keys(save.up).length, s: save.signed.join() })', { Math, localStorage: { getItem: () => JSON.stringify(o), setItem() {} } });
  const a = f({ coins: 10, up: { dmg: 5, revive: 1 }, chars: ['mudang'], free4: 1 }); assert.equal(a.c, 10 + 60 * 15 + 500); assert.equal(a.up, 0); const b = f({ coins: 7, up: {}, chars: [], free4: 1, pacts: ['rope', 'lone'], signed: ['rope'] }); assert.equal(b.c, 7 + 150 + 1500, '평생 계약 환불'); assert.equal(b.s, ''); assert.equal(f({ coins: 7, up: {}, chars: [], free4: 1, signed: ['rope', 'blood', 'xx'] }).s, 'rope,blood');
  vm.runInNewContext(src + `;{ save.coins = 100; save.signed = ['rope', 'blood', 'lone']; const c = payPacts(); if (c !== PACTS.rope.c + PACTS.blood.c || save.coins !== 100 - c || save.signed.join() !== 'rope,blood') throw new Error('계약 값'); newRun(); if (G.pact.join() !== 'rope,blood') throw new Error('계약이 듣지 않는다'); save.coins = 0; if (payPacts() !== 0 || save.coins !== 0 || save.signed.length) throw new Error('엽전 없이 계약했다'); }`, { Math }); }
// 스크립트는 전역을 함께 쓴다. 두 파일이 같은 이름을 선언하면 브라우저에서 게임이 켜지지 않는다
{ const files = [...readFileSync(new URL('../public/index.html', import.meta.url), 'utf8').matchAll(/<script[^>]* src="\/?([\w-]+\.js)/g)].map(m => m[1]); assert.ok(files.length >= 9, '스크립트를 찾지 못했다');
  new vm.Script(files.map(f => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8')).join('\n;')); }
// 이름: 완성된 한글 2자나 영어 3자부터. 자음과 모음, 숫자만, 기호, 되풀이는 막는다
{ const f = vm.runInNewContext(src + ';nameError', { Math });
  for (const n of ['영재', '김영재', 'Tom', 'tom cat', '닭 1호', '하늘2', '나나', ' 바우 ', '영재'.normalize('NFD'), '열글자이름입니다요옹']) assert.equal(f(n), '', '막히면 안 되는 이름: ' + n);
  for (const n of ['', ' ', '김', 'ㅋㅋㅋ', 'ㅏㅏ', '김ㅋㅋ', 'ㄱㄴㄷ', 'ab', 'a1', '12345', '김a', '!!!', '영재!', '가가가', 'aaa', 'AaA', '...', '열한글자나되는이름이네']) assert.ok(f(n), '막아야 하는 이름: ' + n); }
// 구슬이 많이 쌓여도 잡은 자리에 떨어지고, 경험치 총량은 그대로다
vm.runInNewContext(run.replace(/;\(ch, immortal, map\)[\s\S]*$/, '') + `
;() => { newRun('mudang'); for (let i = 0; i < 600; i++) gem(i * 10, 0, 1); G.p.x = 90000; gem(90000, 0, 1);
  if (!G.gems.some(g => Math.abs(g.x - 90000) < 20) || G.gems.length > 381 || G.gems.reduce((a, g) => a + g.v, 0) !== 601) throw new Error('구슬이 사라졌다'); }`, { Math, console })();
// 판마다 다른 프로세스 스레드에서 한꺼번에 돌린다
const RUNS = [['mudang', 'field'], ['seonbi', 'bamboo'], ['geomgaek', 'snow'], ['hunter', 'hell'], ['herb', 'snow'], ['duri', 'field'], ['gwangdae', 'bamboo'], ['eobu', 'field'], ['seonbi', 'sea'], ['geomgaek', 'palace'], ['dosa', 'snow'], ['chasa', 'bamboo'], ['sansin', 'hell']];
await Promise.all(RUNS.map(([ch, map]) => new Promise((ok, no) => {
  const w = new Worker(`const { workerData: [run, ch, map], parentPort } = require('node:worker_threads'); const play = require('node:vm').runInNewContext(run, { Math, console }); parentPort.postMessage([play(ch, true, map), play(ch, false, map)]);`, { eval: true, workerData: [run, ch, map] });
  w.on('error', no).on('message', ([win, die]) => { try {
    console.log(map, ch, win, die);
    assert.equal(win.state, 'win'); assert.ok(win.t >= 720 && win.kills > 500 && win.peak > 40);
    assert.ok(win.kills <= win.t * 25, '서버의 처치 수 상한(초당 60)에 너무 가까우면 끝없는 밤의 기록이 거부된다'); assert.ok(win.lv <= 5 + win.t / 2); ok();
  } catch (e) { no(e); } });
})));
