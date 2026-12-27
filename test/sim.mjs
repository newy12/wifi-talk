// 화면 없이 게임 규칙만 돌려 본다: 오류 없이 진행되고, 난이도가 오르고, 새벽이 오는지.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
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
for (const [ch, map] of [['mudang', 'field'], ['seonbi', 'bamboo'], ['geomgaek', 'snow'], ['mudang', 'hell']]) {
  const play = vm.runInNewContext(run, { Math, console });
  const win = play(ch, true, map), die = play(ch, false, map);
  console.log(map, ch, win, die);
  assert.equal(win.state, 'win'); assert.ok(win.t >= 720 && win.kills > 500 && win.peak > 40);
  assert.ok(win.kills <= win.t * 30 + 100, '서버의 처치 수 상한을 넘으면 기록이 거부된다'); assert.ok(win.lv <= 5 + win.t / 2);
}
