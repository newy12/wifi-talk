// 게임 규칙. 그리기와 분리되어 있어 update(dt)만으로도 돌아간다.
const G = { state: 'title', t: 0, en: [], shots: [], bad: [], gems: [], items: [], fires: [], zones: [], fx: [], parts: [], txt: [], waves: [], lobs: [], time: 0 };
const VIEW = { w: 1100, h: 640 };        // 화면에 보이는 세계의 크기 (render 가 갱신)
const input = { x: 0, y: 0 };
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const LV = 6;                            // 무기 최고 단계 (장신구는 5)

let save = { coins: 0, up: {}, chars: ['mudang'], sel: 'mudang', best: 0, kills: 0, wins: 0, opt: { snd: true, mus: true, shake: true, vib: true, map: true } };
try { const s = JSON.parse(localStorage.getItem('firstrooster.v1')); if (s) save = { ...save, ...s, opt: { ...save.opt, ...s.opt } }; if (!save.mb) save.mb = save.best ? { field: save.best } : {};
  if (s && !save.free4) { if (save.chars.includes('seonbi')) save.coins += 300; } save.free4 = 1; /* 무료가 된 유생을 샀던 사람에게 엽전을 돌려준다 */ } catch {}
// 성황당이 저승 계약으로 바뀌었고, 계약은 평생 쓰는 것에서 한 판 쓰는 것으로 바뀌었다. 쓴 엽전은 모두 돌려준다. refund 는 ui.js 가 알린다
let refund = 0; const shrineGone = Object.keys(save.up).length > 0; for (const k in save.up) refund += (OLD_SHRINE[k] || 0) * save.up[k] * (save.up[k] + 1) / 2;
if (save.pacts) { for (const k of save.pacts) refund += OLD_PACT[k] || 0; delete save.pacts; save.signed = []; }
save.coins += refund; save.up = {}; save.signed = (save.signed || []).filter(k => PACTS[k]).slice(0, PACT_N);
const pactCost = () => save.signed.reduce((a, k) => a + PACTS[k].c, 0);
// 엽전이 모자라면 나중에 고른 것부터 내려놓는다. 내려놓은 것들을 돌려준다
function fitPacts() { const out = []; while (pactCost() > save.coins) out.push(save.signed.pop()); return out; }
function payPacts() { fitPacts(); const c = pactCost(); save.coins -= c; return c; }
let onStore = null;                      // 앱에서는 저장할 때마다 앱 저장소에도 적는다 (app.js)
const store = () => { const s = JSON.stringify(save); try { localStorage.setItem('firstrooster.v1', s); } catch {} onStore?.(s); };

const M = () => MAPS[G.map] || MAPS.field;
// 앞 맵에서 12분을 버티면 열린다. 맵마다 남는 최고 기록으로 가리므로 예전에 버틴 사람에게도 바로 열린다
// 예전에는 네 맵이 처음부터 열려 있었다. 이미 해 본 맵은 그대로 열어 둔다
const mapOpen = k => !MAPS[k].need || save.mb?.[k] > 0 || (save.mb?.[MAPS[k].need] || 0) >= NIGHT;
function newRun(ch = save.sel, map = save.map || 'field', pacts = save.signed) {
  Object.assign(G, {
    state: 'play', t: 0, ch, map: MAPS[map] ? map : 'field', bossN: 0, rain: null, trT: 2, trN: 0, trG: 0, trA: 0, envT: MAPS[map]?.snuff ? 40 : 6, wind: 0, windA: 0, turn: 1, dark: 0, en: [], shots: [], bad: [], gems: [], items: [], fires: [], zones: [], fx: [], parts: [], txt: [], waves: [], lobs: [],
    lv: 1, xp: 0, need: 5, kills: 0, coins: 0, by: {}, wep: [], pas: {}, boon: {}, pend: 0, chests: [], forge: 0, doll: null, gale: null, tonic: 0, dragon: null, moon: null, nets: [], lamps: [], rains: [], beams: [], posts: [], stars: [], clones: [], ride: null, kid: null, kidT: KID.first, kidNew: false, altar: null, altarT: ALTAR.first, wish: null, horde: 0, vow: 0, feast: 0, orb: 0, pops: [], told: {}, ev: 0, spawn: 0, potT: 4, stage: -1, freeze: 0, shake: 0, flash: 0, slow: 0, stop: 0, stopAt: 0, won: false, endless: false, bossT: 0, warn: 0, adRise: false, down: false, pact: [...pacts], pawned: 0,
    p: { x: 0, y: 0, fx: 1, fy: 0, face: 1, hp: 100, inv: 0, walk: 0, moving: false, hurt: 0, cast: 0, sk: 0, ward: 0, zeal: 0, dash: 0, vx: 0, vy: 0 }
  });
  addWeapon(CHARS[ch].w); calc(); G.p.hp = G.s.hp;
  G.rerolls = 1 + G.s.reroll; G.revives = pact('pawn') ? PACT.lives : 0;
}
const pact = k => G.pact.includes(k);
function calc() {
  const s = { dmg: 1, hp: 100, move: 1, cd: 0, area: 1, luck: 0, gold: 1, xp: 1, mag: 1, armor: 0, regen: 0, reroll: 0, revive: 0, amt: 0, crit: 0, mirror: 0, rage: 0, skill: 0, ink: 0, brew: 0, critd: 0 };
  const add = (o, n = 1) => { for (const k in o) s[k] += o[k] * n; };
  add(CHARS[G.ch].s);
  for (const k in G.pas) add(PASSIVES[k].s, G.pas[k]);
  s.dmg += G.vow * ALTAR.vow; s.hp += G.feast * 20;
  for (const k in G.boon) add(BOONS[k].s, G.boon[k]);
  for (const k of G.pact) add(PACTS[k].s);
  s.gold *= M().gold * (pact('mark') ? PACT.gold : 1); if (pact('blood')) s.hp *= PACT.hp; s.hp = Math.round(s.hp * PACT.pawn ** G.pawned); if (pact('hunger')) s.regen = s.brew = 0; s.amt = (G.pas.ring >= 2) + (G.pas.ring >= 4);
  s.cd = 1 - Math.min(.6, s.cd);
  const old = G.s?.hp; G.s = s;
  if (old && s.hp > old && G.t > 0) G.p.hp += s.hp - old;
}
const addWeapon = id => G.wep.push({ id, lv: 1, evo: 0, t: .3, a: 0 });
const wst = w => { const s = WEAPONS[w.id].st(w.lv, w.evo); s.dmg *= 1 + FORGE * (w.pow || 0); return s; };

// ---------- 요괴 ----------
const hpScale = () => { const m = G.t / 60; return M().hp * (1 + m * .15 + m * m * .05 + m ** 3 * .002 + (m > 12 ? (m - 12) ** 2 * .3 : 0)); };
function foe(type, x, y, o = {}) {
  type = M().swap[type] || type;
  const b = FOES[type], e = {
    type, b, x, y, vx: 0, vy: 0, kx: 0, ky: 0, r: b.r, k: b.k, hp: b.hp * (b.boss ? 1 + Math.max(0, G.t - NIGHT) / 60 * .4 : hpScale()),
    v: b.v * rnd(.9, 1.1), dmg: b.dmg * (1 + G.t / 540) * (M().hurt || 1), ph: rnd(TAU), t: rnd(1, 2.5), hit: 0, jolt: 0, stun: 0, face: 1, hb: 0, hd: 0, born: .35, ...o
  };
  if (o.elite) { e.hp = b.hp * hpScale() * 14 + 60; e.r *= 1.7; e.k *= 1.75; e.v *= .95; e.dmg *= 1.25; }
  e.max = e.hp; G.en.push(e);
  if (MEET[type] && !G.told[type]) { G.told[type] = 1; toast(...MEET[type], 1); }
  return e;
}
function edge(a = rnd(TAU)) {
  const c = Math.cos(a), s = Math.sin(a), R = Math.min((VIEW.w / 2 + 60) / Math.max(.001, Math.abs(c)), (VIEW.h / 2 + 70) / Math.max(.001, Math.abs(s)));
  return [G.p.x + c * R, G.p.y + s * R];
}
function roll(tbl) { let s = 0; for (const k in tbl) s += tbl[k]; s *= Math.random(); for (const k in tbl) if ((s -= tbl[k]) <= 0) return k; }

const grid = new Map(), CELL = 64, key = (x, y) => (x + 32768) * 65536 + y + 32768;
function regrid() {
  grid.clear();
  for (const e of G.en) { const k = key(Math.floor(e.x / CELL), Math.floor(e.y / CELL)), c = grid.get(k); c ? c.push(e) : grid.set(k, [e]); }
}
function near(x, y, r, fn) {          // 원과 겹치는 요괴마다 fn. true 를 돌려주면 멈춘다
  const R = r + 50;
  for (let i = Math.floor((x - R) / CELL); i <= (x + R) / CELL; i++) for (let j = Math.floor((y - R) / CELL); j <= (y + R) / CELL; j++) {
    const c = grid.get(key(i, j)); if (c) for (const e of c) { if (e.dead) continue; const dx = e.x - x, dy = e.y - y, d = r + e.r; if (dx * dx + dy * dy < d * d && fn(e)) return; }
  }
}
const onScreen = (e, m = 20) => Math.abs(e.x - G.p.x) < VIEW.w / 2 + m && Math.abs(e.y - G.p.y) < VIEW.h / 2 + m;
function nearest(n, x = G.p.x, y = G.p.y) {
  return G.en.filter(e => !e.dead && e.type !== 'pot' && onScreen(e)).map(e => [(e.x - x) ** 2 + (e.y - y) ** 2, e]).sort((a, b) => a[0] - b[0]).slice(0, n).map(a => a[1]);
}

// 맞은 느낌: 요괴가 움찔하고, 무기 색 불꽃이 튄다. 피해량과는 상관없다. 한 장면에 튀는 불꽃 수를 묶어 후반에도 화면이 하얘지지 않게 한다
const HITCOL = { deung: '255,176,110', sun: '255,232,150', talis: '255,190,80', bell: '255,217,104', bean: '255,112,92', bolt: '165,215,255', blade: '185,225,255', drum: '255,205,120', fire: '110,205,255', fan: '175,235,255', tiger: '255,160,80', hen: '255,150,70', salt: '235,246,255', bow: '255,240,190', net: '150,215,255', top: '255,135,170', totem: '255,186,104', stars: '165,205,255', kite: '255,244,220', jar: '150,240,214', mudang: '255,205,90', seonbi: '172,146,255', geomgaek: '150,215,255', hunter: '255,226,150', herb: '170,226,128', duri: '255,170,84', gwangdae: '255,150,190', eobu: '135,212,255', dosa: '150,232,255', chasa: '196,150,255', sansin: '214,240,255' };
// 크게 맞힌 순간 아주 잠깐 멈춘다. 연달아 걸리면 끊겨 보여서 사이를 둔다
function hitstop(t, gap = 1.3) { if (G.time < G.stopAt) return; G.stop = t; G.stopAt = G.time + gap; }
function impact(e, src, crit, kx, ky) {
  if (G.en.length > 360 && !e.b.boss) return;      // 아주 많이 몰리면 번쩍임과 숫자만 남긴다
  e.jolt = .2; e.ja = kx || ky ? Math.atan2(ky, kx) : Math.atan2(e.y - G.p.y, e.x - G.p.x);
  if (e.spk > G.time || G.sparks >= (G.en.length > 140 ? 1 : 4) || !onScreen(e, 0)) return;
  e.spk = G.time + (G.en.length > 140 ? .3 : .12); G.sparks++; const col = HITCOL[src === 'skill' ? G.ch : src] || '255,236,190', y = e.y - e.r * .9;
  G.fx.push({ k: 'spark', x: e.x + rnd(-6, 6), y: y + rnd(-6, 6), r: (crit ? 42 : 27) + e.r * .3, a: e.ja, col, s: src, crit, seed: rnd(9), t: crit ? .3 : .22, T: crit ? .3 : .22 });
  for (let i = 0, n = G.en.length > 140 ? 1 : crit ? 6 : 2; i < n && G.parts.length < 260; i++) { const a = e.ja + rnd(-.7, .7), v = rnd(110, 290); G.parts.push({ x: e.x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, t: rnd(.2, .4), T: .4, r: rnd(1.400, crit ? 4 : 3), col: `rgb(${col})` }); }
}
function hurt(e, dmg, src, kx = 0, ky = 0) {
  if (e.dead) return;
  const h = e.par || e; if (h.dead) return;
  if (G.s.ink) { if (e.slow > 0) dmg *= 1 + G.s.ink * .12; if (Math.random() < G.s.ink * .07) e.slow = Math.max(e.slow || 0, 2.5); }
  if (G.s.brew && G.p.hp > G.s.hp * .8) dmg *= 1 + G.s.brew * .07;
  dmg *= G.s.dmg * rnd(.9, 1.1) * (1 + G.s.rage * (1 - G.p.hp / G.s.hp)); const crit = Math.random() < .05 + G.s.luck * .15 + G.s.crit; if (crit) dmg *= 2 + G.s.critd;
  if (h.b.ai === 'guard' && !(h.stun > 0) && !SHIELD.over.includes(src) && Math.cos((kx || ky ? Math.atan2(-ky, -kx) : Math.atan2(G.p.y - h.y, G.p.x - h.x)) - h.ga) > .35) { dmg *= SHIELD.cut; h.clang = .15; }
  if (h.st === 1) dmg *= STONE.cut;
  const real = Math.min(dmg, Math.max(0, h.hp)); G.by[src] = (G.by[src] || 0) + real;
  if (h.star && src !== 'stars') { h.star.sum += real; h.sg = (h.sg || 0) + real; }      // 별로 이어진 요괴끼리 나눌 몫
  h.hp -= dmg; e.hit = h.hit = .09; impact(e, src, crit, kx, ky);
  const w = h.b.heavy ?? 1, kk = h.elite ? .3 : w; h.kx += kx * kk; h.ky += ky * kk;
  if (h.type !== 'pot' && G.txt.length < 70) G.txt.push({ x: e.x + rnd(-8, 8), y: e.y - e.r * 1.5, s: Math.round(dmg), t: .6, T: .6, vx: rnd(-26, 26), crit });
  if (crit && onScreen(e, 0)) { if (G.en.length < 90) hitstop(.04); G.shake = Math.max(G.shake, .16); }
  Snd.play(crit ? 'crit' : 'hit'); if (h.hp <= 0) die(h);
}
// 요괴 체력에 견준 피해. 피해 강화나 치명타를 타지 않는다
function wound(e, dmg, src, cut = e.b.boss ? TRICK.tough.boss : e.elite ? TRICK.tough.elite : 1) {
  if (e.dead || e.par || e.type === 'pot') return;
  dmg *= cut;
  G.by[src] = (G.by[src] || 0) + Math.min(dmg, e.hp); e.hp -= dmg; e.hit = .09; impact(e, src, false, 0, 0);
  if (G.txt.length < 70) G.txt.push({ x: e.x + rnd(-8, 8), y: e.y - e.r * 1.5, s: Math.round(dmg), t: .6, T: .6, vx: rnd(-26, 26), crit: true });
  if (e.hp <= 0) die(e);
}
// 두목과 장독이 아닌 요괴를 한 점으로 끌어당긴다
function pull(x, y, r, k, dt) { near(x, y, r, e => { if (!e.b.boss && !e.par && e.type !== 'pot') { e.kx += (x - e.x) * dt * k; e.ky += (y - e.y) * dt * k; } }); }
// 청룡의 i 번째 마디가 있는 곳. 0 이 머리다. 주인공 둘레를 물결치며 돈다
const DRAGON = 26;
function dragonAt(i) { const d = G.dragon, a = d.a - i * .135, r = (158 + Math.sin(a * 3 + d.t) * 34) * Math.min(1, (TRICK.pearlT - d.t) * 1.6 + .15); return { x: G.p.x + Math.cos(a) * r, y: G.p.y - 26 + Math.sin(a) * r * .82, h: a + Math.PI / 2 }; }
function tricks(dt) {                 // 허수아비, 여우구슬, 용오름, 청심환, 여의주, 달 조각
  if (G.dragon) {
    const d = G.dragon; d.a += dt * 3.4;
    if ((d.tick -= dt) <= 0) { d.tick = .25; const hit = new Set(); for (let i = 0; i < DRAGON; i += 3) { const q = dragonAt(i); near(q.x, q.y + 20, 44, e => { hit.add(e); }); } for (const e of hit) wound(e, e.max * TRICK.pearl, 'pearl'); }
    if ((d.bolt -= dt) <= 0) { d.bolt = .35; const e = pick(nearest(24)); if (e) { G.fx.push({ k: 'bolt', x: e.x, y: e.y, r: 60, t: .28, T: .28, seed: rnd(99) }); G.shake = Math.max(G.shake, .2); Snd.play('bolt'); near(e.x, e.y, 60, q => wound(q, q.max * TRICK.pearlBolt, 'pearl')); } }
    if ((d.t -= dt) <= 0) G.dragon = null;
  }
  if (G.moon && (G.moon.t -= dt) <= 0) {
    const { x, y } = G.moon, r = TRICK.moonR; G.moon = null; G.shake = 1; G.flash = .7; Snd.play('boom'); burst(x, y - 10, '#fff3c4', 46);
    for (const [k, R, t] of [['slam', r, .8], ['ring', r, .6], ['ring', r * .6, .9]]) G.fx.push({ k, x, y, r: R, t, T: t, col: '255,240,190' });
    near(x, y, r, e => { const a = Math.atan2(e.y - y, e.x - x); if (!e.b.boss) { e.kx += Math.cos(a) * 380; e.ky += Math.sin(a) * 380; } wound(e, e.max * TRICK.moon, 'moon'); });
  }
  G.orb -= dt; if ((G.tonic -= dt) > 0) G.p.sk -= dt * 2;
  if (G.gale) {
    const g = G.gale, to = nearest(1, g.x, g.y)[0]; if (to) { const a = Math.atan2(to.y - g.y, to.x - g.x); g.x += Math.cos(a) * 85 * dt; g.y += Math.sin(a) * 85 * dt; }
    pull(g.x, g.y, TRICK.galeR, 16, dt); if ((g.tick -= dt) <= 0) { g.tick = .5; near(g.x, g.y, 80, e => wound(e, e.max * TRICK.gale, 'gale')); }
    if ((g.t -= dt) <= 0) G.gale = null;
  }
  if (G.doll && (G.doll.t -= dt) <= 0) {
    const { x, y } = G.doll, r = TRICK.dollR; G.doll = null; G.shake = .8; Snd.play('boom'); burst(x, y - 20, '#ffcf6a', 30); G.fx.push({ k: 'slam', x, y, r, t: .5, T: .5 });
    near(x, y, r, e => wound(e, e.max * TRICK.doll, 'doll'));
  }
  for (const q of G.pops.splice(0, 8)) { G.fx.push({ k: 'pop', x: q.x, y: q.y - 10, r: TRICK.orbR, t: .3, T: .3 }); near(q.x, q.y, TRICK.orbR, e => wound(e, q.dmg, 'orb')); }
}
function die(e) {
  e.dead = true;
  if (e.type === 'pot') { burst(e.x, e.y - 10, '#b8734a', 10); dropItem(e.x, e.y); Snd.play('kill'); return; }
  if (e.fake) { burst(e.x, e.y - e.r, '#d9c7ff', 6); Snd.play('kill'); return; }      // 가짜는 아무것도 남기지 않는다
  G.kills++; G.trN++; Snd.play('kill'); if (pact('hunger')) G.p.hp = Math.min(G.s.hp, G.p.hp + PACT.feed);
  const jar = G.wep.find(w => w.id === 'jar'); if (jar && Math.hypot(e.x - G.p.x, e.y - G.p.y) < JAR.reach) jar.soul = (jar.soul || 0) + 1;
  if (G.orb > 0 && !e.b.boss && !e.elite && G.pops.length < 80) G.pops.push({ x: e.x, y: e.y, dmg: e.max * TRICK.orb });
  burst(e.x, e.y - e.r, { wisp: '#8ff0ee', egg: '#f5ecdc', gangsi: '#a9c79a', water: '#6cc9b5', shade: '#8f74c9', beom: '#f4f1ff', bulga: '#ffd968', jelly: '#d9b8ff', fish: '#dfeefa', crab: '#ff9a6c', turtle: '#8fc79a', mask: '#ff9a7c', lantern: '#ffcf7a', statue: '#c4c0d2' }[e.type] || '#cdbfe6', e.b.boss ? 60 : e.elite ? 24 : 6);
  G.fx.push({ k: 'soul', x: e.x, y: e.y, t: .5, T: .5, e, a: e.ja ?? 0 });
  if (e.type === 'bulga') {
    for (let i = 0, m = Math.ceil((e.meal || 0) * EATER.back), n = Math.min(8, m); i < n; i++) gem(e.x + rnd(-40, 40), e.y + rnd(-30, 30), m / n);
    for (let i = 0; i < Math.min(30, (e.gold || 0) + EATER.coins); i++) G.items.push({ k: 'coin', x: e.x + rnd(-50, 50), y: e.y + rnd(-40, 40), t: 0 });
  }
  if (e.b.boss || e.elite) {
    G.shake = Math.max(G.shake, .5); hitstop(.09, .6); G.fx.push({ k: 'rays', x: e.x, y: e.y - e.r * .6, r: e.b.boss ? 330 : 170, t: .7, T: .7 }); if (e.b.boss) G.fx.push({ k: 'slam', x: e.x, y: e.y, r: 230, t: .5, T: .5 }); G.fx.push({ k: 'ring', x: e.x, y: e.y - e.r * .6, r: e.b.boss ? 300 : 130, t: .45, T: .45, col: '255,214,140' });
    G.items.push({ k: 'chest', x: e.x, y: e.y, n: e.b.boss ? 3 : 1, forge: e.b.boss && G.endless, t: 0 });
    for (let i = 0; i < (e.b.boss ? 14 : 5); i++) G.items.push({ k: 'coin', x: e.x + rnd(-50, 50), y: e.y + rnd(-40, 40), t: 0 });
    gem(e.x, e.y + 10, (e.xp || e.b.xp) * (e.elite ? 10 : 1));
    if (e.b.boss) { G.shake = 1; G.flash = .5; G.slow = .7; Snd.play('boom'); for (const s of G.en) if (s.par === e) { s.dead = true; burst(s.x, s.y, '#6cc9b5', 8); } G.bad.length = 0; G.zones = []; }
  } else {
    gem(e.x, e.y, e.b.xp);
    if (Math.random() < .022 * G.s.gold) G.items.push({ k: 'coin', x: e.x, y: e.y, t: 0 });
    else if (Math.random() < .0022 * (1 + G.s.luck)) dropItem(e.x, e.y, true);
  }
}
function dropItem(x, y, rare) {
  const w = rare ? { cake: 5.5, lode: 2, bomb: 1.300, ice: 1.300, ward: 1, zeal: 1.300, dew: .6, doll: 1, ledger: .8, orb: 1, club: .8, gale: .9, tonic: .9, pearl: .7, moon: .7 } : { coin: 5, cake: 5.5, lode: 1.200, bomb: 1, ice: 1, ward: 1, zeal: 1.300, dew: .7, doll: 1, ledger: .8, orb: 1, club: .8, gale: .9, tonic: .9, pearl: .7, moon: .7 };
  if (pact('hunger')) w.cake = w.dew = 0; const k = roll(w);
  if (k === 'coin') for (let i = 0; i < 3; i++) G.items.push({ k, x: x + rnd(-18, 18), y: y + rnd(-14, 14), t: 0 }); else G.items.push({ k, x, y, t: 0 });
}
function gem(x, y, v) {
  if (G.gems.length > 380) {   // 너무 많이 쌓이면 가장 멀리 두고 온 둘을 합친다. 방금 잡은 자리에는 늘 새 구슬이 떨어진다
    let a = null, b = null, da = -1, db = -1;
    for (const g of G.gems) if (!g.go) { const d = (g.x - G.p.x) ** 2 + (g.y - G.p.y) ** 2; if (d > da) { b = a; db = da; a = g; da = d; } else if (d > db) { b = g; db = d; } }
    if (b) { b.v += a.v; G.gems.splice(G.gems.indexOf(a), 1); }
  }
  G.gems.push({ x: x + rnd(-8, 8), y: y + rnd(-6, 6), v, go: 0 });
}
function burst(x, y, col, n) { for (let i = 0; i < n && G.parts.length < 420; i++) { const a = rnd(TAU), v = rnd(30, 190); G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: rnd(.25, .65), T: .65, r: rnd(1.500, 4), col }); } }

function hitPlayer(d) {
  const p = G.p; if (p.ward > 0 || p.dash > 0 || p.inv > 0 || G.state !== 'play' || G.flash > 1) return;
  d = Math.max(1, d - G.s.armor) * (1 + G.vow * ALTAR.vow) * (pact('rope') ? PACT.hurt : 1); p.hp -= d; p.inv = .55; p.hurt = .3; G.shake = Math.max(G.shake, .45); Snd.play('hurt');
  G.txt.push({ x: p.x, y: p.y - 60, s: '-' + Math.round(d), t: .8, bad: 1 }); burst(p.x, p.y - 20, '#ff6a55', 8);
  if (G.s.mirror) { G.fx.push({ k: 'ring', x: p.x, y: p.y, r: 130, t: .3, T: .3, col: '160,235,215' }); near(p.x, p.y, 130, e => { const a = Math.atan2(e.y - p.y, e.x - p.x); hurt(e, G.s.mirror * (1 + G.t / 240), 'mirror', Math.cos(a) * 260, Math.sin(a) * 260); }); }
  if (p.hp <= 0) {
    if (G.kid?.st === 'guard') { burst(G.kid.x, G.kid.y - 20, '#bfe6ff', 40); G.kid = null; G.kidT = Infinity; p.hp = G.s.hp * KID.save; p.inv = 3; blast(300, 100, 'kid'); toast('안녕', '혼령이 대신 막아 주고 떠났다'); return; }
    if (G.revives > 0) { G.revives--; G.pawned++; calc(); rise(); }
    else { p.hp = 0; G.state = 'dying'; G.dieT = 1.500; Snd.play('dead'); }
  }
}
function rise() { G.p.hp = G.s.hp * .6; G.p.inv = 3; blast(320, 120, '환생'); toast('환생', '한 번 더 일어선다'); }
function blast(r, dmg, src) {
  G.fx.push({ k: 'ring', x: G.p.x, y: G.p.y, r, t: .5, T: .5, col: '255,220,140' }, { k: 'rays', x: G.p.x, y: G.p.y - 20, r: Math.min(420, r), t: .7, T: .7 }); G.shake = .8; Snd.play('boom');
  for (const e of G.en) if (!e.dead && e.type !== 'pot' && Math.hypot(e.x - G.p.x, e.y - G.p.y) < r) { const a = Math.atan2(e.y - G.p.y, e.x - G.p.x); hurt(e, dmg, src, Math.cos(a) * 420, Math.sin(a) * 420); }
}
let toast = () => {};                  // ui.js 가 채운다

// ---------- 기술 ----------
// 저승으로 바로 데려간다. 두목과 우두머리에게는 쓰지 않는다
function carry(e, src = 'skill') { G.by[src] = (G.by[src] || 0) + Math.max(0, e.hp); G.fx.push({ k: 'ring', x: e.x, y: e.y - e.r, r: 46, t: .35, T: .35, col: '196,150,255' }); burst(e.x, e.y - e.r, '#c79bff', 6); die(e); }
function clones(dt) {                // 분신: 양옆에 붙어 다니며 가까운 요괴를 쏜다
  const p = G.p, k = 1 + G.t / 200;
  for (const c of G.clones) {
    c.t -= dt; c.cast -= dt; const q = 1 - Math.exp(-dt * 9); c.x += (p.x + c.s * 70 - c.x) * q; c.y += (p.y + 6 - c.y) * q;
    if ((c.cd -= dt) <= 0) { const e = nearest(1, c.x, c.y)[0]; c.cd = e ? CLONE.cd : .2; if (e) { const a = Math.atan2(e.y - 14 - c.y + 22, e.x - c.x); c.cast = .25; c.face = Math.cos(a) < 0 ? -1 : 1; G.shots.push({ k: 'spell', x: c.x, y: c.y - 22, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, r: 17, dmg: CLONE.dmg * k, pc: 3, t: 1.2, src: 'skill', hit: new Set }); } }
    if (c.t <= 0) burst(c.x, c.y - 24, '#e8f6ff', 14);
  }
  G.clones = G.clones.filter(c => c.t > 0);
}
function roar(k) {                   // 백호의 포효
  const p = G.p; Snd.play('tiger'); G.shake = Math.max(G.shake, .5); G.fx.push({ k: 'ring', x: p.x, y: p.y, r: RIDE.reach, t: .45, T: .45, col: HITCOL.sansin });
  near(p.x, p.y, RIDE.reach, e => { if (e.type === 'pot') return; const a = Math.atan2(e.y - p.y, e.x - p.x); hurt(e, RIDE.shout * k, 'skill', Math.cos(a) * 200, Math.sin(a) * 200); if (!e.b.boss && !e.par) e.stun = Math.max(e.stun || 0, RIDE.stun); });
}
function riding(dt) {                // 백호를 탄 동안: 더 빨리 달리고, 다치지 않고, 닿는 요괴를 들이받는다
  const r = G.ride, p = G.p, k = 1 + G.t / 200; if (!r) return;
  if ((r.t -= dt) <= 0) { G.ride = null; p.inv = Math.max(p.inv, .8); burst(p.x, p.y - 20, '#ffffff', 24); return; }
  p.ward = Math.max(p.ward, .1); if (p.moving) { const v = 142 * G.s.move * RIDE.speed * Math.min(1, Math.hypot(input.x, input.y)) * dt; p.x += p.fx * v; p.y += p.fy * v; }
  near(p.x, p.y, RIDE.r, e => { if (e.rd > G.t) return; e.rd = G.t + RIDE.beat; const a = Math.atan2(e.y - p.y, e.x - p.x); hurt(e, RIDE.dmg * k, 'skill', Math.cos(a) * 380, Math.sin(a) * 380); });
  if ((r.roar -= dt) <= 0) { r.roar = RIDE.roar; roar(k); }
}
function skill() {
  const p = G.p, k = 1 + G.t / 200; if (G.state !== 'play' || p.sk > 0) return false;
  p.sk = p.skT = SKILLS[G.ch].cd * (1 - G.s.skill); p.cast = .5; G.shake = Math.max(G.shake, .4);
  const all = (r, f) => { for (const e of G.en) if (!e.dead && e.type !== 'pot' && Math.hypot(e.x - p.x, e.y - p.y) < r) f(e, Math.atan2(e.y - p.y, e.x - p.x)); };
  const show = (r, T, o) => G.fx.push({ k: 'cast', ch: G.ch, x: p.x, y: p.y, r, t: T, T, ...o });
  if (G.ch === 'mudang') {
    Snd.play('evo'); p.hp = Math.min(G.s.hp, p.hp + 25); G.txt.push({ x: p.x, y: p.y - 60, s: '+25', t: .9, heal: 1 }); show(270, 1.500);
    all(270, e => { hurt(e, 45 * k, 'skill'); if (!e.b.boss && !e.par) e.stun = 3; });
  } else if (G.ch === 'seonbi') {
    Snd.play('drum'); Snd.play('blade'); show(430, .8); G.bad.length = 0;
    all(430, (e, a) => { hurt(e, 55 * k, 'skill', Math.cos(a) * 620, Math.sin(a) * 620); e.slow = 5; });
  } else if (G.ch === 'hunter') {
    Snd.play('fan'); show(190, 1.200); const c = nearest(60); G.rain = []; for (let i = 0; i < 18; i++) { const e = c.length ? c[i % c.length] : null; G.rain.push({ e, x: e ? e.x : p.x + rnd(-300, 300), y: e ? e.y : p.y + rnd(-200, 200), t: .25 + i * .06, dmg: 62 * k }); }
  } else if (G.ch === 'herb') {
    Snd.play('fire'); show(185, 1.300); p.hp = Math.min(G.s.hp, p.hp + 30); G.txt.push({ x: p.x, y: p.y - 60, s: '+30', t: .9, heal: 1 }); G.fires.push({ x: p.x, y: p.y, r: 185, dmg: 9 * k, t: 6, T: 6, tick: 0, herb: 1 });
  } else if (G.ch === 'duri') {
    Snd.play('boom'); G.shake = 1; show(235, 1.200); burst(p.x, p.y, '#e8c08a', 26);
    all(235, (e, a) => { hurt(e, 95 * k, 'skill', Math.cos(a) * 760, Math.sin(a) * 760); if (!e.b.boss && !e.par) e.stun = .8; }); for (let i = 0; i < 4; i++) G.items.push({ k: 'coin', x: p.x + rnd(-70, 70), y: p.y + rnd(-60, 60), t: 0 });
  } else if (G.ch === 'gwangdae') {
    Snd.play('drum'); Snd.play('evo'); show(DANCE.r, 1.500);
    all(DANCE.r, e => { hurt(e, 30 * k, 'skill'); if (!e.b.boss && !e.par) { e.charm = e.elite ? DANCE.elite : DANCE.t; e.foe = null; e.da = e.hunt = e.veil = 0; } });
  } else if (G.ch === 'eobu') {
    // 묶인 요괴가 몸을 지나 끌려오므로 그동안은 다치지 않는다
    Snd.play('fan'); Snd.play('drum'); p.ward = Math.max(p.ward, HAUL.t); const x = p.x + p.fx * HAUL.off, y = p.y + p.fy * HAUL.off;
    show(HAUL.r, HAUL.t, { x, y }); near(x, y, HAUL.r, e => { hurt(e, 35 * k, 'skill'); }); G.nets.push({ x, y, r: HAUL.r, t: HAUL.t, T: HAUL.t, dmg: 85 * k, evo: 1, haul: 1 });
  } else if (G.ch === 'dosa') {
    Snd.play('evo'); Snd.play('fan'); show(150, 1); p.inv = Math.max(p.inv, 1); G.clones = [-1, 1].map(s => ({ s, x: p.x, y: p.y, t: CLONE.t, cd: .3 + s * .1, cast: 0, face: s })); burst(p.x, p.y - 26, '#e8f6ff', 20);
  } else if (G.ch === 'chasa') {
    Snd.play('bell'); Snd.play('drum'); show(CHAIN.r, 1.2); let n = 0;
    all(CHAIN.r, (e, a) => {
      if (!e.b.boss && !e.par && !e.elite && e.hp < e.max * CHAIN.cut) { n++; carry(e); return; }
      hurt(e, 65 * k, 'skill'); if (!e.b.boss && !e.par) { const d = Math.hypot(e.x - p.x, e.y - p.y), v = Math.max(0, d - 90) * 6.5; e.kx -= Math.cos(a) * v; e.ky -= Math.sin(a) * v; e.stun = CHAIN.stun; }
    });
    const h = Math.min(30, n * 3); if (h) { p.hp = Math.min(G.s.hp, p.hp + h); G.txt.push({ x: p.x, y: p.y - 60, s: '+' + h, t: .9, heal: 1 }); }
  } else if (G.ch === 'sansin') {
    show(RIDE.reach, 1.2); G.ride = { t: RIDE.t, roar: RIDE.roar }; p.ward = Math.max(p.ward, .1); burst(p.x, p.y - 20, '#ffffff', 24); roar(k);
  } else { Snd.play('blade'); Snd.play('fan'); p.dash = .24; p.inv = Math.max(p.inv, .5); p.dhit = new Set; p.dx = p.fx; p.dy = p.fy; show(270, .6, { a: Math.atan2(p.fy, p.fx) }); }
  return true;
}

// ---------- 무기 ----------
// 사거리 안에 요괴가 있으면 그쪽을, 없으면 걷던 쪽을 겨눈다
const aim = (p, r) => { const e = nearest(1)[0]; return e && Math.hypot(e.x - p.x, e.y - p.y) < r ? Math.atan2(e.y - p.y, e.x - p.x) : Math.atan2(p.fy, p.fx); };
const FIRE = {
  talis(w, s, p) {
    const ts = nearest(s.n + G.s.amt); if (!ts.length) return .2; Snd.play('talis');
    for (let i = 0; i < s.n + G.s.amt; i++) {
      const e = ts[i % ts.length], a = Math.atan2(e.y - p.y, e.x - p.x) + rnd(-.5, .5);
      G.shots.push({ k: 'talis', x: p.x, y: p.y - 20, vx: Math.cos(a) * 380, vy: Math.sin(a) * 380, tg: e, r: 11, dmg: s.dmg, pc: s.pierce, t: 2.200, src: w.id, boom: w.evo, hit: new Set });
    }
  },
  bean(w, s, p) {
    Snd.play('bean'); const n = s.n + G.s.amt * 2, base = aim(p, 380);
    for (let i = 0; i < n; i++) { const a = w.evo ? w.a + i / n * TAU : base + (i - (n - 1) / 2) * .13 + rnd(-.04, .04), v = rnd(390, 480); G.shots.push({ k: 'bean', x: p.x, y: p.y - 16, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 8, dmg: s.dmg, pc: s.pierce, t: .85, src: w.id, hit: new Set }); }
    w.a += .2;
  },
  bolt(w, s) {
    const c = G.en.filter(e => !e.dead && e.type !== 'pot' && onScreen(e, -10)); if (!c.length) return .2; Snd.play('bolt');
    for (let i = 0; i < s.n + G.s.amt; i++) strike(pick(c), s, w.evo ? 3 : 0, w.id);
  },
  blade(w, s, p) {
    Snd.play('blade'); const r = s.r * G.s.area, a = aim(p, r * 1.5), n = 1 + G.s.amt;
    for (let i = 0; i < (w.evo ? 1 : n); i++) {
      const dir = a + i * Math.PI, half = w.evo ? Math.PI : 1.15 + (i > 1 ? .4 : 0);
      G.fx.push({ k: 'slash', a: dir, h: half, r, t: .26, T: .26, side: w.a & 1 });
      near(p.x, p.y, r, e => { let d = Math.atan2(e.y - p.y, e.x - p.x) - dir; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) < half || Math.hypot(e.x - p.x, e.y - p.y) < 34) { hurt(e, s.dmg, w.id, Math.cos(dir + d) * 210, Math.sin(dir + d) * 210); if (w.evo) p.hp = Math.min(G.s.hp, p.hp + .16); } });
    }
    w.a++;
  },
  drum(w, s) { w.q = 1 + w.evo + G.s.amt; w.qt = 0; },
  fire(w, s, p) {
    Snd.play('fire');
    for (let i = 0; i < s.n + G.s.amt; i++) { const e = pick(nearest(12)), a = rnd(TAU), d = rnd(30, 120), x = e && i ? e.x : p.x + Math.cos(a) * d, y = e && i ? e.y : p.y + Math.sin(a) * d * .8; G.fires.push({ x, y, r: s.r * G.s.area, dmg: s.dmg, t: 3.400, T: 3.400, tick: 0, evo: w.evo }); }
  },
  tiger(w, s, p) {
    Snd.play('tiger'); const n = s.n + (G.s.amt > 1), ts = nearest(n * 3);
    for (let i = 0; i < n; i++) { const e = ts[i * 3] || ts[0], a = (e ? Math.atan2(e.y - p.y, e.x - p.x) : Math.atan2(p.fy, p.fx)) + (e && ts[i * 3] ? 0 : i * 1.300); G.shots.push({ k: 'tiger', x: p.x - Math.cos(a) * 60, y: p.y - Math.sin(a) * 60, vx: Math.cos(a) * 470, vy: Math.sin(a) * 470, r: s.r * G.s.area, dmg: s.dmg, pc: 999, t: 1.350, src: w.id, evo: w.evo, hit: new Set }); }
  },
  salt(w, s, p) {
    const c = nearest(40); if (!c.length) return .2; Snd.play('bean');
    for (let i = 0; i < s.n + G.s.amt; i++) { const e = pick(c); G.lobs.push({ x0: p.x, y0: p.y - 24, x: e.x + rnd(-14, 14), y: e.y + rnd(-14, 14), t: 0, T: .45 + i * .06, r: s.r * G.s.area, dmg: s.dmg, evo: w.evo }); }
  },
  bow(w, s, p) {
    const c = nearest(60); if (!c.length) return .2; Snd.play('talis'); const e = c.reduce((a, b) => (b.par || b).hp > (a.par || a).hp ? b : a), b = Math.atan2(e.y - p.y, e.x - p.x), n = s.n + G.s.amt;
    for (let i = 0; i < n; i++) { const a = b + (i - (n - 1) / 2) * .11; G.shots.push({ k: 'arrow', x: p.x, y: p.y - 18, vx: Math.cos(a) * 760, vy: Math.sin(a) * 760, r: 11, dmg: s.dmg, pc: s.pierce, t: 1.100, src: w.id, evo: w.evo, hit: new Set }); }
  },
  net(w, s, p) {
    const c = nearest(60); if (!c.length) return .2; Snd.play('fan');
    for (let i = 0; i < s.n + G.s.amt; i++) {      // 몇 곳을 살펴 가장 붐비는 데에 던진다
      const e = crowd(c, 80);
      G.lobs.push({ k: 'net', x0: p.x, y0: p.y - 24, x: e.x, y: e.y, t: 0, T: .4 + i * .08, r: s.r * G.s.area, dmg: s.dmg, evo: w.evo });
    }
  },
  top(w, s, p) {
    const c = nearest(12); if (!c.length) return .2; Snd.play('fan');
    for (let i = 0; i < s.n + G.s.amt; i++) { const e = c[i % c.length], a = Math.atan2(e.y - p.y, e.x - p.x); G.shots.push({ k: 'top', x: p.x, y: p.y - 6, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, r: 15 * G.s.area, dmg: s.dmg, pc: s.hop, t: 5, src: w.id, evo: w.evo, hit: new Set }); }
  },
  totem(w, s, p) {
    Snd.play('drum'); const n = s.n + G.s.amt, off = w.a += 1.1;
    for (let i = 0; i < n; i++) {
      const a = off + i / n * TAU, d = i ? 120 : 0, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d * .8, q = { x, y, r: s.r * G.s.area, dmg: s.dmg, t: TOTEM.t, T: TOTEM.t, tick: .2 + i * .12, lt: .3, evo: w.evo };
      if (w.evo) { const c = Math.cos(a) * TOTEM.gap, z = Math.sin(a) * TOTEM.gap * .8; q.x -= c; q.y -= z; q.x2 = x + c; q.y2 = y + z; }
      G.posts.push(q); burst(q.x, q.y, '#d9b88c', 6);
    }
  },
  stars(w, s) {
    const c = nearest(60).filter(e => !e.par && !e.fake && !(e.star?.t > 0)); if (!c.length) return .2; Snd.play('bell');
    for (let k = 0; k <= w.evo && c.length; k++) {      // 가장 튼튼한 요괴에서 시작해 가까운 요괴로 잇는다
      let e = c.reduce((a, b) => b.hp > a.hp ? b : a); const list = [], n = Math.min(7, s.n + G.s.amt);
      while (e && list.length < n) { list.push(e); c.splice(c.indexOf(e), 1); let to = null, b = STARS.reach ** 2; for (const q of c) { const d = (q.x - e.x) ** 2 + (q.y - e.y) ** 2; if (d < b) { b = d; to = q; } } e = to; }
      const g = { list, w, t: STARS.t, T: STARS.t, tick: .25, sum: 0, share: s.share / 100, dmg: s.dmg, evo: w.evo };
      for (const q of list) { hurt(q, s.dmg, 'stars'); q.star = g; q.sg = 0; } G.stars.push(g);
    }
  },
  deung(w, s, p) {
    const c = nearest(60); if (!c.length) return .2; Snd.play('fire');
    for (let i = 0; i < s.n + G.s.amt; i++) { const e = crowd(c, 85); G.lamps.push({ x0: p.x, y0: p.y - 30, x: e.x + (i && rnd(-30, 30)), y: e.y + (i && rnd(-30, 30)), t: 0, T: DEUNG.fly + i * .13, r: s.r * G.s.area, dmg: s.dmg, evo: w.evo, ph: rnd(9) }); }
  },
  sun(w, s, p) {                          // 겨눈 쪽을 가운데 두고 부채꼴로 쓴다. 여러 줄기는 둘레에 고르게 나눈다
    if (!nearest(1).length) return .2; Snd.play('evo'); const n = s.n + G.s.amt, a = aim(p, 600), way = w.a++ & 1 ? 1 : -1;
    for (let i = 0; i < n; i++) G.beams.push({ a: a + i / n * TAU - way * SUN.sweep / 2, way, t: SUN.t, T: SUN.t, r: s.r * G.s.area, w: SUN.w * (w.evo ? 1.5 : 1) * G.s.area, dmg: s.dmg, moon: w.evo && i & 1, hit: new Set });
  },
  jar(w, s, p) {
    if (!((w.soul || 0) >= s.need)) return .05; const c = nearest(60); if (!c.length) return .2;
    w.soul = Math.min(w.soul - s.need, s.need * .5); Snd.play('fan');
    for (let i = 0; i < 1 + G.s.amt; i++) { const e = crowd(c, 90); G.lobs.push({ k: 'jar', x0: p.x, y0: p.y - 40, x: e.x, y: e.y, t: 0, T: .42 + i * .1, r: s.r * G.s.area * (i ? .75 : 1), dmg: s.dmg * (i ? .5 : 1), evo: w.evo }); }
  },
  fan(w, s, p) {
    Snd.play('fan'); const n = s.n + G.s.amt, e = nearest(1)[0], b = e ? Math.atan2(e.y - p.y, e.x - p.x) : Math.atan2(p.fy, p.fx);
    for (let i = 0; i < n; i++) { const a = b + (w.evo ? i / n * TAU : (i - (n - 1) / 2) * .5); G.shots.push({ k: 'fan', x: p.x, y: p.y - 14, vx: Math.cos(a) * 430, vy: Math.sin(a) * 430, r: s.r * G.s.area, dmg: s.dmg, pc: 999, t: 3, age: 0, src: w.id, evo: w.evo, hit: new Set, back: 0 }); }
  }
};
// 몇 곳을 살펴 가장 붐비는 데를 고른다
function crowd(c, r) { let e = null, best = -1; for (let j = 0; j < 5; j++) { const q = pick(c); let m = 0; near(q.x, q.y, r, () => { m++; }); if (m > best) { best = m; e = q; } } return e; }
// (x, y)에서 (X, Y)까지 이은 줄에 닿은 요괴마다 fn
function along(x, y, X, Y, r, fn) { const n = Math.max(1, Math.ceil(Math.hypot(X - x, Y - y) / 30)); for (let i = 0; i <= n; i++) near(x + (X - x) * i / n, y + (Y - y) * i / n, r, fn); }
function kites(w, s, dt) {            // 연: 크게 돌며 늦게 따라온다. 움직이면 줄이 그만큼 휩쓴다
  const p = G.p, n = s.n + G.s.amt, R = s.r * G.s.area, k = 1 - Math.exp(-dt * 7); w.a += dt * KITE.spin; w.fly ??= [];
  while (w.fly.length < n) w.fly.push({ x: p.x, y: p.y });
  w.fly.forEach((c, i) => {
    const way = w.evo && i & 1 ? -1 : 1, a = w.a * way + i / n * TAU; c.x += (p.x + Math.cos(a) * R - c.x) * k; c.y += (p.y - 14 + Math.sin(a) * R * .9 - c.y) * k; c.a = a;
    const cut = m => e => { if (e.kh > G.t) return; e.kh = G.t + KITE.beat; hurt(e, s.dmg * m, 'kite', -Math.sin(a) * way * 130, Math.cos(a) * way * 130); };
    near(c.x, c.y, 24, cut(1.5)); along(p.x, p.y - 20, c.x, c.y, 9, cut(1));
  });
}
function lasting(dt) {                // 세워 둔 장승, 이어 둔 별자리, 떠가는 연등, 거울 빛
  for (const l of G.lamps) if ((l.t += dt) >= l.T) {
    Snd.play('boom'); G.shake = Math.max(G.shake, .22); G.fx.push({ k: 'bloom', x: l.x, y: l.y - 16, r: l.r, t: .7, T: .7, seed: l.ph, evo: l.evo }); near(l.x, l.y, l.r, e => { const a = Math.atan2(e.y - l.y, e.x - l.x); hurt(e, l.dmg, 'deung', Math.cos(a) * 160, Math.sin(a) * 160); });
    if (l.evo) G.rains.push({ x: l.x, y: l.y, r: l.r * 1.05, dmg: l.dmg * DEUNG.part, t: DEUNG.rain, T: DEUNG.rain, tick: DEUNG.beat });
  }
  G.lamps = G.lamps.filter(l => l.t < l.T);
  for (const q of G.rains) { q.t -= dt; if ((q.tick -= dt) <= 0) { q.tick = DEUNG.beat; near(q.x, q.y, q.r, e => { hurt(e, q.dmg, 'deung'); }); } }
  G.rains = G.rains.filter(q => q.t > 0);
  for (const b of G.beams) {
    b.t -= dt; b.a += b.way * SUN.sweep / b.T * dt; const c = Math.cos(b.a), s = Math.sin(b.a), x = G.p.x, y = G.p.y - 14;
    near(x + c * b.r / 2, y + s * b.r / 2, b.r / 2, e => { if (b.hit.has(e)) return; const dx = e.x - x, dy = e.y - e.r * .5 - y, u = dx * c + dy * s; if (u > -10 && u < b.r + e.r && Math.abs(dx * s - dy * c) < b.w + e.r) { b.hit.add(e); hurt(e, b.dmg, 'sun', c * 140, s * 140); } });
  }
  G.beams = G.beams.filter(b => b.t > 0);
  for (const q of G.posts) {
    q.t -= dt; const two = q.evo ? [[q.x, q.y], [q.x2, q.y2]] : [[q.x, q.y]];
    if ((q.tick -= dt) <= 0) { q.tick = TOTEM.beat; q.cry = .25; for (const [x, y] of two) { G.fx.push({ k: 'shout', x, y, r: q.r, t: .35, T: .35 }); near(x, y, q.r, e => { const a = Math.atan2(e.y - y, e.x - x); hurt(e, q.dmg, 'totem', Math.cos(a) * 120, Math.sin(a) * 120); }); } }
    if (q.cry > 0) q.cry -= dt;
    if (q.evo && (q.lt -= dt) <= 0) { q.lt = .3; const hit = new Set; along(q.x, q.y, q.x2, q.y2, 20, e => { if (!hit.has(e)) { hit.add(e); hurt(e, q.dmg * TOTEM.line, 'totem'); } }); }
    if (q.t <= 0) for (const [x, y] of two) burst(x, y - 10, '#d9b88c', 6);
  }
  G.posts = G.posts.filter(q => q.t > 0);
  for (const g of G.stars) {
    g.t -= dt; const live = g.list.filter(e => !e.dead); if (live.length < 2 && g.t > 0) { g.t = 0; g.w.t = Math.min(g.w.t, .8); }      // 다 잡으면 곧 다시 잇는다
    if ((g.tick -= dt) <= 0 || g.t <= 0) { g.tick = .25; const sum = g.sum, own = live.map(e => e.sg); g.sum = 0; live.forEach(e => { e.sg = 0; }); if (sum > 0) live.forEach((e, i) => { const d = (sum - own[i]) * g.share; if (d >= 1) wound(e, d, 'stars', e.b.boss ? STARS.boss : 1); }); }
    if (g.t <= 0) { for (const e of g.list) if (e.star === g) e.star = null; if (g.evo) { Snd.play('boom'); for (const e of g.list) { const r = STARS.boom * G.s.area; G.fx.push({ k: 'pop', x: e.x, y: e.y - 10, r, t: .3, T: .3 }); near(e.x, e.y, r, q => { hurt(q, g.dmg * .7, 'stars'); }); } } }
  }
  G.stars = G.stars.filter(g => g.t > 0);
}
function strike(e, s, chain, src, from) {
  const r = s.r * G.s.area; G.fx.push({ k: 'bolt', x: e.x, y: e.y, r, t: .24, T: .24, from, seed: rnd(99) }); G.shake = Math.max(G.shake, .12);
  near(e.x, e.y, r, q => { hurt(q, s.dmg * (from ? .55 : 1), src); });
  if (chain) { let to; near(e.x, e.y, 190, q => { if (q !== e && q.type !== 'pot' && Math.random() < .3) { to = q; return true; } }); if (to) strike(to, s, chain - 1, src, { x: e.x, y: e.y }); }
}
// 수탉: 곁에 있다가 가까운 요괴에게 달려들어 쪼고 돌아온다
function hens(w, s, dt) {
  const p = G.p, n = s.n + (G.s.amt > 1); w.pets ??= [];
  while (w.pets.length < n) w.pets.push({ x: p.x, y: p.y, t: rnd(.6), ph: rnd(9), face: 1 });
  w.pets.forEach((c, i) => {
    c.t -= dt; c.ph += dt; if (Math.hypot(c.x - p.x, c.y - p.y) > 520) { c.x = p.x; c.y = p.y; c.tg = null; }
    if (c.tg && (c.tg.dead || Math.hypot(c.tg.x - p.x, c.tg.y - p.y) > 330)) c.tg = null;
    if (!c.tg && c.t <= 0) { const o = nearest(8, c.x, c.y).filter(e => Math.hypot(e.x - p.x, e.y - p.y) < 300); c.tg = o[i % Math.max(1, Math.min(3, o.length))] || null; }
    const a = G.time * .8 + i / n * TAU, tx = c.tg ? c.tg.x : p.x + Math.cos(a) * 52, ty = c.tg ? c.tg.y : p.y + Math.sin(a) * 36, dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy) || 1, v = c.tg ? 430 : Math.min(330, d * 5);
    c.mv = d > 8; if (c.mv) { c.x += dx / d * Math.min(d, v * dt); c.y += dy / d * Math.min(d, v * dt); if (Math.abs(dx) > 5) c.face = dx > 0 ? 1 : -1; }
    if (c.tg && d < c.tg.r + 16) { hurt(c.tg, s.dmg, w.id, dx / d * 120, dy / d * 120); if (w.evo) { const R = 58 * G.s.area; G.fx.push({ k: 'pop', x: c.x, y: c.y - 8, r: R, t: .25, T: .25 }); near(c.x, c.y, R, e => { if (e !== c.tg) hurt(e, s.dmg * .6, w.id); }); } c.tg = null; c.t = s.cd * G.s.cd; }
  });
}
function weapons(dt) {
  const p = G.p; if (p.zeal > 0) dt *= 2;
  for (const w of G.wep) {
    const s = wst(w);
    if (w.id === 'bell') {
      const n = s.n + G.s.amt, R = s.r * G.s.area; w.a += dt * 2.900; w.pos = [];
      for (let k = 0; k <= w.evo; k++) for (let i = 0; i < n; i++) {
        const a = (k ? -w.a * .8 : w.a) + i / n * TAU, r = R * (k ? 1.65 : 1), x = p.x + Math.cos(a) * r, y = p.y - 12 + Math.sin(a) * r; w.pos.push([x, y, a]);
        near(x, y, 15 * G.s.area, e => { if (e.hb <= 0) { e.hb = .42; const d = Math.atan2(e.y - p.y, e.x - p.x); hurt(e, s.dmg, w.id, Math.cos(d) * 150, Math.sin(d) * 150); } });
      }
      continue;
    }
    if (w.id === 'hen') { hens(w, s, dt); continue; }
    if (w.id === 'kite') { kites(w, s, dt); continue; }
    if (w.id === 'jar') w.soul = Math.min((w.soul || 0) + dt * JAR.slow, s.need * 2);      // 잡는 요괴가 없어도 천천히 찬다
    if (w.q > 0 && (w.qt -= dt) <= 0) { w.q--; w.qt = .22; Snd.play('drum'); G.waves.push({ x: p.x, y: p.y, r: 10, R: s.r * G.s.area, dmg: s.dmg, evo: w.evo, hit: new Set }); }
    if ((w.t -= dt) <= 0) { const miss = FIRE[w.id](w, s, p); w.t = miss || s.cd * G.s.cd; if (!miss && w.id === CHARS[G.ch].w) p.cast = .18; }
  }
  for (const q of G.waves) {
    q.r += dt * 520; near(q.x, q.y, Math.min(q.r, q.R), e => { if (!q.hit.has(e)) { q.hit.add(e); const a = Math.atan2(e.y - q.y, e.x - q.x); hurt(e, q.dmg, 'drum', Math.cos(a) * 330, Math.sin(a) * 330); if (q.evo && !e.b.boss && !e.par) e.stun = .7; } });
  }
  G.waves = G.waves.filter(q => q.r < q.R);
  if (p.zeal > 0) dt /= 2;               // 신명은 발사 간격만 줄인다
  lasting(dt);
  for (const l of G.lobs) if ((l.t += dt) >= l.T) {
    if (l.k === 'net') { const T = l.evo ? 2 : 1.3; G.nets.push({ x: l.x, y: l.y, r: l.r, t: T, T, dmg: l.dmg, evo: l.evo }); near(l.x, l.y, l.r, e => { hurt(e, l.dmg, 'net'); }); continue; }
    if (l.k === 'jar') {
      Snd.play('boom'); G.shake = Math.max(G.shake, .25); G.fx.push({ k: 'burstjar', x: l.x, y: l.y, r: l.r, t: .45, T: .45 }); burst(l.x, l.y, '#b8734a', 8); near(l.x, l.y, l.r, e => { const a = Math.atan2(e.y - l.y, e.x - l.x); hurt(e, l.dmg, 'jar', Math.cos(a) * 180, Math.sin(a) * 180); });
      if (l.evo) for (let i = 0; i < JAR.wisps; i++) { const a = i / JAR.wisps * TAU; G.shots.push({ k: 'ghost', x: l.x, y: l.y - 14, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, r: 13, dmg: l.dmg * .3, pc: 3, t: 2, src: 'jar', hit: new Set }); }
      continue;
    }
    G.fx.push({ k: 'salt', x: l.x, y: l.y, r: l.r, t: .4, T: .4 }); burst(l.x, l.y, '#ffffff', 9); Snd.play('salt');
    near(l.x, l.y, l.r, e => { hurt(e, l.dmg, 'salt'); e.slow = Math.max(e.slow || 0, 2.200); });
    if (l.evo) G.fires.push({ x: l.x, y: l.y, r: l.r * .9, dmg: l.dmg * .16, t: 4, T: 4, tick: .3, salt: 1 });
  }
  G.lobs = G.lobs.filter(l => l.t < l.T);
  for (const q of G.nets) {
    q.t -= dt; pull(q.x, q.y, q.r, 22, dt); near(q.x, q.y, q.r, e => { if (!e.b.boss && !e.par) { if (e.elite) e.slow = Math.max(e.slow || 0, .3); else e.stun = Math.max(e.stun, .1); } });
    if (q.t <= 0 && q.haul) { G.shake = .8; Snd.play('boom'); burst(q.x, q.y, '#8fd8ff', 26); G.fx.push({ k: 'cast', ch: 'splash', x: q.x, y: q.y, r: 200, t: .7, T: .7 }); near(q.x, q.y, 190, e => { hurt(e, q.dmg, 'skill'); }); }
    else if (q.t <= 0 && q.evo) { G.fx.push({ k: 'pop', x: q.x, y: q.y, r: q.r, t: .3, T: .3 }); near(q.x, q.y, q.r, e => { hurt(e, q.dmg * .8, 'net'); }); }
  }
  G.nets = G.nets.filter(q => q.t > 0);
  for (const s of G.shots) {
    s.t -= dt;
    if (s.k === 'talis' || s.k === 'ghost') {
      if (!s.tg || s.tg.dead || s.hit.has(s.tg)) { s.tg = null; let b = 1e9; near(s.x, s.y, 200, e => { if (e.type !== 'pot' && !s.hit.has(e)) { const d = (e.x - s.x) ** 2 + (e.y - s.y) ** 2; if (d < b) { b = d; s.tg = e; } } }); }
      if (s.tg) { const a = Math.atan2(s.tg.y - s.y, s.tg.x - s.x), k = 1 - Math.exp(-dt * 9); s.vx += (Math.cos(a) * 440 - s.vx) * k; s.vy += (Math.sin(a) * 440 - s.vy) * k; }
    } else if (s.k === 'fan' || s.k === 'spear') {
      if (s.k === 'spear' && s.back) for (const g of G.gems) if (!g.go && !g.v2 && Math.hypot(g.x - s.x, g.y - s.y) < 85) g.go = 200;
      s.age += dt; if (s.age > .42) { if (!s.back) { s.back = 1; s.hit.clear(); } const a = Math.atan2(p.y - 14 - s.y, p.x - s.x), k = 1 - Math.exp(-dt * 5), v = 340 + s.age * 260; s.vx += (Math.cos(a) * v - s.vx) * k; s.vy += (Math.sin(a) * v - s.vy) * k; if (Math.hypot(p.x - s.x, p.y - s.y) < 26) s.t = 0; }
      if (s.evo) near(s.x, s.y, 90, e => { if (!e.b.boss && !e.par) { e.kx += (s.x - e.x) * dt * 14; e.ky += (s.y - e.y) * dt * 14; } });
    }
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.t > 0) near(s.x, s.y, s.r, e => {
      if (s.hit.has(e)) return; s.hit.add(e); hurt(e, s.dmg * (s.k === 'arrow' && s.evo && (e.b.boss || e.par || e.elite) ? 2 : 1), s.src, s.vx * .28, s.vy * .28);
      if (s.boom) { G.fx.push({ k: 'pop', x: s.x, y: s.y, r: 46 * G.s.area, t: .22, T: .22 }); near(s.x, s.y, 46 * G.s.area, q => { if (q !== e) hurt(q, s.dmg * .5, s.src); }); }
      if (--s.pc <= 0) { s.t = 0; return true; }
      if (s.k === 'top') {                 // 방금 친 요괴를 뺀 가까운 요괴에게 튕긴다
        if (s.evo) { const R = 52 * G.s.area; G.fx.push({ k: 'pop', x: s.x, y: s.y, r: R, t: .2, T: .2 }); near(s.x, s.y, R, q => { if (q !== e) hurt(q, s.dmg * .4, s.src); }); }
        const c = []; near(s.x, s.y, 230, q => { if (q !== e && q.type !== 'pot') c.push(q); return c.length > 11; }); const to = c.length && pick(c), a = to ? Math.atan2(to.y - s.y, to.x - s.x) : rnd(TAU);
        s.vx = Math.cos(a) * 460; s.vy = Math.sin(a) * 460; s.hit = new Set([e]); return true;
      }
    });
  }
  G.shots = G.shots.filter(s => s.t > 0);
  for (const f of G.fires) {
    f.t -= dt; if (f.evo) { let to; near(f.x, f.y, 150, e => { if (e.type !== 'pot') { to = e; return true; } }); if (to) { const a = Math.atan2(to.y - f.y, to.x - f.x); f.x += Math.cos(a) * 75 * dt; f.y += Math.sin(a) * 75 * dt; } }
    if (f.herb && Math.hypot(p.x - f.x, p.y - f.y) < f.r) p.hp = Math.min(G.s.hp, p.hp + dt * 3);
    if ((f.tick -= dt) <= 0) { f.tick = .3; near(f.x, f.y, f.r, e => { hurt(e, f.dmg, f.herb ? 'skill' : f.salt ? 'salt' : 'fire'); if (f.salt || f.herb) e.slow = Math.max(e.slow || 0, .8); }); }
  }
  G.fires = G.fires.filter(f => f.t > 0);
  if (G.rain) { for (const a of G.rain) if ((a.t -= dt) <= 0) { if (a.e && !a.e.dead) { a.x = a.e.x; a.y = a.e.y; } G.fx.push({ k: 'arrowhit', x: a.x, y: a.y, r: 48, t: .3, T: .3 }); Snd.play('talis'); near(a.x, a.y, 48, e => { hurt(e, a.dmg, 'skill'); }); } G.rain = G.rain.filter(a => a.t > 0); }
}

// ---------- 요괴의 움직임 ----------
const shot = (x, y, a, v, dmg) => G.bad.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, dmg, t: 7 });
const ringShot = (e, n, v, off = 0) => { for (let i = 0; i < n; i++) shot(e.x, e.y - 20, off + i / n * TAU, v, e.dmg * .55); };
function zone(x, y, r, T, dmg) { G.zones.push({ x, y, r, t: T, T, dmg }); }

function bossAI(e, dt, a, d) {
  if (e.suck > 0) { e.suck -= dt; const f = Math.min(d, 92 * dt); G.p.x -= Math.cos(a) * f; G.p.y -= Math.sin(a) * f; }      // 용왕의 소용돌이
  const rage = e.hp < e.max * .45 ? 1.4 : 1; e.t -= dt * rage; let v = e.v * rage;
  if (e.dashT > 0) { e.dashT -= dt; e.vx = e.dx; e.vy = e.dy; if (Math.random() < .5) burst(e.x, e.y, '#ffb49a', 1); return; }
  if (e.wait > 0) { e.wait -= dt; e.vx = e.vy = 0; if (e.wait <= 0 && e.then) { const f = e.then; e.then = null; f(); } return; }
  if (e.type === 'dokkaebi' && e.t <= 0) {
    e.t = 3.200; e.n = (e.n || 0) + 1;
    if (e.n % 3) { const x = G.p.x + G.p.fx * 30 * G.p.moving, y = G.p.y + G.p.fy * 30 * G.p.moving; zone(x, y, 105, .95, e.dmg * 1.200); e.leap = { x0: e.x, y0: e.y, x, y, t: 0, T: .95 }; e.wait = 1.300; }
    else { e.wait = .5; for (let i = 0; i < 7; i++) foe('wisp', e.x + Math.cos(i) * 60, e.y + Math.sin(i) * 60); ringShot(e, 12, 150); }
  } else if (e.type === 'fox' && e.t <= 0) {
    e.t = 2.500; e.n = (e.n || 0) + 1;
    if (e.n % 3 === 0) { e.wait = .7; G.fx.push({ k: 'aim', x: e.x, y: e.y, a, t: .7, T: .7 }); e.then = () => { e.dashT = .7; e.dx = Math.cos(a) * 640; e.dy = Math.sin(a) * 640; }; }
    else if (e.n % 3 === 1) { e.wait = .5; ringShot(e, 18, 165, rnd(1)); } else { e.wait = .4; for (let i = -4; i <= 4; i++) shot(e.x, e.y - 20, a + i * .17, 230, e.dmg * .55); }
  } else if (e.type === 'reaper') {
    e.sp = (e.sp || 0) - dt; if (e.sp <= 0 && e.t > 1.200) { e.sp = .17; e.sa = (e.sa || 0) + .37; shot(e.x, e.y - 30, e.sa, 170, e.dmg * .5); shot(e.x, e.y - 30, e.sa + Math.PI, 170, e.dmg * .5); }
    if (e.t <= 0) { e.t = 4.500; burst(e.x, e.y - 40, '#b48cff', 24); const q = rnd(TAU); e.x = G.p.x + Math.cos(q) * 270; e.y = G.p.y + Math.sin(q) * 220; burst(e.x, e.y - 40, '#b48cff', 24); e.wait = .6; for (let i = 0; i < 5; i++) zone(G.p.x + (i ? rnd(-170, 170) : 0), G.p.y + (i ? rnd(-140, 140) : 0), 62, 1 + i * .12, e.dmg); }
  } else if (e.type === 'yama') {
    e.sp = (e.sp || 0) - dt; if (rage > 1 && e.sp <= 0) { e.sp = .3; e.sa = (e.sa || 0) + .53; for (let i = 0; i < 3; i++) shot(e.x, e.y - 40, e.sa + i * TAU / 3, 150, e.dmg * .45); }
    if (e.t <= 0) {
      e.t = 3.600; e.n = (e.n || 0) + 1; e.wait = .8; G.shake = Math.max(G.shake, .35);
      if (e.n % 3 === 1) for (let k = -1; k <= 1; k++) for (let i = 1; i <= 6; i++) zone(e.x + Math.cos(a + k * .5) * i * 88, e.y + Math.sin(a + k * .5) * i * 88, 48, .75 + i * .1, e.dmg);
      else if (e.n % 3 === 2) { ringShot(e, 22, 160, rnd(1)); e.then = () => ringShot(e, 22, 160, rnd(1)); }
      else { for (let i = 0; i < 6; i++) foe('yaksha', e.x + Math.cos(i * 1.050) * 80, e.y + Math.sin(i * 1.050) * 80); for (let i = 0; i < 8; i++) zone(G.p.x + Math.cos(i / 8 * TAU) * 150, G.p.y + Math.sin(i / 8 * TAU) * 150, 56, 1.300, e.dmg * .9); }
    }
  } else if (e.type === 'yongwang' && e.t <= 0) {
    e.t = 3.4; e.n = (e.n || 0) + 1; const p = G.p;
    if (e.n % 3 === 1) { e.wait = .7; for (let i = 0; i < 13; i++) zone(p.x + Math.cos(i * .95 + a) * i * 24, p.y + Math.sin(i * .95 + a) * i * 24, 54, .9 + i * .08, e.dmg * .9); }      // 물기둥이 소용돌이 모양으로 번진다
    else if (e.n % 3 === 2) { e.wait = .5; const b = rnd(TAU), c = Math.cos(b), s = Math.sin(b), g = Math.floor(rnd(-4, 5)); for (let i = -7; i <= 7; i++) if (Math.abs(i - g) > 1) shot(p.x - c * 420 - s * i * 62, p.y - 18 - s * 420 + c * i * 62, b, 185, e.dmg * .55); }      // 한 군데만 비어 있는 파도
    else { e.wait = e.suck = 1.7; zone(e.x, e.y, 135, 1.7, e.dmg * 1.1); G.fx.push({ k: 'ring', x: e.x, y: e.y, r: 330, t: .8, T: .8, col: '120,210,255' }); e.then = () => ringShot(e, 20, 165, rnd(1)); }
  } else if (e.type === 'imgeum' && e.t <= 0) {
    e.t = 3.3; e.n = (e.n || 0) + 1; const p = G.p, x = p.x + p.fx * 30 * p.moving, y = p.y + p.fy * 30 * p.moving;
    if (e.n % 4 === 1) { zone(x, y, 115, .95, e.dmg * 1.2); e.leap = { x0: e.x, y0: e.y, x, y, t: 0, T: .95 }; e.wait = 1.2; e.then = () => ringShot(e, 18, 170, rnd(1)); }
    else if (e.n % 4 === 2) { e.wait = .8; G.shake = Math.max(G.shake, .4); for (let k = 0; k < 8; k++) for (let i = 1; i <= 5; i++) zone(e.x + Math.cos(a + k * TAU / 8) * i * 86, e.y + Math.sin(a + k * TAU / 8) * i * 86, 42, .75 + i * .12, e.dmg * .9); }      // 방망이로 땅을 쳐 여덟 갈래로 가른다
    else if (e.n % 4 === 3) { e.wait = .6; burst(e.x, e.y - 40, '#ffb08a', 24); if (G.en.length < 290) for (let i = 0; i < 5; i++) foe('mask', e.x + Math.cos(i * TAU / 5) * 85, e.y + Math.sin(i * TAU / 5) * 85); if (rage > 1) { G.dark = 5; Snd.play('dead'); } }
    else { e.wait = .8; const f = o => { for (let i = -4; i <= 4; i++) shot(e.x, e.y - 30, a + (i + o) * .19, 215, e.dmg * .55); }; f(0); e.then = () => f(.5); }
  } else if (e.type === 'imugi') {
    // 크게 휘돌며 스쳐 지나간다
    e.h ??= a; let da = Math.atan2(Math.sin(a - e.h), Math.cos(a - e.h)); e.h += clamp(da, -1.500 * dt, 1.500 * dt) * (d < 150 ? .15 : 1); v *= d > 420 ? 1.7 : 1.150;
    e.vx = Math.cos(e.h) * v; e.vy = Math.sin(e.h) * v;
    if (e.t <= 0) { e.t = 3.100; e.n = (e.n || 0) + 1; if (e.n % 2) for (let i = -5; i <= 5; i++) shot(e.x, e.y, a + i * .13, 235, e.dmg * .5); else for (let i = 0; i < 7; i++) zone(G.p.x + (i ? rnd(-230, 230) : 0), G.p.y + (i ? rnd(-170, 170) : 0), 58, 1.050 + i * .09, e.dmg * .9); }
    return;
  }
  e.vx = Math.cos(a) * v; e.vy = Math.sin(a) * v;
}
function foes(dt) {
  const p = G.p, ice = G.freeze > 0;
  for (const e of G.en) {
    if (e.dead) continue;
    e.hit -= dt; e.jolt -= dt; e.hb -= dt; e.born -= dt; if (e.clang > 0) e.clang -= dt; e.ph += dt * (e.slow > 0 ? .55 : 1); if (e.slow > 0) e.slow -= dt;
    if (e.type === 'pot') { if (Math.hypot(e.x - p.x, e.y - p.y) > VIEW.w * 1.3) e.dead = true; continue; }
    if (e.par) { const h = e.par.hist, q = h[Math.min(h.length - 1, e.idx)]; if (q) { e.x = q[0]; e.y = q[1]; } }
    else {
      const far = Math.hypot(p.x - e.x, p.y - e.y), q = G.doll && !e.b.boss && Math.hypot(G.doll.x - e.x, G.doll.y - e.y) < 560 ? G.doll : p;
      const dx = q.x - e.x, dy = q.y - e.y, d = Math.hypot(dx, dy) || 1, a = Math.atan2(dy, dx);
      if (Math.abs(dx) > 6) e.face = dx > 0 ? 1 : -1;
      const held = (ice && !e.b.boss) || e.stun > 0; e.stun -= dt;
      if (held) e.vx = e.vy = 0;
      else if (e.charm > 0) charmed(e, dt);
      else if (e.b.boss) bossAI(e, dt, a, d);
      else {
        let v = e.v; const ai = e.b.ai;
        if (ai === 'line') { v = e.v; e.vx = Math.cos(e.dir) * v; e.vy = Math.sin(e.dir) * v; e.face = e.vx > 0 ? 1 : -1; }
        else {
          if (ai === 'zig') { e.t -= dt; if (e.t < 0) { e.t = rnd(.5, 1.200); e.za = d > 90 ? rnd(-.95, .95) : 0; } v *= Math.sin(e.ph * 5) > -.4 ? 1.300 : .25; }
          else if (ai === 'hop') v *= Math.max(0, Math.sin(e.ph * 6)) * 2.100;
          else if (ai === 'dash') { e.t -= dt; if (e.t < 0 && e.t > -.45) v = 0; else if (e.t <= -.45 && e.t > -.95) { v = 330; if (!e.da) e.da = a; } else if (e.t <= -.95) { e.t = rnd(2.200, 3.500); e.da = 0; } }
          else if (ai === 'stalk') {         // 숨어서 다가온다 → 웅크린다(이때 보인다) → 덮친다 → 숨을 고른다
            e.t -= dt;
            if (e.hunt) { if (e.t > .4) v = 0; else if (e.t > 0) { v = 440; if (!e.da) e.da = a; } else { e.hunt = 0; e.da = 0; e.t = 2.4; } }
            else if (e.t > 0) v *= .55; else { v *= 1.35; if (d < 175) { e.hunt = 1; e.t = .95; } }
            e.veil = clamp((e.veil || 0) + (!e.hunt && e.t <= 0 ? dt * 1.6 : -dt * 7), 0, 1);
          }
          else if (ai === 'guard') { e.ga ??= a; e.ga += clamp(Math.atan2(Math.sin(a - e.ga), Math.cos(a - e.ga)), -SHIELD.turn * dt, SHIELD.turn * dt); }      // 방패는 천천히 돈다
          else if (ai === 'mask') split(e, dt, a, d);
          else if (ai === 'lamp') { if (G.dark > 0) v *= 1.75; }
          else if (ai === 'stone') {         // st 0: 화면에 들어올 때까지 걷는다 → 1: 돌이 된다 → 2: 깨어난다 → 3: 돌진한다 → 4: 걷는다
            if (!e.st) { if (onScreen(e, -50)) { e.st = 1; e.t = STONE.t; } }
            else if (e.st < 4) {
              e.t -= dt; if (e.st < 3) v = 0; else { v = STONE.v; e.da ??= a; }
              if (e.t <= 0 || (e.st === 1 && d < STONE.near)) { e.st++; e.t = e.st === 2 ? STONE.wake : STONE.rush; if (e.st === 4) e.da = undefined; }
            }
          }
          else if (ai === 'eat') feed(e, dt);
          else if (ai === 'shoot') { e.t -= dt; if (d < 230) v *= .25; if (e.t < 0 && d < 420 && G.bad.length < 90) { e.t = rnd(2.800, 4); shot(e.x, e.y - 16, a, 165, e.dmg * .8); } }
          const aa = e.food ? Math.atan2(e.food.y - e.y, e.food.x - e.x) : (e.da || a) + (e.za || 0); e.vx = Math.cos(aa) * v; e.vy = Math.sin(aa) * v;
        }
      }
      const sl = e.slow > 0 ? (e.b.boss ? .8 : .5) : 1; e.x += (e.vx * sl + e.kx) * dt; e.y += (e.vy * sl + e.ky) * dt; const f = Math.exp(-dt * 7); e.kx *= f; e.ky *= f;
      if (e.type === 'imugi') { (e.hist ??= []).unshift([e.x, e.y]); if (e.hist.length > 400) e.hist.pop(); }
      if (e.leap) { const l = e.leap; l.t += dt; const k = Math.min(1, l.t / l.T); e.x = l.x0 + (l.x - l.x0) * k; e.y = l.y0 + (l.y - l.y0) * k; e.z = Math.sin(k * Math.PI) * 130; if (k >= 1) { e.leap = null; e.z = 0; G.shake = .7; Snd.play('boom'); burst(e.x, e.y, '#b7a58e', 20); } }
      if (far > Math.max(VIEW.w, VIEW.h) * .95) { if (e.b.ai === 'line') e.dead = true; else if (!e.b.boss) [e.x, e.y] = edge(p.moving ? Math.atan2(p.fy, p.fx) + rnd(-1, 1) : undefined); }
    }
    if (e.born < 0 && !e.z && !(e.charm > 0) && !(ice && !e.b.boss) && Math.hypot(p.x - e.x, p.y - e.y) < e.r * .8 + 11) hitPlayer(e.dmg);
  }
  // 서로 밀어내기
  for (const c of grid.values()) for (let i = 0; i < c.length; i++) { const a = c[i]; if (a.par || a.type === 'pot' || a.b.ai === 'line') continue; for (let j = i + 1; j < c.length && j < i + 7; j++) { const b = c[j]; if (b.par || b.type === 'pot' || b.b.ai === 'line') continue; const dx = b.x - a.x, dy = b.y - a.y, m = (a.r + b.r) * .85, q = dx * dx + dy * dy; if (q < m * m && q > .01) { const d = Math.sqrt(q), s = (m - d) / d * .18, wa = a.b.boss || a.elite ? .05 : 1, wb = b.b.boss || b.elite ? .05 : 1; a.x -= dx * s * wa; a.y -= dy * s * wa; b.x += dx * s * wb; b.y += dy * s * wb; } } }
  for (const b of G.bad) { b.t -= dt; if (!ice) { b.x += b.vx * dt; b.y += b.vy * dt; } if (Math.hypot(b.x - p.x, b.y - (p.y - 18)) < 17) { b.t = 0; hitPlayer(b.dmg); } }
  G.bad = G.bad.filter(b => b.t > 0 && onScreen(b, 200));
  for (const z of G.zones) if ((z.t -= dt) <= 0) { G.fx.push({ k: 'ring', x: z.x, y: z.y, r: z.r, t: .3, T: .3, col: '255,110,80' }); G.shake = Math.max(G.shake, .3); burst(z.x, z.y, '#ff8a62', 8); if (Math.hypot(p.x - z.x, p.y - z.y) < z.r) hitPlayer(z.dmg); if (z.env) { Snd.play('fire'); G.fx.push({ k: 'pillar', x: z.x, y: z.y, r: z.r, t: .5, T: .5 }); near(z.x, z.y, z.r, e => { hurt(e, 30 + G.t * .35, 'env', 0, -120); }); } }
  G.zones = G.zones.filter(z => z.t > 0); G.en = G.en.filter(e => !e.dead);
}
function charmed(e, dt) {             // 탈춤에 홀린 요괴: 가까운 요괴에게 달려들어 때린다
  e.charm -= dt; e.ct = (e.ct || 0) - dt; if (!e.foe || e.foe.dead || e.ct <= 0) {
    let b = 1e9; e.foe = null; e.ct = .5; near(e.x, e.y, 230, q => { if (q !== e && !q.par && q.type !== 'pot') { const d = (q.x - e.x) ** 2 + (q.y - e.y) ** 2; if (d < b) { b = d; e.foe = q; } } });
  }
  const q = e.foe; if (!q) { e.vx = e.vy = 0; return; }
  const a = Math.atan2(q.y - e.y, q.x - e.x); e.vx = Math.cos(a) * e.v * 1.4; e.vy = Math.sin(a) * e.v * 1.4; e.face = e.vx > 0 ? 1 : -1; e.cb = (e.cb || 0) - dt;
  if (e.cb <= 0 && Math.hypot(q.x - e.x, q.y - e.y) < (e.r + q.r) * 1.1 + 8) { e.cb = .5; hurt(q, (14 + e.b.dmg * (e.elite ? 3 : 1)) * (1 + G.t / 200), 'skill', Math.cos(a) * 90, Math.sin(a) * 90); }
}
function split(e, dt, a, d) {         // 탈 쓴 도깨비: 다가오면 가짜 둘을 만들고 자리를 섞는다
  if (e.fake) { if ((e.fake -= dt) <= 0) { e.dead = true; burst(e.x, e.y - e.r, '#d9c7ff', 4); } return; }
  if ((e.t -= dt) > 0 || d > 300) return; e.t = rnd(6, 9); if (G.en.reduce((n, q) => n + (q.fake > 0 && !q.dead), 0) > FAKE.max - 2) return;
  const x = e.x, y = e.y, c = -Math.sin(a) * 50, s = Math.cos(a) * 50, me = pick([-1, 0, 1]); burst(x, y - e.r, '#d9c7ff', 8);
  for (const i of [-1, 0, 1]) if (i === me) { e.x = x + c * i; e.y = y + s * i; } else foe('mask', x + c * i, y + s * i, { fake: FAKE.t, hp: 1, r: e.r, k: e.k, v: e.v, dmg: e.dmg * .5, face: e.face });
}
function feed(e, dt) {                // 불가사리: 가까운 구슬이나 엽전으로 가서 먹고 자란다
  if ((e.t -= dt) <= 0 || !e.food || e.food.go || e.food.v2 || e.food.got) {
    e.t = .35; e.food = null; let b = 520 ** 2; if ((e.ate || 0) < EATER.max) for (const l of [G.gems, G.items]) for (const o of l) if (!o.go && !o.got && !o.v2 && (l === G.gems || o.k === 'coin')) { const d = (o.x - e.x) ** 2 + (o.y - e.y) ** 2; if (d < b) { b = d; e.food = o; } }
  }
  const o = e.food; if (!o || Math.hypot(o.x - e.x, o.y - e.y) > e.r + 6) return;
  if (o.k === 'coin') { o.got = 1; e.gold = (e.gold || 0) + 1; } else { o.v2 = 1; e.meal = (e.meal || 0) + o.v; }
  e.food = null; e.ate = (e.ate || 0) + 1; e.chew = .2; const g = 1 + e.ate / EATER.max * 1.1; e.r = e.b.r * g * (e.elite ? 1.7 : 1); e.k = e.b.k * g * (e.elite ? 1.75 : 1); e.max += e.base * .05; e.hp += e.base * .05;
}
function director(dt) {
  const st = STAGES.findLastIndex(s => G.t >= s[0]); if (st > G.stage) { G.stage = st; if (!st) toast(M().n, M().d); else if (st < 4) toast(STAGES[st][1], STAGES[st][2]); }
  const w = WAVES[Math.min(WAVES.length - 1, G.t / 30 | 0)], late = Math.max(0, G.t - NIGHT) / 60;
  const alive = G.en.length, horde = (G.horde > 0 ? 2 : 1) * (pact('mark') ? PACT.crowd : 1), want = Math.min(300, (w[0] + late * 20) * horde); G.spawn += dt * horde * (w[1] * (1 + G.t / 900) + late * 2) * (alive < want * .5 ? 2.200 : 1);
  while (G.spawn >= 1) { G.spawn--; if (alive < want) foe(roll(w[2]), ...edge()); }
  while (G.ev < EVENTS.length && G.t >= EVENTS[G.ev][0]) { const [, k, a] = EVENTS[G.ev++]; happen(k, a); }
  if (G.endless) { if ((G.bossT -= dt) <= 0) { G.bossT = 75; happen('boss', pick(M().bosses)); happen('elite', 'shade'); happen('eater'); } }
  if ((G.potT -= dt) <= 0) { G.potT = rnd(9, 15); if (G.en.filter(e => e.type === 'pot').length < 5) foe('pot', ...edge(G.p.moving ? Math.atan2(G.p.fy, G.p.fx) + rnd(-.7, .7) : undefined), { hp: 1 }).hp = 1; }
  if (!G.won && G.t >= NIGHT) { G.won = true; G.state = 'dawn'; G.dawnT = 0; Snd.play('crow'); for (const e of G.en) { burst(e.x, e.y - 14, '#ffd98a', 4); } G.kills += G.en.filter(e => e.type !== 'pot' && !e.par && !e.fake).length; G.en = []; G.dark = 0; G.bad = []; G.zones = []; G.flash = .9; }
}
function happen(k, a) {
  if (k === 'boss') {
    const n = G.endless ? -1 : G.bossN++; if (n >= 0) a = M().bosses[n];
    const e = foe(a, ...edge(), n >= 0 ? { hp: BOSS_SLOT.hp[n] * M().hp, dmg: BOSS_SLOT.dmg[n] * (1 + G.t / 540), xp: BOSS_SLOT.xp[n] } : {}); Snd.play('boss'); toast(FOES[a].n, '요괴의 우두머리가 나타났다', 1); G.shake = .6;
    if (a === 'imugi') { e.hist = []; for (let i = 1; i <= 15; i++) { const s = foe('seg', e.x, e.y, { par: e, idx: i * 19, i }); s.r = 27 - i * .9; s.k = 1.050 - i * .038; } }
  } else if (k === 'eater') { const e = foe('bulga', ...edge()); e.base = e.max; if (!G.told.bulga) { G.told.bulga = 1; toast('불가사리', '구슬과 엽전을 먹고 자란다. 잡으면 모두 토해 낸다', 1); } }
  else if (k === 'elite') foe(a, ...edge(), { elite: 1 });
  else if (k === 'crows') { const b = rnd(TAU); for (let i = 0; i < 26; i++) { const [x, y] = edge(b + rnd(-.4, .4)); foe('crow', x + rnd(-80, 80), y + rnd(-80, 80), { dir: Math.atan2(G.p.y - y, G.p.x - x) + rnd(-.18, .18) }); } }
  else if (k === 'ring') { const R = Math.min(400, Math.hypot(VIEW.w, VIEW.h) * .42), n = 30; for (let i = 0; i < n; i++) foe(a, G.p.x + Math.cos(i / n * TAU) * R, G.p.y + Math.sin(i / n * TAU) * R, { born: .8 }); }
}

// ---------- 줍기와 성장 ----------
function pickups(dt) {
  const p = G.p, R = 62 * G.s.mag;
  for (const g of G.gems) {
    const dx = p.x - g.x, dy = p.y - 14 - g.y, d = Math.hypot(dx, dy); if (d < R) g.go ||= 60;
    if (g.go) { g.go += dt * 1300; g.x += dx / d * Math.min(d, g.go * dt); g.y += dy / d * Math.min(d, g.go * dt); if (d < 22) { g.v2 = 1; G.xp += g.v * G.s.xp; if (G.s.brew && ++G.trG >= 12) { G.trG = 0; p.hp = Math.min(G.s.hp, p.hp + G.s.brew); } if (G.parts.length < 200) for (let i = 0; i < 2; i++) G.parts.push({ x: p.x + rnd(-9, 9), y: p.y - 22, vx: rnd(-70, 70), vy: rnd(-120, -40), t: .28, T: .28, r: rnd(1.2, 2.4), col: g.v >= 25 ? '#ffd2f0' : g.v >= 3 ? '#ffe9a0' : '#bdf6ff' }); Snd.play('gem'); } }
  }
  G.gems = G.gems.filter(g => !g.v2);
  // 20레벨부터 필요한 경험치를 더 올린다. 후반에는 요괴가 여섯 배로 늘어, 올리지 않으면 처음과 똑같이 12초마다 레벨이 오른다
  while (G.xp >= G.need) { G.xp -= G.need; G.lv++; G.need = Math.round(4 + G.lv * 3.4 + Math.max(0, G.lv - 9) ** 1.7 * 1.25 + Math.max(0, G.lv - 20) ** 2 * 1.2); G.pend++; }
  for (const it of G.items) {
    it.t += dt; const dx = p.x - it.x, dy = p.y - it.y, d = Math.hypot(dx, dy) || 1;
    if (it.k === 'coin' && (it.go || d < R)) { it.go = (it.go || 60) + dt * 1200; it.x += dx / d * Math.min(d, it.go * dt); it.y += dy / d * Math.min(d, it.go * dt); }
    if (d < (it.k === 'chest' ? 40 : 30)) {
      it.got = 1;
      switch (it.k) {
        case 'coin': G.coins += G.s.gold; Snd.play('coin'); if (G.parts.length < 200) burst(p.x, p.y - 26, '#ffe08a', 3); break;
        case 'cake': p.hp = Math.min(G.s.hp, p.hp + 40); G.txt.push({ x: p.x, y: p.y - 60, s: '+40', t: .9, heal: 1 }); Snd.play('item'); break;
        case 'lode': for (const g of G.gems) g.go ||= 200; Snd.play('item'); break;
        case 'bomb': G.flash = .6; blast(Math.hypot(VIEW.w, VIEW.h) * .55, 90 + G.t * .8, 'bomb'); break;
        case 'ward': p.ward = 6; Snd.play('item'); break;
        case 'zeal': p.zeal = 8; Snd.play('level'); break;
        case 'dew': p.hp = G.s.hp; Snd.play('item'); break;
        case 'ice': G.freeze = 5; Snd.play('item'); break;
        case 'doll': G.doll = { x: it.x, y: it.y, t: TRICK.dollT }; Snd.play('item'); break;
        case 'gale': G.gale = { x: it.x, y: it.y, t: TRICK.galeT, tick: .5 }; Snd.play('fan'); break;
        case 'pearl': G.dragon = { t: TRICK.pearlT, a: 0, tick: .3, bolt: .5 }; G.flash = .3; Snd.play('evo'); Snd.play('bolt'); break;
        case 'moon': G.moon = { x: p.x, y: p.y, t: TRICK.moonT }; Snd.play('bell'); break;
        case 'tonic': p.sk = 0; G.tonic = TRICK.tonicT; Snd.play('level'); break;
        case 'orb': G.orb = TRICK.orbT; Snd.play('evo'); break;
        case 'ledger': G.flash = .3; Snd.play('bell'); G.fx.push({ k: 'ring', x: p.x, y: p.y, r: 520, t: .7, T: .7, col: '180,140,255' }); for (const e of G.en) if (onScreen(e, 20)) wound(e, e.hp * TRICK.ledger, 'ledger'); break;
        case 'club': Snd.play('coin'); G.shake = Math.max(G.shake, .4); for (const e of G.en.filter(e => !e.dead && !e.par && !e.elite && !e.b.boss && e.type !== 'pot' && onScreen(e, 0)).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, TRICK.club)) { die(e); burst(e.x, e.y - 14, '#ffd968', 8); G.items.push({ k: 'coin', x: e.x, y: e.y, t: 0 }); } break;
        case 'chest': G.chests.push(it.n); if (it.forge) G.forge++; break;
      }
      if (['doll', 'ledger', 'orb', 'club', 'gale', 'tonic', 'pearl', 'moon'].includes(it.k) && !G.told[it.k]) { G.told[it.k] = 1; toast(...ITEMS[it.k]); }
      if (ITEMS[it.k] && it.k !== 'cake') G.txt.push({ x: p.x, y: p.y - 66, s: ITEMS[it.k][0], t: 1, name: 1 });
      if (ITEMS[it.k]) { G.fx = G.fx.filter(f => f.k !== 'get'); G.fx.push({ k: 'get', i: it.k, x: p.x, y: p.y, t: .9, T: .9 }, { k: 'ring', x: p.x, y: p.y - 20, r: 110, t: .4, T: .4, col: '255,232,160' }); burst(p.x, p.y - 24, '#ffe9a8', 14); }
    }
  }
  G.items = G.items.filter(i => !i.got && (i.t < 90 || i.k === 'chest'));
}
// ---------- 서낭당 ----------
// ok: 지금 빌 수 있는 소원인지, go: 이루어지는 일
const WISH = {
  awaken: { ok: () => G.wep.some(w => maxed(w) && !w.evo), go() { G.p.hp /= 2; const w = pick(G.wep.filter(w => maxed(w) && !w.evo)); w.evo = 1; return w; } },
  train: { ok: () => G.wep.some(w => !maxed(w)), go() { G.p.hp /= 2; const w = pick(G.wep.filter(w => !maxed(w))); w.lv = Math.min(LV, w.lv + 2); return w; } },
  horde: { ok: () => G.horde <= 0, go() { G.horde = ALTAR.horde; } },
  duel: { ok: () => true, go() { const t = Object.keys(WAVES[Math.min(WAVES.length - 1, G.t / 30 | 0)][2]).filter(k => k !== 'shade' && k !== 'wisp'); for (let i = 0; i < 2; i++) happen('elite', pick(t.length ? t : ['maiden'])); } },
  vow: { ok: () => true, go() { G.vow++; calc(); } },
  feast: { ok: () => G.coins >= ALTAR.coins, go() { G.coins -= ALTAR.coins; G.feast++; calc(); G.p.hp = G.s.hp; } },
  pray: { ok: () => true, go() { G.p.hp = Math.min(G.s.hp, G.p.hp + 30); G.rerolls++; } }
};
function wishes() { const o = Object.keys(WISH).filter(k => WISH[k].ok()), r = []; while (r.length < 3) r.push(...o.splice(Math.random() * o.length | 0, 1)); return r; }
const chestAt = () => { const a = rnd(TAU), d = rnd(70, 120); G.items.push({ k: 'chest', x: G.p.x + Math.cos(a) * d, y: G.p.y + Math.sin(a) * d, n: 1, t: 0 }); };
function spirit(dt) {                 // 길 잃은 혼령: lost(울고 있다) → follow(따라온다) → guard(지켜 준다)
  const p = G.p, k = G.kid;
  if (!k) {
    if ((G.kidT -= dt) > 0) return;
    const a = rnd(TAU); G.kid = { st: 'lost', x: p.x + Math.cos(a) * KID.dist, y: p.y + Math.sin(a) * KID.dist, t: KID.stay, life: KID.life, inv: 0, face: 1 }; Snd.play('bell'); toast('훌쩍훌쩍', '어디선가 아이 울음소리가 들린다'); return;
  }
  const dx = p.x - k.x, dy = p.y - k.y, d = Math.hypot(dx, dy) || 1; if (Math.abs(dx) > 4) k.face = dx > 0 ? 1 : -1;
  if (k.st === 'lost') {
    if (d < 50) { k.st = 'follow'; k.inv = 2; if (!G.altar) G.altarT = Math.min(G.altarT, 2.8); Snd.play('item'); toast('길 잃은 혼령', '서낭당까지 데려다주자'); }
    else if ((k.t -= dt) <= 0) { G.kid = null; G.kidT = KID.every; }
    return;
  }
  if (d > 44) { const v = Math.min((d - 44) * 5, 420) * dt; k.x += dx / d * v; k.y += dy / d * v; }
  k.inv -= dt;
  if (k.st === 'follow') {
    if (k.inv <= 0) near(k.x, k.y, 8, e => { if (e.type === 'pot' || e.born > 0) return; k.life--; k.inv = 2; Snd.play('hurt'); burst(k.x, k.y - 20, '#bfe6ff', 10); return true; });
    if (k.life <= 0) { G.kid = null; G.kidT = KID.every; toast('혼령이 놀라 달아났다', '다시 울음소리가 들리면 찾아보자'); }
  } else if ((k.t -= dt) <= 0) {
    const e = nearest(1, k.x, k.y)[0]; k.t = e ? KID.cd : .3;
    if (e) { const a = Math.atan2(e.y - k.y, e.x - k.x); G.shots.push({ k: 'kid', x: k.x, y: k.y - 14, vx: Math.cos(a) * 430, vy: Math.sin(a) * 430, r: 15, dmg: 24 + G.t * .16, pc: 4, t: 1.4, src: 'kid', hit: new Set }); }
  }
}
function shrine(dt) {
  const p = G.p;
  if (G.horde > 0 && (G.horde -= dt) <= 0) { for (let i = 0; i < 3; i++) chestAt(); Snd.play('chest'); toast('요괴 잔치', '버텨 냈다. 보물함 셋을 얻었다'); }
  if (!G.altar) {
    if ((G.altarT -= dt) > 0) return;
    const a = rnd(TAU); G.altar = { x: p.x + Math.cos(a) * ALTAR.dist, y: p.y + Math.sin(a) * ALTAR.dist, t: ALTAR.stay }; Snd.play('bell'); toast('서낭당', '멀리서 방울이 울린다. 찾아가면 소원을 빈다');
  } else if (Math.hypot(G.altar.x - p.x, G.altar.y - p.y) < 58) { if (G.kid?.st === 'follow') { G.kid.st = 'guard'; G.kid.t = 1; G.kidNew = true; } G.wish = wishes(); G.altar = null; G.altarT = ALTAR.every; }
  else if (G.kid?.st !== 'follow' && (G.altar.t -= dt) <= 0) { G.altar = null; G.altarT = ALTAR.every; }
}
const maxed = w => w.lv >= LV;
const canEvo = w => !w.evo && maxed(w) && G.pas[WEAPONS[w.id].p];
function pool() {
  const o = [];
  for (const w of G.wep) if (!maxed(w)) o.push({ k: 'w', id: w.id, up: w.lv, wt: 1.700 });
  if (G.wep.length < (pact('lone') ? PACT.slots : SLOTS)) for (const id in WEAPONS) if (!G.wep.some(w => w.id === id)) o.push({ k: 'w', id, up: 0, wt: (G.wep.length < 3 ? 1.300 : .8) * 14 / Object.keys(WEAPONS).length });      // 무기 가짓수가 늘어도 새 무기가 나오는 비율은 그대로 둔다
  const np = Object.keys(G.pas).filter(k => !PASSIVES[k].ch).length;
  for (const id in PASSIVES) { const l = G.pas[id] || 0, own = PASSIVES[id].ch; if (own && own !== G.ch) continue; if (own ? l < 5 : l ? l < 5 : np < PSLOTS) o.push({ k: 'p', id, up: l, wt: G.wep.some(w => WEAPONS[w.id].p === id) && !l ? 3 : own ? (l ? 1.5 : 3) : .75 }); }
  return o;
}
function choices(n = Math.random() < .12 + G.s.luck * .5 ? 4 : 3) {
  const o = pool(), r = [];
  while (r.length < n && o.length) { let s = o.reduce((a, b) => a + b.wt, 0) * Math.random(), i = 0; while (i < o.length - 1 && (s -= o[i].wt) > 0) i++; r.push(...o.splice(i, 1)); }
  if (!r.length) { for (const id in BOONS) { const up = G.boon[id] || 0; if (!(up >= BOONS[id].max)) r.push({ k: 'b', id, up }); } if (!pact('hunger')) r.push({ k: 'x', id: 'cake', up: 0 }); }
  return r;
}
function take(c) {
  if (c.k === 'w') { const w = G.wep.find(w => w.id === c.id); w ? w.lv++ : addWeapon(c.id); }
  else if (c.k === 'p') { G.pas[c.id] = (G.pas[c.id] || 0) + 1; calc(); }
  else if (c.k === 'b') { G.boon[c.id] = (G.boon[c.id] || 0) + 1; calc(); }
  else if (c.k === 'f') { const w = G.wep.find(w => w.id === c.id); w.pow = (w.pow || 0) + 1; }
  else if (c.id === 'cake') G.p.hp = Math.min(G.s.hp, G.p.hp + 40); else G.coins += 25;
}
function openChest(n) {               // 각성할 수 있으면 각성이 먼저
  const got = [];
  for (let i = 0; i < n; i++) {
    const w = G.wep.find(canEvo); if (w) { w.evo = 1; got.push({ k: 'e', id: w.id }); continue; }
    const o = pool().filter(c => c.up); const c = o.length ? pick(o) : { k: 'x', id: 'coin', up: 0 }; take(c); got.push(c);
  }
  return got;
}

// 상모 끈이 지나는 자리. 그림과 판정이 함께 쓴다
function sangmo(l, n = 6) { const R = 84 + l * 12, r = []; for (let i = 1; i <= n; i++) { const u = i / n, a = G.trA - u * 1.7; r.push([G.p.x + Math.cos(a) * R * u, G.p.y - 14 + Math.sin(a) * R * u * .9]); } return r; }
// 전용 보물 가운데 스스로 움직이는 것
function treasure(dt) {
  const p = G.p, k = 1 + G.t / 200, a = G.pas.t_mudang, b = G.pas.t_hunter, c = G.pas.t_duri, m = G.pas.t_gwangdae, h = G.pas.t_eobu, o = G.pas.t_dosa, j = G.pas.t_chasa, z = G.pas.t_sansin;
  if (z && (G.trT -= dt) <= 0) {
    const r = 140 + z * 18; G.trT = nearest(1).some(e => Math.hypot(e.x - p.x, e.y - p.y) < r) ? 4 : .3;
    if (G.trT > 1) { Snd.play('drum'); G.fx.push({ k: 'slam', x: p.x, y: p.y, r, t: .5, T: .5 }); near(p.x, p.y, r, e => { const a = Math.atan2(e.y - p.y, e.x - p.x); hurt(e, (20 + z * 15) * k, 'treasure', Math.cos(a) * 340, Math.sin(a) * 340); }); }
  }
  if (o && (G.trT -= dt) <= 0) { G.trT = 6 - o * .7; G.fx.push({ k: 'pop', x: p.x, y: p.y - 24, r: 60, t: .3, T: .3 }); for (const w of G.wep) w.t = Math.min(w.t, 0); }
  if (j && (G.trT -= dt) <= 0) {
    const c = G.en.filter(e => !e.dead && !e.par && !e.fake && !e.elite && !e.b.boss && e.type !== 'pot' && e.hp < e.max && onScreen(e, 0)).sort((a, b) => a.hp / a.max - b.hp / b.max).slice(0, j);
    G.trT = c.length ? 3 : .3; if (c.length) Snd.play('bell'); for (const e of c) carry(e, 'treasure');
  }
  if (a && G.trN >= 25) {
    G.trN = 0; const r = 130 + a * 14; Snd.play('bell'); G.fx.push({ k: 'gut', x: p.x, y: p.y, r, t: .7, T: .7 });
    near(p.x, p.y, r, e => { hurt(e, (14 + a * 10) * k, 'treasure'); });
  }
  if (m) {
    G.trA += dt * 4.6; for (const [x, y] of sangmo(m)) near(x, y, 17, e => { if (e.sb > G.t) return; e.sb = G.t + .5; const a = Math.atan2(e.y - p.y, e.x - p.x); hurt(e, (12 + m * 9) * k, 'treasure', Math.cos(a) * 120, Math.sin(a) * 120); });
  }
  if (h && (G.trT -= dt) <= 0) {        // 작살: 가장 붐비는 쪽으로 던진다
    let e = null, best = -1; const c = nearest(40); for (let j = 0; j < 6 && c.length; j++) { const q = pick(c); let n = 0; near(q.x, q.y, 70, () => { n++; }); if (n > best) { best = n; e = q; } }
    G.trT = e ? 3 : .3; if (e) { Snd.play('talis'); const a = Math.atan2(e.y - p.y + 14, e.x - p.x); G.shots.push({ k: 'spear', x: p.x, y: p.y - 14, a, vx: Math.cos(a) * 700, vy: Math.sin(a) * 700, r: 22, dmg: (24 + h * 18) * k, pc: 999, t: 3, age: 0, src: 'treasure', hit: new Set, back: 0 }); }
  }
  if ((b || c) && (G.trT -= dt) <= 0) {
    if (b) {
      let e = null; for (const q of G.en) if (!q.dead && !q.par && q.type !== 'pot' && Math.hypot(q.x - p.x, q.y - p.y) < 420 && (!e || q.hp > e.hp)) e = q;
      G.trT = e ? 2.5 : .3; if (e) { Snd.play('fan'); G.fx.push({ k: 'hawk', x: e.x, y: e.y, t: .5, T: .5 }); near(e.x, e.y, 40, q => { hurt(q, (30 + b * 26) * k, 'treasure'); }); }
    } else { G.trT = 8; p.ward = Math.max(p.ward, .3 + c * .4); }
  }
}
// 맵마다 다른 지형 효과
function terrain(dt, m) {
  const p = G.p, o = M();
  if (o.slip) { const v = 146 * G.s.move, k = 1 - Math.exp(-dt * (p.moving ? 5.500 : o.slip)), u = p.moving ? Math.min(1, m) / m : 0; p.vx += (input.x * u * v - p.vx) * k; p.vy += (input.y * u * v - p.vy) * k; p.x += p.vx * dt; p.y += p.vy * dt; }
  if (o.wind) {
    if (G.wind > 0) { G.wind -= dt; const f = Math.min(1, G.wind, 7 - G.wind) * o.wind; if (o.flow) G.windA += G.turn * dt * .5; p.x += Math.cos(G.windA) * f * dt; p.y += Math.sin(G.windA) * f * dt; for (const e of G.en) if (!e.b.boss && !e.par && e.type !== 'pot') { const q = o.flow ? .9 : .6; e.x += Math.cos(G.windA) * f * q * dt; e.y += Math.sin(G.windA) * f * q * dt; } }
    else if ((G.envT -= dt) <= 0) { G.envT = o.flow ? rnd(12, 18) : rnd(24, 34); G.wind = 7; G.windA = o.flow ? rnd(TAU) : pick([0, Math.PI]) + rnd(-.5, .5); G.turn = pick([-1, 1]); G.txt.push({ x: p.x, y: p.y - 78, s: o.flow ? '물살이 밀려온다!' : '눈보라!', t: 1.400, name: 1 }); Snd.play('fan'); }
  }
  G.dark -= dt;
  if (o.snuff && G.dark <= 0 && (G.envT -= dt) <= 0) {      // 등불이 꺼지고, 어둠 속에서 요괴가 한꺼번에 몰려온다
    G.envT = rnd(27, 36); G.dark = DARK; G.txt.push({ x: p.x, y: p.y - 78, s: '등불이 꺼졌다!', t: 1.4, name: 1 }); Snd.play('dead');
    const w = WAVES[Math.min(WAVES.length - 1, G.t / 30 | 0)][2]; for (let i = 0, n = Math.min(18, 6 + G.t / 60); i < n && G.en.length < 300; i++) foe(roll(w), ...edge());
  }
  if (o.erupt && (G.envT -= dt) <= 0) {
    G.envT = Math.max(1.700, 4.200 - G.t / 260); const n = 1 + (G.t > 240) + (G.t > 480);
    for (let i = 0; i < n; i++) G.zones.push({ x: p.x + (p.moving ? p.fx * 110 : 0) + rnd(-190, 190), y: p.y + (p.moving ? p.fy * 110 : 0) + rnd(-160, 160), r: 58, t: 1.400, T: 1.400, dmg: 13 + G.t / 60, env: 1 });
  }
}
function update(dt) {
  G.sparks = 0; G.time += dt; if (G.slow > 0) { G.slow -= dt; dt *= .35; } const tick = dt; if (G.stop > 0) { G.stop -= dt; dt *= .08; }      // 멈칫해도 밤의 시계는 그대로 흐른다
  const p = G.p; G.shake = Math.max(0, G.shake - dt * 2.200); G.flash = Math.max(0, G.flash - dt * 1.500);
  for (const k of ['fx', 'parts', 'txt']) { for (const o of G[k]) o.t -= dt; G[k] = G[k].filter(o => o.t > 0); }
  for (const q of G.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 160 * dt; q.vx *= .97; }
  for (const q of G.txt) { q.y -= dt * (q.T ? 14 + 260 * Math.max(0, q.t / q.T - .5) : 42); if (q.vx) q.x += q.vx * dt; }
  if (G.state === 'dying') { if ((G.dieT -= dt) <= 0) G.state = 'over'; return; }
  if (G.state === 'dawn') { G.dawnT += dt; for (const g of G.gems) g.go ||= 200; pickups(dt); if (G.dawnT > 3.200) G.state = 'win'; return; }
  if (G.state !== 'play') return;
  G.t += tick; G.freeze -= dt; p.inv -= dt; p.hurt -= dt; p.cast -= dt; p.sk -= dt; p.ward -= dt; p.zeal -= dt; p.hp = Math.min(G.s.hp, p.hp + G.s.regen * dt);
  const m = Math.hypot(input.x, input.y); p.moving = m > .15;
  if (p.moving) { const k = Math.min(1, m) / m, v = 142 * G.s.move; if (!M().slip) { p.x += input.x * k * v * dt; p.y += input.y * k * v * dt; } p.fx = input.x / m; p.fy = input.y / m; if (Math.abs(p.fx) > .15) p.face = p.fx > 0 ? 1 : -1; p.walk += dt * 11 * G.s.move; }
  terrain(dt, m); treasure(dt);
  if (p.dash > 0) {
    p.dash -= dt; p.x += p.dx * 1100 * dt; p.y += p.dy * 1100 * dt;
    for (const e of G.en) if (!e.dead && !p.dhit.has(e) && Math.hypot(e.x - p.x, e.y - p.y) < e.r + 62) { p.dhit.add(e); hurt(e, 70 * (1 + G.t / 200), 'skill', p.dy * 260, -p.dx * 260); }
  }
  regrid(); weapons(dt); tricks(dt); clones(dt); riding(dt); foes(dt); pickups(dt); if (G.state === 'play') { director(dt); spirit(dt); shrine(dt); }
  Snd.heat = clamp(G.t / NIGHT, 0, 1); Snd.boss = G.en.some(e => e.b.boss && !e.dead);
}
