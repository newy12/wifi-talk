// 화면 없이 게임 규칙만 돌려 본다: 오류 없이 진행되고, 난이도가 오르고, 새벽이 오는지.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const src = ['data', 'game'].map(f => readFileSync(new URL(`../public/${f}.js`, import.meta.url), 'utf8')).join('\n');
const run = `const TAU = Math.PI * 2, INK = '', Snd = { play() {} };\n${src}
;(ch, immortal) => { newRun(ch); let peak = 0;
  for (let i = 0; i < 60 * 730 && !['over', 'win'].includes(G.state); i++) {
    input.x = Math.cos(i / 80); input.y = Math.sin(i / 80); if (immortal) G.p.hp = 1e6; update(1 / 60); peak = Math.max(peak, G.en.length);
    while (G.chests.length) openChest(G.chests.shift()); while (G.pend > 0) { take(choices()[0]); G.pend--; }
    if (!Number.isFinite(G.p.x + G.p.hp + G.xp)) throw new Error('NaN at ' + G.t);
  } return { state: G.state, t: G.t, kills: G.kills, lv: G.lv, peak }; }`;
for (const ch of ['mudang', 'seonbi', 'geomgaek']) {
  const play = vm.runInNewContext(run, { Math, console });
  const win = play(ch, true), die = play(ch, false);
  console.log(ch, win, die);
  assert.equal(win.state, 'win'); assert.ok(win.t >= 720 && win.kills > 500 && win.peak > 40);
  assert.ok(win.kills <= win.t * 30 + 100, '서버의 처치 수 상한을 넘으면 기록이 거부된다'); assert.ok(win.lv <= 5 + win.t / 2);
}
