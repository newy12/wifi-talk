// 화면 그리기. 게임 상태(G)를 읽기만 한다.
const cv = document.getElementById('cv'), ctx = cv.getContext('2d'), dark = document.createElement('canvas'), dg = dark.getContext('2d');
let W = 0, H = 0, DPR = 1, Z = 1, quality = 1, scene, titleHz = 0, titleTop = 0;   // titleHz: 첫 화면의 땅 높이. 메뉴 바로 위에 맞춘다 (ui.js 의 placeTitle)
const stick = { on: false, x: 0, y: 0, dx: 0, dy: 0 };

function resize() {
  DPR = Math.min(2, devicePixelRatio || 1) * quality; W = innerWidth; H = innerHeight;
  cv.width = W * DPR; cv.height = H * DPR; dark.width = Math.ceil(W / 4); dark.height = Math.ceil(H / 4);
  Z = Math.sqrt(W * H / (1060 * 620)); Z = clamp(Z, .62, 2.200); VIEW.w = W / Z; VIEW.h = H / Z; scene = null;
}
// 발밑을 기준으로 스프라이트를 찍는다
function spr(s, x, y, k = 1, o = {}) {
  const { flip = 1, rot = 0, a = 1, sx = 1, sy = 1, flash = 0, mid = 0 } = o, w = s.w * k, h = s.h * k;
  if (!rot && !flash && sy === 1 && flip * sx === 1) { const o0 = ctx.globalAlpha; if (a < 1) ctx.globalAlpha = o0 * a; ctx.drawImage(s.c, x - w / 2, mid ? y - h / 2 : y - h, w, h); if (a < 1) ctx.globalAlpha = o0; return; }      // 돌리거나 뒤집지 않는 그림은 바로 찍는다. 구슬 수백 개가 이 길로 간다
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(flip * sx, sy); if (a < 1) ctx.globalAlpha *= a;
  ctx.drawImage(flash === true ? s.f : s.c, -w / 2, mid ? -h / 2 : -h, w, h);
  if (flash === 2 || flash === 3) { ctx.globalAlpha *= flash === 2 ? .3 : .5; ctx.drawImage(s.f, -w / 2, mid ? -h / 2 : -h, w, h); }   // 2: 두목, 3: 요괴. 새하얗게 칠하면 후반에 화면이 하얘진다
  ctx.restore();
}
const glow = (s, x, y, r, a = 1) => { ctx.globalAlpha = a; ctx.drawImage(S[s].c, x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1; };
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const LIT = { lamp: ['glow', 54, 200], brazier: ['glowR', 62, 190], lava: ['glowR', 24, 130], clam: ['glowB', 26, 170], cheong: ['glow', 84, 220] };   // 빛나는 풍경: 색, 높이, 밝히는 거리
// 피해 숫자: 글자 테두리를 그리는 일이 무거워, 숫자마다 한 번만 그려 두고 찍는다
const NUM = { hit: [14, '#fff8ea', INK, 4], crit: [23, '#ffd968', '#8a1f2a', 5], bad: [19, '#ff7a66', INK, 4], heal: [19, '#8fe6a4', INK, 4] };
let glyphs = {}; document.fonts?.addEventListener?.('loadingdone', () => { glyphs = {}; });      // 글꼴이 늦게 오면 다시 굽는다
function glyph(ch, st) {
  return glyphs[st + ch] ||= (() => {
    const [px, col, edge, lw] = NUM[st], c = document.createElement('canvas'), g = c.getContext('2d'), font = `700 ${px}px "Gowun Batang",serif`; g.font = font; const adv = g.measureText(ch).width, w = adv + 8, h = px * 1.500 + 6, k = 2.500;
    c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); g.scale(k, k); g.font = font; g.lineJoin = 'round'; g.lineWidth = lw; g.strokeStyle = edge; g.fillStyle = col; g.strokeText(ch, 4, px * 1.100 + 2); g.fillText(ch, 4, px * 1.100 + 2); return { c, adv: adv + .7, w, h, base: px * 1.100 + 2 };
  })();
}
function number(s, st, x, y, k) {
  let w = 0; for (const ch of s) w += glyph(ch, st).adv;
  let X = x - w * k / 2; for (const ch of s) { const g = glyph(ch, st); ctx.drawImage(g.c, X - 4 * k, y - g.base * k, g.w * k, g.h * k); X += g.adv * k; }
}
// 캐릭터 기술: 바닥 그림은 요괴 밑에, 날아다니는 것은 위에 그린다
function castGround(f) {
  const u = 1 - f.t / f.T, ch = f.ch === 'splash' ? 'eobu' : f.ch; if (ch === 'geomgaek') return;
  const s = f.r * (ch === 'seonbi' ? 1 - (1 - u) ** 2.200 : 1 - (1 - Math.min(1, u * 3.500)) ** 3) / 280 * 320 + 1; ctx.save(); ctx.translate(f.x, f.y); ctx.rotate({ mudang: u * 1.300, gwangdae: u * 4, herb: u * .7, hunter: (1 - u) ** 3 * 2, seonbi: u * .8, dosa: u * 1.6, chasa: -u * .5, sansin: u * .5 }[ch] || 0);
  ctx.globalAlpha = Math.min(1, (1 - u) * 2.600) * (ch === 'gwangdae' || ch === 'hunter' ? .7 : .92); ctx.drawImage(castArt(ch), -s, -s, s * 2, s * 2); ctx.restore();
}
function castTop(f) {
  const u = 1 - f.t / f.T, out = 1 - (1 - u) ** 3, a = Math.min(1, (1 - u) * 3), at = (kind, col, i, x, y, w, rot = 0, al = 1) => { if (i < 0 || i >= FXN) return; ctx.save(); ctx.globalAlpha = al; ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.drawImage(fxArt(kind, col, Math.floor(i)), -w / 2, -w / 2, w, w); ctx.restore(); };
  const puffs = (n, col, R, w, lift = 0, al = .85) => { for (let i = 0; i < n; i++) { const b = i / n * TAU + .3, r = R * (.3 + out * .7) * (.86 + hash(i, 61) * .28); at('poof', col, u * FXN, f.x + Math.cos(b) * r, f.y + Math.sin(b) * r * .85 - out * lift, w * (.8 + hash(i, 62) * .5), 0, al); } };
  if (f.ch === 'mudang') for (let i = 0; i < 12; i++) { const b = i / 12 * TAU + out * 2.600, r = f.r * (i % 2 ? .97 : .6) * out; spr(S.talis, f.x + Math.cos(b) * r, f.y + Math.sin(b) * r - 14, 1.900, { mid: 1, rot: b + Math.PI / 2, a }); }
  else if (f.ch === 'gwangdae') { const k = 3 * Math.min(1, u * 7) * (1 + Math.max(0, .25 - u) * .8); if (k > .1) spr(S.tal, f.x, f.y - 128 - out * 14, k, { mid: 1, rot: Math.sin(u * 22) * .16, a: a * .94 }); for (let i = 0; i < 10; i++) { const b = i / 10 * TAU + u * 3, r = f.r * out * .9; spr(S.tal, f.x + Math.cos(b) * r, f.y + Math.sin(b) * r - Math.abs(Math.sin(u * 14 + i)) * 22, 1.050, { mid: 1, rot: Math.sin(u * 20 + i) * .4, a }); } }
  else if (f.ch === 'duri') { at('crit', '255,190,90', u * 3 * FXN, f.x, f.y - 14, 330); puffs(12, '214,178,128', f.r, 96, 20); for (let i = 0; i < 12; i++) { const b = i * 2.399, r = f.r * (.35 + hash(i, 63) * .6) * out, v = Math.min(1, u * 1.500); if (v < 1) form(ctx, new Path2D(`M${f.x + Math.cos(b) * r} ${f.y + Math.sin(b) * r - Math.sin(v * Math.PI) * 84 - 9} l11 7 l-3 11 l-14 1 l-6 -10Z`), '#b08d6a', '#6d4f4a', 3, 2.200); } }
  else if (f.ch === 'seonbi') { for (let i = 0; i < 14; i++) { const b = i * 2.399, r = f.r * (1 - (1 - u) ** 2.200) * (.8 + hash(i, 64) * .3); at('slash', '92,72,160', u * FXN, f.x + Math.cos(b) * r, f.y + Math.sin(b) * r, 118, b, a * .9); } }
  else if (f.ch === 'geomgaek') {
    const c = Math.cos(f.a), s = Math.sin(f.a), q = 1 - u; ctx.save(); ctx.translate(f.x, f.y - 18); ctx.rotate(f.a); for (const [w, col] of [[46, `rgba(110,185,255,${q * .5})`], [26, `rgba(200,235,255,${q * .8})`], [10, `rgba(255,255,255,${q})`]]) { const L = f.r * 1.150 * Math.min(1, u * 5); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-20, 0); ctx.quadraticCurveTo(L * .55, -w * q, L, 0); ctx.quadraticCurveTo(L * .55, w * q, -20, 0); ctx.fill(); } ctx.restore();
    for (let i = 0; i < 6; i++) at('slash', '150,215,255', (u * 2 - i * .13) * FXN, f.x + c * (30 + i * 46), f.y - 18 + s * (30 + i * 46), 168, f.a + (i % 2 ? 1.150 : -1.150), a);
  }
  else if (f.ch === 'dosa') { puffs(9, '214,240,252', 96, 108, 26, .9); at('zap', '150,232,255', u * 2 * FXN, f.x, f.y - 30, 210); }
  else if (f.ch === 'chasa') {              // 사슬이 뻗었다가 감겨 온다
    const L = f.r * (u < .3 ? u / .3 : Math.max(.12, 1 - (u - .3) * 1.500)); ctx.globalAlpha = a; for (const [w, col] of [[8, '#1a1030'], [3.600, '#d5deec']]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); for (let i = 0; i < 10; i++) { const b = i / 10 * TAU + .2, c = Math.cos(b), s = Math.sin(b); for (let d = 26, j = 0; d < L; d += 15, j++) { const v = Math.sin(j * .9 + u * 14 + i) * 6, x = f.x + c * d - s * v, y = f.y - 14 + s * d + c * v, r = j % 2 ? 3.500 : 6.500; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); } } ctx.stroke(); } ctx.globalAlpha = 1; puffs(8, '178,130,255', f.r * .8, 84, 40, .55);
  }
  else if (f.ch === 'sansin') { puffs(12, '224,240,255', f.r * .8, 104, 34, .85); at('burst', '214,240,255', u * 2 * FXN, f.x, f.y - 30, 280); }
  else if (f.ch === 'herb') puffs(12, '160,212,124', f.r, 104, 46, .7);
  else if (f.ch === 'splash') { at('crit', '150,220,255', u * 2.200 * FXN, f.x, f.y - 10, 260); puffs(11, '150,214,246', f.r, 92, 34); }
}
const HITART = { deung: 'flame', geomgaek: 'slash', blade: 'slash', fan: 'slash', bow: 'slash', tiger: 'slash', net: 'slash', fire: 'flame', bolt: 'zap' };
const SMOKE = { wisp: '143,240,238', egg: '236,224,205', gangsi: '169,199,154', water: '108,201,181', shade: '143,116,201', snowy: '205,228,255', yaksha: '240,130,96', broom: '214,176,112', jelly: '217,184,255', fish: '223,238,250', crab: '255,154,108', turtle: '143,199,154', mask: '232,150,130', lantern: '255,207,122', statue: '196,192,210' };
const pats = {};
function decor(x0, y0, x1, y1) {
  const r = [], C = 230;
  for (let i = Math.floor(x0 / C) - 1; i <= x1 / C + 1; i++) for (let j = Math.floor(y0 / C) - 1; j <= y1 / C + 1; j++) {
    const h = hash(i, j); if (h > .56 || (!i && !j)) continue;
    const q = hash(i + 99, j - 31), k = M().decor.find(d => q <= d[1])[0]; r.push({ dec: k, x: (i + hash(i, j + 7) * .8) * C, y: (j + hash(i - 5, j) * .8) * C });
  }
  return r;
}
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

function drawFoe(e) {
  const s = S[e.type === 'crow' ? (Math.sin(e.ph * 16) > 0 ? 'crow' : 'crow2') : e.st > 1 ? 'statue2' : e.type]; let y = e.y, sx = 1, sy = 1, rot = 0, a = 1;
  const ice = G.freeze > 0 && !e.b.boss && e.type !== 'pot';
  if (!ice) switch (e.type) {
    case 'egg': rot = Math.sin(e.ph * 6) * .13; y -= Math.abs(Math.sin(e.ph * 6)) * 4; break;
    case 'wisp': y -= 10 + Math.sin(e.ph * 5) * 5; sy = 1 + Math.sin(e.ph * 14) * .08; break;
    case 'crow': y -= 26; break;
    case 'maiden': y -= 9 + Math.sin(e.ph * 3) * 5; rot = Math.sin(e.ph * 2) * .07; a = .93; break;
    case 'gangsi': { const h = Math.max(0, Math.sin(e.ph * 6)); y -= h * 17; sy = .92 + h * .12; sx = 1.080 - h * .1; break; }
    case 'broom': rot = e.b.ai === 'dash' && e.t < 0 && e.t > -.45 ? Math.sin(e.ph * 60) * .1 : Math.sin(e.ph * 8) * .14 + (e.da ? .35 * e.face : 0); break;
    case 'spider': y -= Math.abs(Math.sin(e.ph * 13)) * 3; sx = 1 + Math.sin(e.ph * 26) * .05; break;
    case 'snowy': y -= 9 + Math.sin(e.ph * 3) * 5; rot = Math.sin(e.ph * 2) * .06; break;
    case 'yaksha': rot = Math.sin(e.ph * 8) * .08 + (e.da ? .3 * e.face : 0); y -= Math.abs(Math.sin(e.ph * 8)) * 4; break;
    case 'beom': y -= Math.abs(Math.sin(e.ph * 9)) * 4; rot = e.da ? .12 * e.face : 0; if (e.hunt && e.t > .4) { sy = .78; sx = 1.1; rot = Math.sin(e.ph * 50) * .04; } a = 1 - (e.veil || 0) * (e.hit > 0 ? .3 : .86); break;
    case 'bulga': y -= Math.abs(Math.sin(e.ph * 6)) * 3; e.chew = (e.chew || 0) - 1 / 60; if (e.chew > 0) { sx = 1.12; sy = .9; } rot = Math.sin(e.ph * 6) * .04; break;
    case 'yama': y -= Math.abs(Math.sin(e.ph * 3)) * 4; rot = Math.sin(e.ph * 3) * .03; break;
    case 'jelly': { const v = Math.sin(e.ph * 6); y -= 12 + v * 5; sx = 1 - v * .09; sy = 1 + v * .1; break; }
    case 'fish': y -= 20 + Math.sin(e.ph * 8) * 5; rot = Math.sin(e.ph * 14) * .13; break;
    case 'crab': rot = Math.sin(e.ph * 16) * .07; y -= Math.abs(Math.sin(e.ph * 16)) * 3; break;
    case 'turtle': rot = Math.sin(e.ph * 6) * .05; y -= Math.abs(Math.sin(e.ph * 6)) * 3; break;
    case 'mask': rot = Math.sin(e.ph * 7) * .15; y -= Math.abs(Math.sin(e.ph * 7)) * 9; if (e.fake) a = .5 + Math.sin(e.ph * 18) * .1; break;
    case 'lantern': y -= 12 + Math.sin(e.ph * 4) * 5; rot = Math.sin(e.ph * (G.dark > 0 ? 14 : 4)) * .16; break;
    case 'statue': if (e.st === 1) break; if (e.st === 2) { rot = Math.sin(e.ph * 60) * .07; break; } y -= Math.abs(Math.sin(e.ph * (e.st === 3 ? 13 : 7))) * 6; rot = e.st === 3 ? .16 * e.face : 0; break;
    case 'yongwang': y -= 16 + Math.sin(e.ph * 2) * 8; rot = Math.sin(e.ph * 1.6) * .04; break;
    case 'imgeum': y -= (e.z || 0) + Math.abs(Math.sin(e.ph * 4)) * 5; rot = Math.sin(e.ph * 4) * .04; break;
    case 'water': sx = 1 + Math.sin(e.ph * 4) * .06; sy = 1 - Math.sin(e.ph * 4) * .06; break;
    case 'shade': sx = 1 + Math.sin(e.ph * 2.500) * .05; sy = 1 + Math.cos(e.ph * 2.500) * .04; break;
    case 'dokkaebi': y -= (e.z || 0) + Math.abs(Math.sin(e.ph * 5)) * 5; rot = Math.sin(e.ph * 5) * .05; break;
    case 'fox': y -= Math.abs(Math.sin(e.ph * 6)) * 7; break;
    case 'reaper': y -= 14 + Math.sin(e.ph * 2.500) * 6; break;
  }
  let X = e.x, big = 1; if (e.jolt > 0 && !ice) { const j = e.jolt / .2 * (e.b.boss ? .35 : 1), c = Math.cos(e.ja); X += c * 7 * j; y += Math.sin(e.ja) * 4 * j; if (G.en.length <= 140 || e.elite || e.b.boss) { sx *= 1 + .2 * j; sy *= 1 - .17 * j; rot += c * .2 * j; big = 1 + .1 * j; } }      // 맞으면 납작해지며 밀린다
  if (e.born > 0) { const k = 1 - e.born / .35; a *= clamp(k, .15, 1); }
  if (!e.b.boss && !e.par && !(e.veil > .5)) ctx.drawImage(S.shadow.c, e.x - e.r * 1.300, e.y - e.r * .42, e.r * 2.600, e.r); else if (e.type !== 'imugi') { const r = e.r * 1.500; ctx.drawImage(S.shadow.c, e.x - r, e.y - r * .4, r * 2, r * .8); }
  const shield = e.ga === undefined ? 0 : () => { const k = e.k * (e.clang > 0 ? 1.15 : .95), w = S.shell.w * k * (.55 + Math.abs(Math.sin(e.ga)) * .45), h = S.shell.h * k; ctx.drawImage(e.clang > .09 ? S.shell.f : S.shell.c, X + Math.cos(e.ga) * e.r * 1.15 - w / 2, y - e.r * .55 + Math.sin(e.ga) * e.r * .5 - h / 2, w, h); };      // 방패가 향한 쪽이 막히는 쪽이다
  if (shield && Math.sin(e.ga) < 0) shield();
  if (e.type === 'imugi') spr(s, X, e.y, e.k * big, { mid: 1, rot: Math.abs(e.h || 0) > Math.PI / 2 && Math.cos(e.h) < 0 ? (e.h || 0) - Math.PI : e.h || 0, flip: Math.cos(e.h || 0) < 0 ? -1 : 1, flash: e.hit > 0 && 2 });
  else if (e.par) spr(s, X, e.y, e.k * big, { mid: 1, flash: e.hit > 0 && 2 });
  else { if (e.elite) { ctx.globalCompositeOperation = 'lighter'; glow('glowR', e.x, e.y - e.r, e.r * 2.700, .55 + Math.sin(G.time * 5) * .12); ctx.globalCompositeOperation = 'source-over'; } spr(s, X, y + 3, e.k, { flip: e.face, rot, sx, sy, a, flash: e.hit > 0 && (e.b.boss ? 2 : 3) }); }
  if (shield && Math.sin(e.ga) >= 0) shield();
  if (ice) { ctx.globalAlpha = .55; ctx.fillStyle = '#bdefff'; ctx.beginPath(); ctx.ellipse(e.x, e.y - e.r, e.r * 1.150, e.r * 1.400, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
  if (e.slow > 0 && !ice && e.type !== 'pot') { ctx.globalAlpha = .75; ctx.fillStyle = '#eaf4ff'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(e.x + Math.cos(G.time * 3 + i * 2.100) * e.r, e.y - 4 + Math.sin(G.time * 3 + i * 2.100) * e.r * .35, 2.600, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
  if (e.charm > 0) spr(S.tal, e.x, e.y - e.r * 2.3 - 12 + Math.sin(G.time * 9 + e.ph) * 4, .72, { rot: Math.sin(G.time * 7 + e.ph) * .25 });
  if (e.elite) { const w = 54; ctx.fillStyle = INK; ctx.fillRect(e.x - w / 2 - 1, e.y + 9, w + 2, 6); ctx.fillStyle = '#e0503a'; ctx.fillRect(e.x - w / 2, e.y + 10, w * Math.max(0, e.hp / e.max), 4); }
}
// 백호를 탄 산신령. 다리는 호랑이 몸에 가린다. 내릴 때가 되면 깜빡여 알린다
function rider(p) {
  const u = p.moving ? Math.sin(G.time * 17) : Math.sin(G.time * 3) * .15, h = p.moving ? Math.abs(u) * 9 : 0, a = G.ride.t < 1.2 && Math.sin(G.time * 34) > 0 ? .55 : 1;
  ctx.drawImage(S.shadow.c, p.x - 52, p.y - 12, 104, 26); glow('glowB', p.x, p.y - 34, 92, .55);
  if (p.moving) for (let i = 0; i < 3; i++) { const v = (G.time * 3 + i / 3) % 1, w = 34 + v * 30; ctx.globalAlpha = (1 - v) * .6; ctx.drawImage(fxArt('poof', '224,240,255', Math.floor(v * FXN)), p.x - p.fx * (36 + v * 60) - w / 2, p.y - 8 - p.fy * (20 + v * 50) - v * 12 - w / 2, w, w); } ctx.globalAlpha = 1;
  spr(heroSprite('sansin', { cast: p.cast }), p.x - p.face * 6, p.y - 24 - h, .7, { flip: p.face, a });
  spr(S.baekho, p.x + p.face * 6, p.y + 6 - h, 1.12, { flip: p.face, rot: u * .07 * p.face, a });
}
function drawHero(x, y, ch, o = {}) {
  const k = (o.k || 1) * .7;
  ctx.drawImage(S.shadow.c, x - 27 * k, y - 10 * k, 54 * k, 20 * k);
  spr(heroSprite(ch, o), x, y + 4 * k, k, { flip: o.face || 1, rot: o.rot || 0, flash: o.flash, a: o.a ?? 1 });
}

// 대궐의 등불이 꺼진 정도 0~1. 꺼지기 직전에는 천천히 흔들려 미리 알린다
function blackout() { return G.dark > 0 ? clamp(Math.min(G.dark * 1.2, G.dark > 5 ? (DARK - G.dark) * 3 + .3 : 1), 0, 1) : M().snuff && G.envT < 2 && G.state === 'play' ? (Math.sin(G.time * 9) * .5 + .5) * .4 : 0; }
function render(dt) {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (G.state === 'title') return drawTitle();
  const p = G.p, sh = save.opt.shake ? G.shake ** 2 * 16 : 0, cx = p.x + rnd(-sh, sh), cy = p.y - 16 + rnd(-sh, sh), x0 = cx - VIEW.w / 2, y0 = cy - VIEW.h / 2, x1 = x0 + VIEW.w, y1 = y0 + VIEW.h;
  const inV = (o, m = 90) => o.x > x0 - m && o.x < x1 + m && o.y > y0 - m && o.y < y1 + m * 1.700;
  ctx.setTransform(DPR * Z, 0, 0, DPR * Z, -x0 * Z * DPR, -y0 * Z * DPR);
  ctx.fillStyle = pats[G.map] ||= ctx.createPattern(groundTile(M().ground).c, 'repeat'); ctx.fillRect(x0, y0, VIEW.w, VIEW.h);
  // 바닥에 깔리는 것
  for (const f of G.fires) { const a = Math.min(1, f.t * 2, (f.T - f.t) * 5); ctx.globalAlpha = a * .5; ctx.fillStyle = f.herb ? '#7fbf74' : f.salt ? '#dfe9f4' : f.evo ? '#2d8fd0' : '#e2622c'; ctx.beginPath(); ctx.ellipse(f.x, f.y, f.r, f.r * .66, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
  for (const z of G.zones) { const k = 1 - z.t / z.T; ctx.fillStyle = 'rgba(224,70,48,.22)'; ctx.strokeStyle = '#ff7a5c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,96,64,.38)'; ctx.beginPath(); ctx.arc(z.x, z.y, z.r * k, 0, TAU); ctx.fill(); }
  for (const q of G.waves) { const a = 1 - q.r / q.R; ctx.strokeStyle = `rgba(255,214,130,${a})`; ctx.lineWidth = 14 * a + 3; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, TAU); ctx.stroke(); ctx.strokeStyle = `rgba(216,67,46,${a})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(q.x, q.y, q.r * .82, 0, TAU); ctx.stroke(); }
  for (const f of G.fx) if (f.k === 'cast') castGround(f);
    else if (f.k === 'shout') { const q = f.t / f.T, r = f.r * (1 - q * q * .8); ctx.strokeStyle = `rgba(60,30,30,${q * .5})`; ctx.lineWidth = 12 * q + 3; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, TAU); ctx.stroke(); ctx.strokeStyle = `rgba(255,196,112,${q})`; ctx.lineWidth = 7 * q + 1; ctx.stroke(); }
    else if (f.k === 'burstjar') { const q = f.t / f.T; ctx.fillStyle = `rgba(120,232,206,${q * .4})`; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1.040 - q * q * .6), 0, TAU); ctx.fill(); ctx.strokeStyle = `rgba(214,255,244,${q})`; ctx.lineWidth = 6 * q + 1; ctx.stroke(); }
    else if (f.k === 'salt') { const q = f.t / f.T; ctx.fillStyle = `rgba(245,250,255,${q * .5})`; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1.050 - q * .35), 0, TAU); ctx.fill(); ctx.strokeStyle = `rgba(255,255,255,${q})`; ctx.lineWidth = 4; ctx.stroke(); }
  for (const g of G.gems) if (inV(g, 10)) { const s = S[g.v >= 25 ? 'gem3' : g.v >= 3 ? 'gem2' : 'gem1']; spr(s, g.x, g.y + Math.sin(G.time * 4 + g.x) * 2, g.v >= 25 ? 1.150 : .85, { mid: 1 }); }
  for (const q of G.nets) {                // 그물: 조여들며 오므라든다
    const r = q.r * (.62 + .38 * q.t / q.T), a = Math.min(1, q.t * 5); ctx.save(); ctx.beginPath(); ctx.ellipse(q.x, q.y, r, r * .8, 0, 0, TAU); ctx.fillStyle = `rgba(20,14,34,${a * .22})`; ctx.fill(); ctx.strokeStyle = `rgba(${q.evo ? '255,214,130' : '226,205,165'},${a})`; ctx.lineWidth = 4; ctx.stroke(); ctx.clip(); ctx.globalAlpha = a * .7; ctx.lineWidth = 1.6; ctx.beginPath(); const g = r / 4; for (let i = -8; i <= 8; i++) { ctx.moveTo(q.x + i * g - r, q.y - r); ctx.lineTo(q.x + i * g + r, q.y + r); ctx.moveTo(q.x + i * g + r, q.y - r); ctx.lineTo(q.x + i * g - r, q.y + r); } ctx.stroke(); ctx.restore();
  }
  for (const q of G.posts) { const a = Math.min(1, q.t * 2); ctx.strokeStyle = `rgba(255,206,130,${a * .22})`; ctx.lineWidth = 2; for (const [x, y] of q.evo ? [[q.x, q.y], [q.x2, q.y2]] : [[q.x, q.y]]) { ctx.beginPath(); ctx.arc(x, y, q.r, 0, TAU); ctx.stroke(); } }
  const hero = () => G.ride ? rider(p) : drawHero(p.x, p.y, G.ch, { walk: p.walk, mv: p.moving, cast: p.cast, face: p.face, flash: p.hurt > .15, a: p.inv > 0 && Math.sin(G.time * 40) > 0 ? .55 : 1, rot: G.state === 'dying' || G.down ? (1.500 - G.dieT) * 1.050 : 0 });
  // 앞뒤 순서대로
  const dec = decor(x0, y0, x1, y1), list = [...dec]; for (const e of G.en) if (inV(e)) list.push(e); for (const i of G.items) if (inV(i)) { i.item = 1; list.push(i); } list.push({ hero: 1, x: p.x, y: p.y }); for (const c of G.clones || []) list.push({ clone: c, x: c.x, y: c.y }); for (const q of G.posts) { list.push({ post: q, x: q.x, y: q.y }); if (q.evo) list.push({ post: q, wife: 1, x: q.x2, y: q.y2 }); } if (G.doll) list.push({ doll: 1, x: G.doll.x, y: G.doll.y }); if (G.kid && inV(G.kid, 60)) list.push({ kid: G.kid, x: G.kid.x, y: G.kid.y }); if (G.altar && inV(G.altar, 160)) list.push({ altar: 1, x: G.altar.x, y: G.altar.y }); if (G.gale) list.push({ gale: 1, x: G.gale.x, y: G.gale.y }); const hw = G.wep.find(w => w.pets); if (hw) for (const c of hw.pets) list.push({ pet: c, evo: hw.evo, x: c.x, y: c.y }); list.sort((a, b) => a.y - b.y);
  ctx.globalCompositeOperation = 'lighter';
  for (const i of G.items) if (i.k !== 'coin' && inV(i)) {      // 떨어진 도구: 빛기둥이 서고 빛살이 돈다
    const big = i.k === 'chest' ? 1.5 : 1, in1 = Math.min(1, i.t * 4), y = i.y - 18;
    spr(S.beam, i.x, i.y, big, { a: in1 * (.8 + Math.sin(G.time * 3 + i.x) * .2) }); spr(S.rays, i.x, y, .56 * big * in1 + .001, { mid: 1, rot: G.time * .7 + i.x, a: .8 });
    for (let j = 0; j < 3; j++) { const v = (G.time * .7 + j / 3) % 1; glow('glowW', i.x + Math.sin(j * 2.4 + i.x) * 19 * big, i.y - 4 - v * 56 * big, 7 * (1 - v) + 2, Math.sin(v * Math.PI)); }
  }
  ctx.globalCompositeOperation = 'source-over';
  for (const o of list) {
    if (o.dec === 'lava') spr(S.lava, o.x, o.y, 1);
    else if (o.dec) { const near = (S[o.dec].h > 140) && Math.abs(p.x - o.x) < 60 && p.y < o.y && p.y > o.y - 170; ctx.drawImage(S.shadow.c, o.x - S[o.dec].w * .45, o.y - 12, S[o.dec].w * .9, 22); spr(S[o.dec], o.x, o.y, 1, { a: near ? .5 : 1 }); }
    else if (o.hero) hero();
    else if (o.post) { const q = o.post, up = Math.min(1, (q.T - q.t) * 6), c = q.cry > 0 ? q.cry * 4 : 0; ctx.drawImage(S.shadow.c, o.x - 24, o.y - 8, 48, 16); spr(o.wife ? S.totem2 : S.totem, o.x + Math.sin(G.time * 70) * c * 1.500, o.y + 4, 1, { sx: 1 + c * .1, sy: up * (1 + c * .08), a: Math.min(1, q.t * 3) }); }
    else if (o.clone) { const c = o.clone; glow('glowB', c.x, c.y - 28, 54, .5); drawHero(c.x, c.y, G.ch, { walk: p.walk, mv: p.moving, cast: c.cast, face: c.face, a: Math.min(.78, c.t * 1.5) }); }
    else if (o.kid) {
      const k = o.kid, y = o.y - 5 - Math.sin(G.time * 3) * 4, cry = k.st === 'lost'; ctx.drawImage(S.shadow.c, o.x - 15, o.y - 5, 30, 10); glow('glowB', o.x, y - 24, 46, .5); spr(S.kid, o.x + (cry ? Math.sin(G.time * 22) * .8 : 0), y, 1, { flip: k.face, a: k.inv > 0 && k.st === 'follow' && Math.sin(G.time * 30) > 0 ? .45 : .92 });
      if (cry) { ctx.fillStyle = '#8fd8ff'; for (const s of [-1, 1]) { const u = (G.time * 1.4 + (s > 0 ? .5 : 0)) % 1; ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.arc(o.x + s * (5 + u * 5), y - 34 + u * 20, 2.4, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
      if (k.st === 'follow') for (let i = 0; i < KID.life; i++) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(o.x + (i - 1) * 11, y - 64, 4.6, 0, TAU); ctx.fill(); ctx.fillStyle = i < k.life ? '#8fd8ff' : '#4a4360'; ctx.beginPath(); ctx.arc(o.x + (i - 1) * 11, y - 64, 3.2, 0, TAU); ctx.fill(); }
    }
    else if (o.altar) { ctx.drawImage(S.shadow.c, o.x - 62, o.y - 16, 124, 32); glow('glow', o.x, o.y - 60, 130 + Math.sin(G.time * 3) * 10, .55); spr(S.altar, o.x, o.y + 6, 1.1); }
    else if (o.gale) { const a = Math.min(1, G.gale.t * 2); ctx.lineCap = 'round'; for (let i = 0; i < 11; i++) { const u = i / 10, s = G.time * 11 + i * .9, r = 14 + u * 62; ctx.strokeStyle = `rgba(${i % 2 ? '215,235,250' : '140,175,215'},${a * (.9 - u * .35)})`; ctx.lineWidth = 8 - u * 2; ctx.beginPath(); ctx.ellipse(o.x + Math.sin(G.time * 5 + u * 4) * 10 * u, o.y - u * 150, r, r * .3, 0, s, s + 4.4); ctx.stroke(); } }
    else if (o.doll) { const t = G.doll.t; ctx.drawImage(S.shadow.c, o.x - 24, o.y - 8, 48, 16); spr(S.i_doll, o.x, o.y, 2, { rot: Math.sin(G.time * (t < 1.5 ? 40 : 7)) * .09 }); }
    else if (o.pet) { const c = o.pet, h = c.mv ? Math.abs(Math.sin(c.ph * 16)) * 7 : 0; ctx.drawImage(S.shadow.c, c.x - 14, c.y - 5, 28, 10); spr(o.evo ? S.phoenix : S.hen, c.x, c.y + 2 - h - (o.evo ? 6 : 0), o.evo ? .95 : .78, { flip: c.face, rot: c.mv ? Math.sin(c.ph * 16) * .14 : 0 }); }
    else if (o.item) { const b = Math.abs(Math.sin(G.time * 3 + o.x)) * 5; ctx.drawImage(S.shadow.c, o.x - 13, o.y - 5, 26, 10); spr(o.k === 'coin' ? S.coin : o.k === 'chest' ? S.chest : S['i_' + o.k], o.x, o.y - b, o.k === 'coin' ? .8 : o.k === 'chest' ? .95 : 1, o.k === 'coin' ? { sx: Math.max(.22, Math.abs(Math.cos(G.time * 4 + o.x))) } : {}); }
    else drawFoe(o);
  }
  { let n = 0; const most = G.en.length > 360 ? 0 : G.en.length > 140 ? 9 : 40; for (const f of G.fx) if (f.k === 'soul' && f.e && !f.e.par && f.e.type !== 'imugi' && inV(f) && n++ < most) {      // 쓰러진 요괴가 맞은 쪽으로 튕겨 나가며 사라진다
    const e = f.e, v = 1 - f.t / f.T, u = Math.min(1, v * 1.700), big = e.b.boss ? .3 : 1, c = Math.cos(f.a), x = f.x + c * 58 * u * big, y = f.y + Math.sin(f.a) * 34 * u * big;
    if (u < 1) spr(S[e.type], x, y + 3 - Math.sin(u * Math.PI) * 26 * big, e.k * (1.080 - u * .4), { flip: e.face, rot: (c < 0 ? -1 : 1) * u * 1.500 * big, a: 1 - u * .8, flash: u < .3 && !e.b.boss ? 3 : 0 });
    if (v > .42) { const w = (e.r * 2.600 + 26) * (e.b.boss ? 1.600 : 1); ctx.globalAlpha = .75; ctx.drawImage(fxArt('poof', SMOKE[e.type] || '188,172,214', Math.min(FXN - 1, Math.floor((v - .42) / .58 * FXN))), x - w / 2, y - e.r - w / 2, w, w); ctx.globalAlpha = 1; }
  } }
  for (const s of G.shots) if (inV(s, 60)) { if (s.k === 'talis') spr(S.talis, s.x, s.y, 1, { mid: 1, rot: Math.atan2(s.vy, s.vx) + Math.PI / 2 }); else if (s.k === 'arrow') spr(S.arrow, s.x, s.y, 1.050, { mid: 1, rot: Math.atan2(s.vy, s.vx) }); else if (s.k === 'tiger') { const f = s.vx < 0 ? -1 : 1, a = Math.min(1, s.t * 4) * (s.evo ? .72 : .9), u = Math.sin(s.t * 18); spr(S.tiger, s.x, s.y - Math.abs(u) * 9, s.r / 34, { mid: 1, flip: f, rot: Math.atan2(s.vy, Math.abs(s.vx)) * .7 * f + u * .08, a }); } else if (s.k === 'bean') spr(S.bean, s.x, s.y, s.src && 1.100, { mid: 1, rot: s.t * 20 }); else if (s.k === 'ghost') spr(S.wisp, s.x, s.y, .5, { mid: 1, a: .85, rot: Math.sin(G.time * 12 + s.x) * .2 }); else if (s.k === 'spell') { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(G.time * 14); ctx.drawImage(fxArt('zap', '150,232,255', 1), -21, -21, 42, 42); ctx.restore(); } else if (s.k === 'kid') { glow('glowB', s.x, s.y, 30, .95); ctx.fillStyle = '#eafaff'; ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, TAU); ctx.fill(); } else if (s.k === 'spear') { ctx.strokeStyle = '#e9d3a0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x, p.y - 20); ctx.lineTo(s.x, s.y); ctx.stroke(); spr(S.spear, s.x, s.y, 1.1, { mid: 1, rot: s.back ? Math.atan2(s.y - p.y + 14, s.x - p.x) : s.a }); } else if (s.k === 'top') { ctx.drawImage(S.shadow.c, s.x - 13, s.y + 6, 26, 10); spr(S.top, s.x, s.y - 4, s.r / 15 * (s.evo ? 1.25 : 1), { mid: 1, sx: Math.cos(s.t * 34) * .25 + .85, rot: Math.sin(s.t * 13) * .16 }); } else spr(S.fan, s.x, s.y, s.r / 21, { mid: 1, rot: s.age * 17 }); }
  if (G.pas.t_gwangdae) {                  // 상모 끈
    const q = sangmo(G.pas.t_gwangdae, 14); ctx.lineCap = ctx.lineJoin = 'round'; for (const [c, w] of [[INK, 9], ['#fffaf0', 5]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p.x, p.y - 62); for (const [x, y] of q) ctx.lineTo(x, y); ctx.stroke(); }
    ctx.strokeStyle = '#e5483a'; ctx.lineWidth = 5; ctx.beginPath(); for (const [x, y] of q.slice(-3)) ctx.lineTo(x, y); ctx.stroke();
  }
  for (const w of G.wep) if (w.pos) for (const [x, y, a] of w.pos) spr(S.bell, x, y, 1.050, { mid: 1, rot: a + Math.PI / 2 });

  const kw = G.wep.find(w => w.fly), jw = G.wep.find(w => w.id === 'jar');
  if (kw) for (const c of kw.fly) {         // 연줄은 살짝 처지고, 연은 줄 끝에서 흔들린다
    const mx = (p.x + c.x) / 2, my = (p.y - 20 + c.y) / 2 + 9; ctx.lineCap = 'round'; for (const [col, w] of [['rgba(30,18,44,.65)', 4.500], ['#fff8e4', 2]]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p.x, p.y - 26); ctx.quadraticCurveTo(mx, my, c.x, c.y); ctx.stroke(); }
    spr(kw.evo ? S.ray : S.kite, c.x, c.y, kw.evo ? .8 : .78, { mid: 1, rot: Math.sin(G.time * 5 + c.a) * .16 + Math.cos(c.a) * .3 });
  }
  if (jw && G.state !== 'dying') { const u = Math.min(1, (jw.soul || 0) / wst(jw).need), x = p.x - p.face * 30, y = p.y - 52 + Math.sin(G.time * 3) * 3; glow('glowB', x, y, 16 + u * 24, .3 + u * .6); spr(S.jar, x, y, .5 + (u >= 1 ? Math.sin(G.time * 30) * .03 : 0), { mid: 1 }); }
  for (const l of G.lamps) { const k = l.t / l.T, x = l.x0 + (l.x - l.x0) * k + Math.sin(k * 7 + l.ph) * 9, y = l.y0 + (l.y - l.y0) * k - Math.sin(k * Math.PI) * 60; glow('glowR', x, y, 46, .6); spr(S.deung, x, y, 1, { mid: 1, rot: Math.sin(G.time * 6 + l.ph) * .14 }); }
  for (const l of G.lobs) { const k = l.t / l.T; spr(l.k === 'net' ? S.netb : l.k === 'jar' ? S.jar : S.gourd, l.x0 + (l.x - l.x0) * k, l.y0 + (l.y - l.y0) * k - Math.sin(k * Math.PI) * 90, 1, { mid: 1, rot: k * 9 }); }

  // 어둠: 등불 둘레만 밝다. 날이 샐수록 옅어진다
  const N = M().night, dim = blackout(), lt = M().light * (1 - dim * .42), k = G.state === 'dawn' || G.state === 'win' ? 0 : clamp(G.t / NIGHT, 0, 1), deep = Math.sin(Math.min(1, k * 1.150) * Math.PI) ** .7;
  const col = k < .75 ? mix(N[0], N[1], Math.min(1, k * 2)) : mix(N[1], N[2], (k - .75) * 4), al = G.state === 'dawn' ? Math.max(0, .4 - G.dawnT * .3) : G.endless ? .5 : .38 + deep * .28 - Math.max(0, k - .8) * 1.100 + dim * .24;
  const D = Z / 4, P = o => [(o.x - x0) * D, (o.y - y0) * D];
  dg.globalCompositeOperation = 'source-over'; dg.clearRect(0, 0, dark.width, dark.height); dg.fillStyle = `rgba(${col.map(Math.round)},${clamp(al, 0, .8)})`; dg.fillRect(0, 0, dark.width, dark.height); dg.globalCompositeOperation = 'destination-out';
  const hole = (o, r, a = 1) => { const [x, y] = P(o); dg.globalAlpha = a; dg.drawImage(S.glowW.c, x - r * D, y - r * D, r * 2 * D, r * 2 * D); };
  hole(p, 430 * lt); hole(p, 260 * lt, .8); for (const o of dec) if (LIT[o.dec]) hole({ x: o.x, y: o.y - LIT[o.dec][1] }, LIT[o.dec][2], 1 - dim); for (const f of G.fires) hole(f, f.r * 2.500, .8); for (const e of G.en) if (e.b.glow) hole(e, e.b.boss ? 240 : 70, .8); for (const b of G.bad) hole(b, 50, .8); dg.globalAlpha = 1;
  ctx.imageSmoothingEnabled = true; ctx.drawImage(dark, x0, y0, dark.width / D, dark.height / D);

  // 빛
  ctx.globalCompositeOperation = 'lighter';
  glow('glow', p.x, p.y - 20, 150, .2);
  for (const o of dec) { const l = LIT[o.dec]; if (l) glow(l[0], o.x, o.y - l[1], l[2] * .45 + Math.sin(G.time * 7 + o.x) * 5, .65 * (1 - dim)); }
  for (const f of G.fires) { const a = Math.min(1, f.t * 2, (f.T - f.t) * 5), n = 7; if (!inV(f, f.r + 40)) continue; for (let i = 0; i < n; i++) { const q = (G.time * 1.300 + i / n) % 1, an = i * 2.400; glow(f.salt || f.herb ? 'glowW' : f.evo ? 'glowB' : 'glowR', f.x + Math.cos(an) * f.r * .62, f.y + Math.sin(an) * f.r * .4 - q * 34, (1 - q) * 21 + 5, a * (1 - q) * .8); glow('glow', f.x + Math.cos(an) * f.r * .55, f.y + Math.sin(an) * f.r * .36 - q * 20, (1 - q) * 12, a * (1 - q)); } }
  for (const e of G.en) if (e.b.glow && inV(e)) glow(e.b.glow, e.x, e.y - e.r, e.b.boss ? 130 : 38, e.b.boss ? .4 : .5);
  for (const s of G.shots) if (s.k !== 'bean' && inV(s, 30)) glow(s.k === 'fan' || s.k === 'ghost' ? 'glowB' : 'glow', s.x, s.y, s.r * 2, .35);
  for (const w of G.wep) if (w.pos) for (const [x, y] of w.pos) glow('glow', x, y, 24, .45);
  for (const q of G.posts) if (q.evo) { const a = Math.min(1, q.t * 2), f = Math.sin(G.time * 22) * .15; ctx.lineCap = 'round'; for (const [w, c] of [[20, '255,150,80'], [6, '255,240,200']]) { ctx.strokeStyle = `rgba(${c},${a * (w > 9 ? .28 : .75) + f * .4})`; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(q.x, q.y - 34); ctx.lineTo((q.x + q.x2) / 2, (q.y + q.y2) / 2 - 34 + Math.sin(G.time * 17) * 7); ctx.lineTo(q.x2, q.y2 - 34); ctx.stroke(); } }
  for (const g of G.stars) {                // 별자리
    const a = Math.min(1, g.t * 2, (g.T - g.t) * 5 + .2), at = e => [e.x, e.y - e.r * 1.900 - 8]; ctx.lineJoin = 'round'; for (const [w, c] of [[9, `rgba(110,160,255,${a * .3})`], [2.500, `rgba(225,238,255,${a * .9})`]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); for (const e of g.list) ctx.lineTo(...at(e)); ctx.stroke(); }
    for (const e of g.list) { const [x, y] = at(e); glow('glowB', x, y, 24, a * .7); spr(S.star, x, y, e.dead ? .6 : .95, { mid: 1, a, rot: Math.sin(G.time * 4 + e.ph) * .2 }); }
  }
  if (G.en.length <= 360) { ctx.lineCap = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(170,240,255,.42)'; ctx.beginPath(); for (const g of G.gems) if (g.go > 120 && inV(g, 0)) { const dx = g.x - p.x, dy = g.y - p.y + 14, d = Math.hypot(dx, dy) || 1, L = Math.min(38, g.go * .05); ctx.moveTo(g.x, g.y); ctx.lineTo(g.x + dx / d * L, g.y + dy / d * L); } ctx.stroke(); }
  for (const i of G.items) if (i.k !== 'coin' && inV(i)) glow('glow', i.x, i.y - 16, i.k === 'chest' ? 70 + Math.sin(G.time * 4) * 8 : 38, .5);
  for (const f of G.fx) {
    const q = f.t / f.T;
    if (f.k === 'bolt') { let x = f.from ? f.from.x : f.x + 40 * Math.sin(f.seed), y = f.from ? f.from.y : f.y - 460; const n = f.from ? 5 : 10, sx = x, sy = y; ctx.beginPath(); ctx.moveTo(x, y); for (let i = 1; i <= n; i++) { const j = i < n ? 17 : 0; ctx.lineTo(sx + (f.x - sx) * i / n + Math.sin(f.seed * i * 9 + (q * 4 | 0)) * j, sy + (f.y - sy) * i / n); } ctx.strokeStyle = `rgba(150,170,255,${q * .7})`; ctx.lineWidth = 13 * q; ctx.stroke(); ctx.strokeStyle = `rgba(255,250,215,${q})`; ctx.lineWidth = 4; ctx.stroke(); glow('glow', f.x, f.y, f.r * 1.500, q); }
    else if (f.k === 'slash') { const s = f.side ? -1 : 1, u = 1 - q; ctx.lineCap = 'butt'; for (let i = 0; i < 5; i++) { ctx.strokeStyle = `rgba(${i < 2 ? '255,255,245' : '150,205,255'},${q * (1 - i * .17)})`; ctx.lineWidth = 9 - i; const r = f.r * (.95 - i * .085), a0 = f.a - f.h * s, a1 = f.a - f.h * s + 2 * f.h * s * Math.min(1, u * 1.900 + .25); ctx.beginPath(); ctx.arc(p.x, p.y - 12, r, a0, a1, s < 0); ctx.stroke(); } }
    else if (f.k === 'spark') {             // 맞은 자리의 섬광: 퍼지는 고리와, 치명타면 때린 방향으로 뻗는 빛줄기
      const u = 1 - q, blue = parseInt(f.col) < 200; glow(blue ? 'glowB' : 'glow', f.x, f.y, f.r * (f.crit ? 1.9 : 1.4), q * .6);
      if (u < .3) glow('glowW', f.x, f.y, f.r * (f.crit ? 1.1 : .7), 1 - u / .3);
      ctx.strokeStyle = `rgba(${f.col},${q * .65})`; ctx.lineWidth = (f.crit ? 5 : 3) * q; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (.4 + (1 - q * q) * (f.crit ? 1.7 : 1)), 0, TAU); ctx.stroke();
      if (f.crit) { spr(S.flare, f.x, f.y, .55 + u * .7, { mid: 1, rot: f.a, a: q, sy: q }); spr(S.flare, f.x, f.y, .35 + u * .3, { mid: 1, rot: f.a + Math.PI / 2, a: q, sy: q }); }
    }
    else if (f.k === 'bloom') {              // 연등이 터지는 불꽃: 빛 가닥이 퍼지며 처진다
      const u = 1 - q, o = 1 - (1 - u) ** 3, n = 22; glow('glow', f.x, f.y, f.r * (1.2 - u * .5), q * .8); if (u < .25) glow('glowW', f.x, f.y, f.r * .7, 1 - u * 4); ctx.lineCap = 'round';
      for (let i = 0; i < n; i++) { const a = i / n * TAU + f.seed, R = f.r * (i % 2 ? 1.05 : .68), x = f.x + Math.cos(a) * R * o, y = f.y + Math.sin(a) * R * o + u * u * 34, b = Math.max(0, o - .3); ctx.strokeStyle = `rgba(${['255,214,120', '255,132,92', '255,170,200', '160,235,210'][i % 4]},${Math.min(1, q * 1.8)})`; ctx.lineWidth = 5 * q + 1; ctx.beginPath(); ctx.moveTo(f.x + Math.cos(a) * R * b, f.y + Math.sin(a) * R * b + u * u * 16); ctx.lineTo(x, y); ctx.stroke(); glow('glowW', x, y, 8 * q + 3, q); }
    }
    else if (f.k === 'rays') { const u = 1 - q, k = 1 - q ** 3; spr(S.rays, f.x, f.y, f.r / 100 * (.35 + k * .65), { mid: 1, rot: u * .9 + f.x, a: q }); spr(S.rays, f.x, f.y, f.r / 100 * (.2 + k * .5), { mid: 1, rot: -u * 1.4, a: q * .5 }); glow('glow', f.x, f.y, f.r * .55 * q, q * .7); }
    else if (f.k === 'get') { const u = 1 - q; spr(S.rays, p.x, p.y - 112 - u * 40, .62 * Math.min(1, u * 7), { mid: 1, rot: G.time * 1.6, a: Math.min(1, q * 3) }); glow('glow', p.x, p.y - 30, 90, q * .5); }
    else if (f.k === 'pop') glow('glow', f.x, f.y, f.r * (1.500 - q * .4), q);
    else if (f.k === 'ring') { ctx.strokeStyle = `rgba(${f.col},${q})`; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1 - q * q * .8), 0, TAU); ctx.lineWidth = 34 * q; ctx.globalAlpha = .35; ctx.stroke(); ctx.globalAlpha = 1; ctx.lineWidth = 13 * q; ctx.stroke(); ctx.strokeStyle = `rgba(255,255,255,${q * .8})`; ctx.lineWidth = 3.5 * q; ctx.stroke(); }
    else if (f.k === 'pillar') { const h = 190 * Math.sin(Math.min(1, (1 - q) * 2.200) * 1.570) * Math.min(1, q * 2.500); for (let i = 0; i < 9; i++) { const u = i / 9, wob = Math.sin(G.time * 26 + i * 1.700) * 7 * u; glow('glowR', f.x + wob, f.y - u * h, f.r * (1.050 - u * .6), q); glow('glow', f.x + wob, f.y - u * h * .85, f.r * (.6 - u * .35), q); } }
    else if (f.k === 'slam') { ctx.strokeStyle = `rgba(255,205,130,${q})`; ctx.lineWidth = 26 * q; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1 - q * q * .8), 0, TAU); ctx.stroke(); ctx.lineWidth = 6 * q + 1; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .2; ctx.beginPath(); ctx.moveTo(f.x, f.y); for (let j = 1; j <= 4; j++) { const R = f.r * j / 4 * (1 - q * .4), b = a + Math.sin(i * 7 + j * 3) * .13; ctx.lineTo(f.x + Math.cos(b) * R, f.y + Math.sin(b) * R); } ctx.stroke(); } glow('glow', f.x, f.y, f.r, q * .7); }
    else if (f.k === 'hawk') { const u = 1 - q, s = u < .5 ? 1 - u * 2 : u * 2 - 1, x = f.x + (u - .5) * 420, y = f.y - 20 - s * s * 190; glow('glow', f.x, f.y, 60, 1 - s); spr(S.hawk, x, y, 1); }
    else if (f.k === 'arrowhit') { glow('glow', f.x, f.y, f.r * 1.300, q); ctx.strokeStyle = `rgba(255,250,225,${q})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(f.x + 26, f.y - 190 * q - 30); ctx.lineTo(f.x, f.y); ctx.stroke(); }
    else if (f.k === 'aim') { ctx.strokeStyle = `rgba(255,80,60,${.75 - q * .5})`; ctx.lineWidth = 38 * (1 - q) + 5; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x + Math.cos(f.a) * 480, f.y + Math.sin(f.a) * 480); ctx.stroke(); }
    else if (f.k === 'soul' && G.en.length <= 140 && q > .72 && f.e) glow('glow', f.x, f.y - f.e.r, f.e.r + 34, (q - .72) / .28 * .7);
    else if (f.k === 'soul' && G.en.length <= 140) glow('glowP', f.x, f.y - (1 - q) * 34 - 12, 22 * q + 6, q * .6);
  }
  ctx.globalCompositeOperation = 'source-over';
  for (const f of G.fires) if (f.herb) for (let i = 0; i < 7; i++) { const v = (G.time * .45 + i / 7) % 1, w = 60 + v * 54, a = i * 2.400; ctx.globalAlpha = Math.sin(v * Math.PI) * .42 * Math.min(1, f.t); ctx.drawImage(fxArt('poof', '168,214,132', 0), f.x + Math.cos(a) * f.r * .62 - w / 2, f.y + Math.sin(a) * f.r * .5 - v * 62 - w / 2, w, w); } ctx.globalAlpha = 1;
  for (const f of G.fx) if (f.k === 'cast') castTop(f); else if (f.k === 'arrowhit') { const d = Math.max(0, f.t / f.T - .55) / .45; spr(S.arrow, f.x - d * 46, f.y - 16 - d * 230, 1.500, { mid: 1, rot: 1.370, a: Math.min(1, f.t / f.T * 2.500) }); }
  for (const f of G.fx) if (f.k === 'spark') {      // 맞은 자리의 그림. 베는 무기는 초승달, 불은 불꽃, 벼락은 전기, 나머지는 별 모양
    const i = Math.min(FXN - 1, Math.floor((1 - f.t / f.T) * FXN)), kind = HITART[f.s === 'skill' ? G.ch : f.s] || 'burst', w = f.r * (f.crit ? 2.800 : 2.700), turn = kind === 'slash' ? f.a + (f.seed > 4.500 ? .55 : -.55) : kind === 'flame' ? 0 : f.seed;
    ctx.save(); ctx.translate(f.x, f.y); if (f.crit) { ctx.save(); ctx.rotate(f.seed * .1); ctx.drawImage(fxArt('crit', '255,196,70', i), -w / 2, -w / 2, w, w); ctx.restore(); } if (!f.crit || kind !== 'burst') { ctx.rotate(turn); ctx.drawImage(fxArt(kind, f.col, i), -w / 2, -w / 2, w, w); } ctx.restore();
  }
  hero();                                  // 요괴와 빛에 묻히지 않도록 주인공을 한 번 더 그린다
  if (G.rains.length || G.beams.length) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (const r of G.rains) { const a = Math.min(1, r.t * 2, (r.T - r.t) * 5); glow('glowR', r.x, r.y, r.r * 1.2, .35 * a); for (let k = 0; k < 2; k++) { ctx.strokeStyle = k ? `rgba(255,246,205,${a})` : `rgba(255,160,70,${a * .6})`; ctx.lineWidth = k ? 1.8 : 5; ctx.beginPath(); for (let i = 0; i < 26; i++) { const h = hash(i, 17), v = (G.time * (1.1 + h * .7) + h * 7) % 1, x = r.x + Math.cos(i * 2.4) * r.r * Math.sqrt(hash(i, 5)), y = r.y + Math.sin(i * 2.4) * r.r * .8 * Math.sqrt(hash(i, 5)) - (1 - v) * 150; ctx.moveTo(x, y); ctx.lineTo(x + 2, y + 13 + v * 9); } ctx.stroke(); } }
    for (const b of G.beams) { const u = b.t / b.T, a = Math.min(1, u * 4, (1 - u) * 9), x = p.x, y = p.y - 14, L = b.r * Math.min(1, (1 - u) * 7), X = x + Math.cos(b.a) * L, Y = y + Math.sin(b.a) * L, col = b.moon ? '130,190,255' : '255,196,84'; for (const [w, al, c] of [[2.6, .2, col], [1.5, .45, col], [.6, .95, '255,253,236']]) { ctx.strokeStyle = `rgba(${c},${al * a})`; ctx.lineWidth = b.w * w; ctx.beginPath(); ctx.moveTo(x + Math.cos(b.a) * 22, y + Math.sin(b.a) * 22); ctx.lineTo(X, Y); ctx.stroke(); } glow(b.moon ? 'glowB' : 'glow', X, Y, b.w * 3.4, a); glow('glowW', x + Math.cos(b.a) * 22, y + Math.sin(b.a) * 22, b.w * 1.6, a); }
    ctx.restore();
  }
  if (G.moon) { const q = Math.max(0, G.moon.t / TRICK.moonT), { x, y } = G.moon, k = 1.7 - q * .5; ctx.globalAlpha = .55 * (1 - q); ctx.fillStyle = '#140c24'; ctx.beginPath(); ctx.ellipse(x, y, 130 - q * 60, 46 - q * 22, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = `rgba(255,240,190,${.3 + (1 - q) * .5})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, TRICK.moonR * (1 - q), 0, TAU); ctx.stroke(); const Y = y - 60 - q * q * 720; glow('glow', x, Y, 230 * k * .7, .9); for (let i = 1; i < 5; i++) glow('glow', x, Y - i * 70 * k, (100 - i * 16) * k, .34); spr(S.moonfall, x, Y, k, { mid: 1, rot: q * 1.5 }); }
  if (G.dragon) { const a = Math.min(1, G.dragon.t * 2, (TRICK.pearlT - G.dragon.t) * 3); for (let i = DRAGON - 1; i >= 0; i--) { const q = dragonAt(i); if (i % 5 === 0) glow('glowB', q.x, q.y, 92, a * .55); if (i) spr(S.dseg, q.x, q.y, (1 - (i / DRAGON) ** 1.6 * .7) * .98, { mid: 1, a, rot: q.h + Math.PI / 2 }); else { const back = Math.cos(q.h) < 0; spr(S.dragon, q.x, q.y, 1.1, { mid: 1, a, rot: back ? q.h - Math.PI : q.h, flip: back ? -1 : 1 }); } } if (Math.random() < .6) { const q = dragonAt(rnd(DRAGON) | 0); G.parts.push({ x: q.x, y: q.y, vx: rnd(-40, 40), vy: rnd(-70, 10), t: .6, T: .6, r: rnd(2, 4), col: '#aef0ff' }); } }
  for (const f of G.fx) if (f.k === 'get') { const u = 1 - f.t / f.T, pop = u < .16 ? u / .16 * 1.35 : 1 + Math.max(0, .35 - (u - .16) * 3); spr(S['i_' + f.i], p.x, p.y - 112 - u * 40, .95 * pop, { mid: 1, a: Math.min(1, (1 - u) * 5) }); }
  for (const b of G.bad) spr(S.orb, b.x, b.y, 1.150, { mid: 1 });
  if (G.en.length > 140) for (const q of G.parts) { if (!inV(q, 6)) continue; ctx.globalAlpha = Math.min(1, q.t * 3); ctx.fillStyle = q.col; ctx.fillRect(q.x - q.r, q.y - q.r, q.r * 2, q.r * 2); }
  else for (const q of G.parts) { if (!inV(q, 20)) continue; ctx.lineCap = 'round'; ctx.globalAlpha = Math.min(1, q.t * 3); ctx.strokeStyle = q.col; ctx.lineWidth = q.r * 1.900; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - q.vx * .045, q.y - q.vy * .045 - .1); ctx.stroke(); if (q.r > 1.9) { ctx.strokeStyle = '#fffbea'; ctx.lineWidth = q.r * .75; ctx.stroke(); } } ctx.globalAlpha = 1;
  if (p.ward > 0 && !G.ride) { const a = p.ward < 1.500 ? .4 + Math.sin(G.time * 18) * .3 : .8; ctx.strokeStyle = `rgba(255,224,122,${a})`; ctx.fillStyle = `rgba(255,224,122,${a * .16})`; ctx.lineWidth = 3.500; ctx.beginPath(); ctx.arc(p.x, p.y - 32, 50, 0, TAU); ctx.fill(); ctx.stroke(); }
  if (G.orb > 0) { const a = G.time * 4, x = p.x + Math.cos(a) * 34, y = p.y - 34 + Math.sin(a) * 12; glow('glowP', x, y, 34, G.orb < 2 ? .5 + Math.sin(G.time * 18) * .4 : .95); spr(S.i_orb, x, y + 8, .55); }
  if (G.tonic > 0 && Math.random() < .35) G.parts.push({ x: p.x + rnd(-20, 20), y: p.y - rnd(50), vx: 0, vy: -70, t: .5, T: .5, r: rnd(2, 4), col: '#8fe9ff' });
  if (p.zeal > 0 && Math.random() < .4) G.parts.push({ x: p.x + rnd(-18, 18), y: p.y - rnd(50), vx: 0, vy: -90, t: .45, T: .45, r: rnd(2, 4), col: '#ff9a4c' });
  // 체력 막대
  if (G.state === 'play') { const w = 46; ctx.fillStyle = INK; ctx.fillRect(p.x - w / 2 - 1.500, p.y + 10, w + 3, 8); ctx.fillStyle = p.hp / G.s.hp < .3 ? '#ff5d47' : '#74cf8c'; ctx.fillRect(p.x - w / 2, p.y + 11.500, w * clamp(p.hp / G.s.hp, 0, 1), 5); }
  ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  for (const q of G.txt) {
    ctx.globalAlpha = Math.min(1, q.t * 4) * (!q.bad && !q.heal && !q.name && Math.abs(q.x - p.x) < 34 && q.y < p.y + 12 && q.y > p.y - 66 ? .3 : 1);
    if (q.name) { ctx.font = '700 20px "Gowun Batang",serif'; ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.fillStyle = '#ffd968'; ctx.strokeText(q.s, q.x, q.y); ctx.fillText(q.s, q.x, q.y); }
    else { const u = q.T && (q.crit || G.en.length < 140) ? Math.max(0, 1 - (q.T - q.t) / .13) : 0; number(String(q.s), q.bad ? 'bad' : q.heal ? 'heal' : q.crit ? 'crit' : 'hit', q.x, q.y, (1 + u * (q.crit ? 1.1 : .6)) * (q.T ? 1 + Math.min(.45, Math.max(0, Math.log10(q.s / 25)) * .25) : 1)); }
  } ctx.globalAlpha = 1;

  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); weather(x0, y0);
  if (G.flash > 0) { ctx.fillStyle = `rgba(255,240,205,${Math.min(.75, G.flash)})`; ctx.fillRect(0, 0, W, H); }
  if (G.freeze > 0) { ctx.fillStyle = 'rgba(150,220,255,.12)'; ctx.fillRect(0, 0, W, H); }
  const low = p.hp / G.s.hp; if (p.hurt > 0 || low < .3) { const a = Math.max(p.hurt * 1.500, low < .3 ? .22 + Math.sin(G.time * 5) * .08 : 0), v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.hypot(W, H) * .55); v.addColorStop(0, 'rgba(190,20,30,0)'); v.addColorStop(1, `rgba(190,20,30,${a})`); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H); }
  // 화면 밖 혼령, 서낭당, 보물함 방향
  if (G.kid?.st === 'lost' && !inV(G.kid, -20)) { const o = G.kid, a = Math.atan2(o.y - p.y, o.x - p.x), r = Math.min(W, H) * .32, x = W / 2 + Math.cos(a) * r, y = H / 2 + Math.sin(a) * r; ctx.save(); ctx.translate(x, y); ctx.drawImage(S.kid.c, -14, -18, 28, 36); ctx.rotate(a); ctx.fillStyle = '#bfe6ff'; ctx.beginPath(); ctx.moveTo(33, 0); ctx.lineTo(21, -8); ctx.lineTo(21, 8); ctx.fill(); ctx.restore(); }
  if (G.altar && !inV(G.altar, -20) && (G.altar.t > 12 || Math.sin(G.time * 9) > -.3)) { const o = G.altar, a = Math.atan2(o.y - p.y, o.x - p.x), r = Math.min(W, H) * .4, x = W / 2 + Math.cos(a) * r, y = H / 2 + Math.sin(a) * r; ctx.save(); ctx.translate(x, y); ctx.drawImage(S.altar.c, -17, -22, 34, 43); ctx.rotate(a); ctx.fillStyle = '#8fe6a4'; ctx.beginPath(); ctx.moveTo(38, 0); ctx.lineTo(26, -8); ctx.lineTo(26, 8); ctx.fill(); ctx.restore(); }
  for (const i of G.items) if (i.k === 'chest' && !inV(i, -20)) { const a = Math.atan2(i.y - p.y, i.x - p.x), r = Math.min(W, H) * .36, x = W / 2 + Math.cos(a) * r, y = H / 2 + Math.sin(a) * r; ctx.save(); ctx.translate(x, y); ctx.drawImage(S.chest.c, -15, -13, 30, 25); ctx.rotate(a); ctx.fillStyle = '#ffd968'; ctx.beginPath(); ctx.moveTo(32, 0); ctx.lineTo(20, -8); ctx.lineTo(20, 8); ctx.fill(); ctx.restore(); }
  if (stick.on && G.state === 'play') { ctx.fillStyle = 'rgba(255,240,205,.12)'; ctx.strokeStyle = 'rgba(255,240,205,.45)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(stick.x, stick.y, 52, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,240,205,.6)'; ctx.beginPath(); ctx.arc(stick.x + stick.dx, stick.y + stick.dy, 22, 0, TAU); ctx.fill(); }
}

// 미니맵: 세계는 끝이 없으므로 요괴가 돌아다니는 둘레만 비춘다. 보물함과 두목은 멀어도 가장자리에 남는다
const mm = document.getElementById('map'), mg = mm.getContext('2d'); let mmT = 0;
function minimap(dt) {
  mm.hidden = !save.opt.map; if (mm.hidden || (mmT -= dt) > 0) return; mmT = 1 / 15;
  const w = mm.clientWidth, d = Math.min(2, devicePixelRatio || 1); if (!w) return; if (mm.width !== Math.round(w * d)) mm.width = mm.height = Math.round(w * d);
  const p = G.p, c = w / 2, R = Math.max(VIEW.w, VIEW.h) * .95, k = c / R, at = o => [c + (o.x - p.x) * k, c + (o.y - p.y) * k];
  const dot = (o, r, col, keep) => { let [x, y] = at(o); if (keep) { x = clamp(x, r + 1, w - r - 1); y = clamp(y, r + 1, w - r - 1); } mg.fillStyle = col; mg.beginPath(); mg.arc(x, y, r, 0, TAU); mg.fill(); };
  mm.classList.toggle('dim', stick.on && stick.x > W - w - 40 && stick.y > H - w - 60);      // 엄지로 끄는 자리와 겹치면 흐려진다
  mg.setTransform(d, 0, 0, d, 0, 0); mg.clearRect(0, 0, w, w);
  mg.strokeStyle = 'rgba(255,240,205,.1)'; mg.lineWidth = 1; mg.beginPath();             // 땅에 붙은 눈금. 걸으면 함께 흐른다
  for (let g = Math.ceil((p.x - R) / 400) * 400; g < p.x + R; g += 400) { const x = c + (g - p.x) * k; mg.moveTo(x, 0); mg.lineTo(x, w); }
  for (let g = Math.ceil((p.y - R) / 400) * 400; g < p.y + R; g += 400) { const y = c + (g - p.y) * k; mg.moveTo(0, y); mg.lineTo(w, y); } mg.stroke();
  mg.fillStyle = 'rgba(255,110,90,.7)'; for (const e of G.en) if (e.type !== 'pot' && !e.b.boss && !e.elite) { const [x, y] = at(e), r = e.par ? 2 : 1.2; if (x > -r && y > -r && x < w + r && y < w + r) { mg.beginPath(); mg.arc(x, y, r, 0, TAU); mg.fill(); } }
  for (const e of G.en) if (e.type === 'pot') dot(e, 2.2, '#d99a63');
  for (const i of G.items) if (i.k !== 'coin' && i.k !== 'chest') dot(i, 2.6, '#8fe9ff');
  mg.strokeStyle = 'rgba(255,240,205,.55)'; mg.strokeRect(c - VIEW.w / 2 * k, c - (VIEW.h / 2 + 16) * k, VIEW.w * k, VIEW.h * k);
  for (const e of G.en) if (e.type === 'bulga') dot(e, 3.2, '#ffb84a', 1); else if (e.elite) dot(e, 3, '#ff9a4c', 1); else if (e.b.boss) { dot(e, 5.5, INK, 1); dot(e, 4.5, '#ff3b30', 1); }
  for (const i of G.items) if (i.k === 'chest') { dot(i, 4.5, INK, 1); dot(i, 3.5, '#ffd968', 1); }
  if (G.altar && (G.altar.t > 12 || Math.sin(G.time * 9) > -.3)) { let [x, y] = at(G.altar); x = clamp(x, 8, w - 8); y = clamp(y, 8, w - 8); mg.beginPath(); mg.moveTo(x, y - 7); mg.lineTo(x + 6, y); mg.lineTo(x, y + 7); mg.lineTo(x - 6, y); mg.closePath(); mg.fillStyle = '#6fe39a'; mg.fill(); mg.strokeStyle = INK; mg.lineWidth = 2; mg.stroke(); }
  if (G.kid?.st === 'lost') { let [x, y] = at(G.kid); x = clamp(x, 7, w - 7); y = clamp(y, 7, w - 7); mg.beginPath(); mg.arc(x, y, 4.5, 0, TAU); mg.strokeStyle = INK; mg.lineWidth = 5; mg.stroke(); mg.strokeStyle = '#eafaff'; mg.lineWidth = 2.4; mg.stroke(); }
  dot(p, 3.6, INK); dot(p, 2.6, '#fff');
}

// 날씨: 화면 위를 덮는 안개, 눈, 불티
function weather(x0, y0) {
  const o = M(), t = G.time, wrap = (v, m) => ((v % m) + m) % m;
  if (o.fog) {
    for (let i = 0; i < 9; i++) { const r = 210 + hash(i, 4) * 170, x = wrap(hash(i, 1) * 2000 + t * (9 + i * 2) - x0 * Z * .9, W + r * 2) - r, y = wrap(hash(i, 2) * 1500 - y0 * Z * .9, H + r * 2) - r, d = Math.hypot(x - W / 2, y - H / 2) / Math.min(W, H); ctx.globalAlpha = clamp(d * .42 - .05, 0, .24); ctx.drawImage(S.glowW.c, x - r, y - r * .6, r * 2, r * 1.200); }
    ctx.globalAlpha = .85; ctx.fillStyle = '#9cc46e'; for (let i = 0; i < 14; i++) { const x = wrap(hash(i, 6) * 1500 + t * 26 + Math.sin(t + i) * 30 - x0 * Z, W + 20), y = wrap(hash(i, 7) * 1200 + t * 38 - y0 * Z, H + 20); ctx.beginPath(); ctx.ellipse(x, y, 7, 2.300, Math.sin(t * 2 + i) * 1.300, 0, TAU); ctx.fill(); }
  } else if (o.slip) {
    const w = G.wind > 0 ? Math.min(1, G.wind, 7 - G.wind) : 0, wx = Math.cos(G.windA) * w; snowX += (18 + wx * 620) / 60; ctx.fillStyle = ctx.strokeStyle = '#fff'; ctx.lineCap = 'round';
    for (let i = 0; i < 90 + w * 90; i++) { const s = 1 + hash(i, 3) * 2.400, x = wrap(hash(i, 1) * 2400 + snowX * (.5 + s * .3) - x0 * Z, W + 20) - 10, y = wrap(hash(i, 2) * 1700 + t * (30 + s * 26) - y0 * Z, H + 20) - 10; ctx.globalAlpha = .35 + s * .2; if (w > .1) { ctx.lineWidth = s; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - wx * 26, y - 4); ctx.stroke(); } else { ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.fill(); } }
    if (w) { ctx.globalAlpha = w * .16; ctx.fillRect(0, 0, W, H); }
  } else if (o.flow) {                       // 물방울과 빛줄기. 물살이 일면 그 방향으로 흐른다
    const w = G.wind > 0 ? Math.min(1, G.wind, 7 - G.wind) : 0, wx = Math.cos(G.windA) * w, wy = Math.sin(G.windA) * w; snowX += wx * 9; seaY += wy * 9; ctx.strokeStyle = ctx.fillStyle = '#c9f4ff'; ctx.lineCap = 'round'; const crowd = G.en.length > 140;      // 요괴가 몰리면 빛줄기를 빼고 물방울을 줄인다
    if (!crowd) for (let i = 0; i < 5; i++) { const x = wrap(hash(i, 11) * 1400 + Math.sin(t * .2 + i) * 60 - x0 * Z * .3, W + 300) - 150, q = 46 + hash(i, 12) * 60; ctx.globalAlpha = .05 + Math.sin(t * .7 + i * 2) * .02; ctx.beginPath(); ctx.moveTo(x, -10); ctx.lineTo(x + q, -10); ctx.lineTo(x + q * 2.2 - 160, H + 10); ctx.lineTo(x - 220, H + 10); ctx.fill(); }
    for (let i = 0; i < (crowd ? 12 + w * 16 : 34 + w * 60); i++) { const s = 1.6 + hash(i, 3) * 3.4, x = wrap(hash(i, 1) * 2000 + Math.sin(t * 1.6 + i) * 14 + snowX * (.6 + s * .12) - x0 * Z, W + 20) - 10, y = wrap(hash(i, 2) * 1500 - t * (22 + s * 9) + seaY * (.6 + s * .12) - y0 * Z, H + 20) - 10; ctx.globalAlpha = .3 + s * .07; if (w > .15 && i % 3) { ctx.lineWidth = s * .7; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - wx * 34, y - wy * 34); ctx.stroke(); } else { ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.stroke(); } }
  } else if (o.snuff) { ctx.fillStyle = '#ffd98a'; for (let i = 0; i < 18; i++) { const x = wrap(hash(i, 1) * 1600 + Math.sin(t * .9 + i * 2) * 40 - x0 * Z, W + 20) - 10, y = wrap(hash(i, 2) * 1300 + Math.cos(t * .7 + i) * 34 - y0 * Z, H + 20) - 10; ctx.globalAlpha = Math.max(0, Math.sin(t * 1.8 + i * 1.7)) * .7; ctx.beginPath(); ctx.arc(x, y, 1.9, 0, TAU); ctx.fill(); }      // 반딧불
  } else if (o.erupt) { for (let i = 0; i < 46; i++) { const s = 1 + hash(i, 3) * 2.200, x = wrap(hash(i, 1) * 2000 + Math.sin(t * 1.500 + i) * 26 - x0 * Z, W + 20) - 10, y = wrap(hash(i, 2) * 1500 - t * (26 + s * 22) - y0 * Z, H + 20) - 10; ctx.globalAlpha = .4 + Math.sin(t * 5 + i) * .3; ctx.fillStyle = i % 3 ? '#ff8a4c' : '#ffd968'; ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.fill(); } }
  ctx.globalAlpha = 1;
}
let snowX = 0, seaY = 0;
// 맵 고르기 화면의 작은 그림
function mapThumb(c, id) {
  const g = c.getContext('2d'), m = MAPS[id], w = c.width, h = c.height, put = (s, x, y, k, f = 1) => { g.save(); g.translate(x, y); g.scale(f * k, k); g.drawImage(s.c, -s.w / 2, -s.h, s.w, s.h); g.restore(); };
  g.fillStyle = g.createPattern(groundTile(m.ground).c, 'repeat'); g.fillRect(0, 0, w, h); const A = { field: ['pine', 'lamp', 'egg', 'maiden'], bamboo: ['bamboo', 'bamboo', 'spider', 'fox'], snow: ['snowpine', 'snowman', 'snowy', 'reaper'], hell: ['deadtree', 'brazier', 'yaksha', 'yama'], sea: ['coral', 'weed', 'turtle', 'yongwang'], palace: ['column', 'cheong', 'mask', 'imgeum'] }[id];
  const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, `rgba(${m.night[1]},.72)`); q.addColorStop(1, `rgba(${m.night[0]},.12)`); g.fillStyle = q; g.fillRect(0, 0, w, h);
  put(S[A[0]], w * .13, h * .98, h / 190); put(S[A[1]], w * .9, h * .94, h / 170, -1); put(S[A[2]], w * .37, h * .92, h / 165); put(S[A[3]], w * .64, h * .95, h * .82 / S[A[3]].h, -1);
}

// ---------- 첫 화면 그림 ----------
// 초가집. 바닥 가운데가 원점, 폭 200, 높이 150 안팎
function choga(g) {
  form(g, 'M-84 0 L-82 -12 L82 -12 L84 0Z', '#8b8394', '#5d566e', 4); line(g, 'M-50 -11 L-52 -1 M-14 -11 L-12 -1 M26 -11 L24 -1 M58 -11 L60 -1', '#4a4460', 2);
  form(g, 'M-74 -12 L-74 -74 L74 -74 L74 -12Z', '#c58d5e', '#8a5548', 10);
  for (const x of [-72, -24, 26, 72]) form(g, `M${x - 4} -12 L${x - 4} -76 L${x + 4} -76 L${x + 4} -12Z`, '#6d4236', '#472a33', 2, 2);
  const door = (x, w, y, h) => { g.save(); g.shadowColor = '#ffc861'; g.shadowBlur = 26; g.fillStyle = '#ffd98a'; g.fillRect(x, y, w, h); g.restore(); let d = ''; for (let i = 1; i < 4; i++) d += `M${x + w * i / 4} ${y} V${y + h} `; for (let i = 1; i < 5; i++) d += `M${x} ${y + h * i / 5} H${x + w} `; line(g, d, '#8a5038', 1.500); line(g, `M${x} ${y} H${x + w} V${y + h} H${x}Z`, '#472a33', 3.500); };
  door(-17, 36, -66, 52); door(-60, 26, -60, 26); door(36, 26, -60, 26);
  form(g, 'M-108 -62 Q-104 -84 -80 -104 Q-52 -136 0 -138 Q52 -136 80 -104 Q104 -84 108 -62 Q96 -54 84 -60 Q70 -52 56 -59 Q40 -51 26 -59 Q12 -51 -2 -59 Q-18 -51 -32 -59 Q-46 -51 -60 -59 Q-74 -52 -86 -60 Q-98 -54 -108 -62Z', '#d9a75c', '#9a6547', 9, 2.600);
  line(g, 'M-88 -72 Q-70 -98 -44 -118 M-58 -70 Q-46 -98 -26 -122 M-26 -70 Q-20 -98 -8 -124 M8 -70 Q8 -98 6 -124 M40 -70 Q32 -98 20 -122 M70 -70 Q58 -98 38 -118 M92 -72 Q78 -92 62 -106', '#a8733f', 2);
  line(g, 'M-94 -80 Q0 -98 94 -80 M-72 -106 Q0 -118 72 -106', '#7d5038', 2);
  form(g, 'M-50 -126 Q0 -146 50 -126 Q54 -134 46 -138 Q0 -154 -46 -138 Q-54 -134 -50 -126Z', '#e6bd74', '#a8733f', 3, 2.400); line(g, 'M-34 -141 L-28 -132 M-16 -145 L-10 -135 M2 -146 L8 -136 M20 -145 L26 -134 M36 -141 L40 -131', '#8a5a3c', 2);
  form(g, ell(52, -98, 11, 10), '#f4ecc4', '#b9bd86', 3, 2); form(g, ell(70, -84, 8, 7.500), '#f4ecc4', '#b9bd86', 2, 2); line(g, 'M52 -108 Q58 -116 66 -112 M70 -92 Q76 -98 82 -92', '#4f7a52', 2.500);
}
const jar = (g, x, y, k) => { g.save(); g.translate(x, y); g.scale(k, k); form(g, 'M-10 0 Q-20 -14 -11 -27 L11 -27 Q20 -14 10 0Z', '#8a4a3a', '#54293a', 4); form(g, ell(0, -28, 13, 4.500), '#a55d45', '#6d3a3c', 2, 2); line(g, 'M-14 -15 Q0 -11 14 -15', '#5e2f38', 1.600); g.restore(); };
// 첫 화면에서 보여 주는 기술. q: 0~1 진행, (x, y): 주인공 발밑, (fx, fy): 요괴 무리의 발밑, u: 크기 단위
function titleSkill(ch, q, x, y, fx, fy, u) {
  const c = ctx, fade = Math.min(1, q * 6, (1 - q) * 4), h = clamp((q - .25) / .75, 0, 1); c.save(); c.lineCap = 'round';
  const ring = (cx, cy, r, w, col, a) => { if (r <= 0 || a <= 0) return; c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(cx, cy, r, r * .36, 0, 0, TAU); c.stroke(); };
  if (ch === 'mudang') {
    for (let i = 0; i < 3; i++) { const p = q * 1.500 - i * .2; if (p > 0 && p < 1) ring(x, y - 4, p * 190 * u, 5 * u, '#ffd968', 1 - p); }
    for (let i = 0; i < 7; i++) { const p = 1 - (1 - Math.min(1, q * 2.200)) ** 3, tx = fx + (i % 4 - 1.500) * 30 * u, ty = fy - (28 + (i * 37 % 90)) * u; spr(S.talis, x + (tx - x) * p, y - 50 * u + (ty - y + 50 * u) * p, 1.050 * u, { mid: 1, rot: (1 - p) * 9 + (i - 3) * .12, a: fade }); }
  } else if (ch === 'seonbi') {
    for (let i = 0; i < 3; i++) { const p = q * 1.300 - i * .12; if (p <= 0 || p >= 1) continue; const R = 40 + p * 190; c.globalAlpha = (1 - p) * .9; c.strokeStyle = i === 1 ? '#6c5aa8' : '#1c1230'; c.lineWidth = (26 - i * 7) * u * (1 - p * .5); c.beginPath(); for (let j = -10; j <= 10; j++) { const a = j * .075, w = R + Math.sin(j * 1.300 + i) * 5; c.lineTo(x + Math.cos(a) * w * u, y - 46 * u + Math.sin(a) * w * u); } c.stroke(); }
  } else if (ch === 'geomgaek') {
    for (let i = 0; i < 5; i++) { const v = (q * 2.600 - i * .3) * FXN, w = 150 * u; if (v < 0 || v >= FXN) continue; c.save(); c.translate(fx + (i % 3 - 1) * 26 * u, fy - (54 + (i % 2) * 24) * u); c.rotate(i % 2 ? .9 : -.7); c.drawImage(fxArt('slash', '150,215,255', Math.floor(v)), -w / 2, -w / 2, w, w); c.restore(); }
  } else if (ch === 'hunter') {
    for (let i = 0; i < 13; i++) { const p = q * 2.400 - i * .085, X = fx + (hash(i, 21) - .5) * 125 * u, Y = fy + (hash(i, 22) - .5) * 18 * u, d = clamp(1 - p / .35, 0, 1); if (p > 0) spr(S.arrow, X - d * 60 * u, Y - 14 * u - d * 260 * u, 1.150 * u, { mid: 1, rot: 1.340, a: d ? 1 : fade }); }
  } else if (ch === 'herb') {
    for (let i = 0; i < 11; i++) { const p = clamp(q * 1.500 - hash(i, 31) * .4, 0, .99), X = x + (fx - x) * (.25 + i / 11), Y = fy - p * (30 + hash(i, 32) * 70) * u, w = (46 + p * 50) * u; c.globalAlpha = Math.sin(p * Math.PI) * .85; c.drawImage(fxArt('poof', '160,212,124', Math.floor(p * 3)), X - w / 2, Y - w / 2, w, w); }
  } else if (ch === 'duri') {
    for (let i = 0; i < 3; i++) { const p = q * 1.500 - i * .14; if (p > 0 && p < 1) ring(x + 26 * u, y - 2, p * 210 * u, (12 - i * 3) * u * (1 - p), i ? '#ffd968' : '#fff2d2', 1 - p); }
    for (let i = 0; i < 8; i++) { const p = clamp(q * 1.250 - .15, 0, 1); if (p > 0 && p < 1) spr(S.coin, x + (26 + (i - 2) * 26 * p) * u, y - Math.sin(p * Math.PI) * (60 + hash(i, 41) * 70) * u, 1.100 * u, { mid: 1, a: fade }); }
  } else if (ch === 'gwangdae') {
    c.globalAlpha = fade * .7; c.drawImage(S.glow.c, fx - 100 * u, fy - 200 * u, 200 * u, 200 * u); c.globalAlpha = 1; spr(S.tal, fx - 14 * u, fy - (118 + Math.sin(q * 16) * 8) * u, 1.700 * u, { mid: 1, rot: Math.sin(q * 20) * .22, a: fade });
    c.font = `700 ${22 * u}px sans-serif`; c.textAlign = 'center'; for (let i = 0; i < 6; i++) { const p = (q * 1.600 + i / 6) % 1; c.globalAlpha = fade * (1 - p); c.fillStyle = i % 2 ? '#ff9ec0' : '#ffe28a'; c.fillText(i % 2 ? '♥' : '♪', fx + (i - 2.500) * 32 * u + Math.sin(p * 6 + i) * 8, fy - (50 + p * 90) * u); }
  } else if (ch === 'dosa') {
    for (const s of [-1, 1]) { const X = x + s * 46 * u * Math.min(1, q * 6), v = q * 5 * FXN; drawHero(X, y - 2, 'dosa', { k: 1.05 * u, cast: q < .8 ? 1 : 0, a: fade * .72 }); if (v < FXN) c.drawImage(fxArt('poof', '214,240,252', Math.floor(v)), X - 44 * u, y - 80 * u, 88 * u, 88 * u); for (let i = 0; i < 4; i++) { const p = q * 3 - .5 - i * .5 - (s > 0 ? .22 : 0); if (p > 0 && p < 1) { const w = 40 * u, X2 = X + (fx + (i - 1.5) * 22 * u - X) * p, Y2 = y - 34 * u + (fy - (30 + i * 16) * u - y + 34 * u) * p; c.drawImage(fxArt('zap', '150,232,255', 1), X2 - w / 2, Y2 - w / 2, w, w); } } }
  } else if (ch === 'chasa') {
    const p = Math.min(1, q * 3.500); c.globalAlpha = fade; for (const [w, col] of [[7, '#1a1030'], [3, '#d5deec']]) { c.strokeStyle = col; c.lineWidth = w * u; c.beginPath(); for (let i = 0; i < 3; i++) { const tx = fx + (i - 1) * 34 * u, ty = fy - (26 + i * 26) * u, L = Math.hypot(tx - x, ty - y + 34 * u) * p, n = Math.floor(L / (10 * u)); for (let j = 2; j <= n; j++) { const t = j / n * p, r = (j % 2 ? 2.500 : 4.600) * u, X = x + (tx - x) * t, Y = y - 34 * u + (ty - y + 34 * u) * t + Math.sin(j * .8 + q * 20) * 4 * u * (1 - q); c.moveTo(X + r, Y); c.arc(X, Y, r, 0, TAU); } } c.stroke(); } ring(fx, fy, 74 * u, 5 * u, '#b98cff', fade);
  } else if (ch === 'sansin') {
    const p = clamp((q - .06) / .8, 0, 1), X = x + (fx - x) * p * 1.35, Y = fy + 4 * u - Math.abs(Math.sin(p * 9)) * 20 * u; for (let i = 0; i < 4; i++) { const v = clamp(p * 4 - i, 0, .99), w = 60 * u; if (v > 0 && v < .99) { c.globalAlpha = .8; c.drawImage(fxArt('poof', '224,240,255', Math.floor(v * FXN)), x + (fx - x) * i / 3.2 - w / 2, fy - 24 * u - w / 2, w, w); } } c.globalAlpha = 1; spr(S.baekho, X, Y, 1.35 * u, { rot: Math.sin(p * 18) * .1, a: fade });
  } else if (ch === 'eobu') {
    const p = Math.min(1, q * 3), R = (92 - 16 * h) * u, cx = x + (fx - x) * p, cy = fy - 46 * u - Math.sin(p * Math.PI) * 70 * u, r = R * (.3 + .7 * p); c.globalAlpha = fade; c.beginPath(); c.ellipse(cx, cy, r, r * .72, 0, 0, TAU); c.fillStyle = 'rgba(20,14,34,.18)'; c.fill(); c.strokeStyle = '#ffe0a0'; c.lineWidth = 4 * u; c.stroke(); c.clip(); c.lineWidth = 1.800 * u; c.beginPath(); for (let i = -9; i <= 9; i++) { const o = i * r * .24; c.moveTo(cx + o - r, cy - r); c.lineTo(cx + o + r, cy + r); c.moveTo(cx + o + r, cy - r); c.lineTo(cx + o - r, cy + r); } c.stroke();
  }
  if (q > .2 && !['herb', 'gwangdae', 'geomgaek', 'eobu'].includes(ch)) for (let i = 0; i < 3; i++) { const v = ((q - .2) * 3.200 - i * .22) * FXN, w = (74 + i * 14) * u; c.globalAlpha = 1; if (v >= 0 && v < FXN) c.drawImage(fxArt('burst', HITCOL[ch], Math.floor(v)), fx + (i - .3) * 30 * u - w / 2, fy - (44 + i % 2 * 46) * u - w / 2, w, w); }
  c.restore();
}
function drawTitle() {
  const t = G.time, hz = titleHz || clamp(H - 400, H * .34, H * .62), k = clamp(H / 760, .7, 1.300), sp = Math.min(W * .4, 420);
  const top = titleTop || H * .2, hk = clamp((hz + 22 - top - 8) / 208, .42, Math.min(1.500, W / 410)), hx = W / 2 - Math.min(W * .29, 330), hy = hz + 22;      // 집과 수탉이 제목과 땅 사이에 꼭 들어가는 크기
  if (!scene) {
    scene = document.createElement('canvas'); scene.width = W * DPR; scene.height = H * DPR; const g = scene.getContext('2d'); g.scale(DPR, DPR);
    let q = g.createLinearGradient(0, 0, 0, hz); q.addColorStop(0, '#171a45'); q.addColorStop(.3, '#3a2f6b'); q.addColorStop(.56, '#95486f'); q.addColorStop(.78, '#ee8155'); q.addColorStop(1, '#ffd27a'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) { const y = hash(i, 2) * hz * .5; g.globalAlpha = (.2 + hash(i, 3) * .7) * (1 - y / (hz * .55)); g.fillStyle = '#fff1d8'; g.fill(ell(hash(i, 1) * W, y, .6 + hash(i, 5) * 1.200)); } g.globalAlpha = 1;
    const sx = W / 2 + sp * .3, sy = hz - H * .06, R = Math.max(hz * .8, 220); q = g.createRadialGradient(sx, sy, 0, sx, sy, R); q.addColorStop(0, 'rgba(255,240,190,.95)'); q.addColorStop(.25, 'rgba(255,208,120,.55)'); q.addColorStop(1, 'rgba(255,170,100,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    g.save(); g.translate(sx, sy); q = g.createRadialGradient(0, 0, 0, 0, 0, R * 1.150); q.addColorStop(0, 'rgba(255,233,176,.2)'); q.addColorStop(.5, 'rgba(255,233,176,.12)'); q.addColorStop(1, 'rgba(255,233,176,0)'); g.fillStyle = q; for (let i = 0; i < 9; i++) { const a = Math.PI + (i + .5) * Math.PI / 9; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - .07) * R * 1.200, Math.sin(a - .07) * R * 1.200); g.lineTo(Math.cos(a + .07) * R * 1.200, Math.sin(a + .07) * R * 1.200); g.fill(); } g.restore();
    for (const [x, y, w] of [[.1, .5, 90], [.86, .44, 110], [.62, .6, 70], [.3, .66, 80]]) { g.globalAlpha = .55; g.fillStyle = '#ffb98a'; g.fill(ell(W * x, hz * y, w, 5)); g.fill(ell(W * x + 26, hz * y + 8, w * .6, 4)); } g.globalAlpha = 1;
    [['#b55a68', .1, 0, 74], ['#7a3f68', .055, 5, 58], ['#472c58', .012, 9, 40]].forEach(([c, up, sd, amp]) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 20; x += 10) g.lineTo(x, hz - H * up - (Math.sin(x * .006 + sd) + Math.sin(x * .013 + sd * 2) * .5 + Math.sin(x * .031 + sd) * .16) * amp * Math.min(1, W / 700)); g.lineTo(W, H); g.fill(); });
    const at = (x, y, s, fn, a) => { g.save(); g.translate(x, y); g.scale(s, s); fn(g); g.restore(); };
    at(W / 2 + sp * .62, hz + 2, hk * .42, choga); at(W / 2 + sp * 1.080, hz + 6, hk * .5, choga);      // 멀리 있는 이웃집
    q = g.createLinearGradient(0, hz, 0, H); q.addColorStop(0, '#5b4358'); q.addColorStop(.25, '#33294a'); q.addColorStop(1, '#17111f'); g.fillStyle = q; g.beginPath(); g.moveTo(0, H); g.lineTo(0, hz + 10); g.quadraticCurveTo(W / 2, hz - 10, W, hz + 10); g.lineTo(W, H); g.fill();
    for (let x = W / 2 + sp * .3, i = 0; x < W + 20; x += 11, i++) { const h = 26 + hash(i, 4) * 9; form(g, `M${x - 3} ${hz + 20} L${x - 2} ${hz + 20 - h} L${x + 3} ${hz + 18 - h} L${x + 3} ${hz + 20}Z`, '#8a5a48', '#54324a', 2, 1.600); } line(g, `M${W / 2 + sp * .3} ${hz + 4} H${W}`, INK, 6); line(g, `M${W / 2 + sp * .3} ${hz + 4} H${W}`, '#a8704c', 3);
    at(hx, hy, hk, choga); jar(g, hx + 104 * hk, hy + 8, hk * 1.050); jar(g, hx + 128 * hk, hy + 14, hk * .8); jar(g, hx - 100 * hk, hy + 10, hk);
    const put = (n, x, y, k, f = 1) => { const s = S[n]; g.save(); g.translate(x, y); g.scale(f * k, k); g.drawImage(s.c, -s.w / 2, -s.h, s.w, s.h); g.restore(); };
    for (let i = 0; i < 9; i++) put('reed', (i % 2 ? 1 - hash(i, 8) * .22 : hash(i, 8) * .22) * W, hz + 46 + hash(i, 9) * 20, k);
  }
  ctx.drawImage(scene, 0, 0, W, H);
  const g = (n, x, y, s, o) => spr(S[n], x, y, s * k, o);
  const c = t % 9, flap = c > 6 && c < 6.900 && Math.sin(c * 30) > 0, hop = c > 6 && c < 6.900 ? Math.abs(Math.sin((c - 6) * 7)) * 5 : 0;      // 9초마다 날개를 치고, 가끔 뒤를 돌아본다
  spr(S[flap ? 'cock2' : 'cock'], hx, hy - (143 + hop) * hk, .84 * hk, { flip: c > 2.500 && c < 4 ? -1 : 1, sy: 1 + Math.sin(t * 2.600) * .02 });
  // 주인공이 마당을 오간다. 집 쪽에서는 잠깐 쉬고, 요괴 쪽에서는 기술을 쓴다. 맞은 요괴는 기술에 따라 굳거나 밀리거나 춤춘다
  const z = (titleTop ? clamp((hz + 36 - titleTop) / 86, 1, 1.900 * k) : 1.900 * k) * .74, amp = sp * .5, go = amp * 2 / (78 * k), restR = 2.300, restL = .9, u = (t + go / 2) % (go * 2 + restR + restL), back = u > go + restR, v = back ? u - go - restR : u, mv = v < go;
  const px = W / 2 - sp * .12 + (Math.min(1, v / go) * 2 - 1) * amp * (back ? -1 : 1), py = hz + 38, q = back ? 0 : clamp((v - go - .3) / 1.700, 0, 1), on = q > 0 && q < 1, me = save.sel;
  const h = on && q > .22 ? Math.sin((q - .22) / .78 * Math.PI) : 0, stun = h && (me === 'mudang' || me === 'eobu' || me === 'chasa'), dx = h * (me === 'seonbi' ? 34 : me === 'geomgaek' ? 16 : me === 'mudang' || me === 'gwangdae' ? 0 : 6) * k + (h && me !== 'gwangdae' && !stun ? Math.sin(t * 46) * 2.500 : 0), up = h * (me === 'duri' ? 44 : 0) * k, sway = h * (me === 'gwangdae' ? Math.sin(t * 11) * .22 : me === 'duri' ? .25 : me === 'seonbi' ? .16 : 0), fl = on && q > .22 && q < .34 ? 3 : 0, pull = h && (me === 'eobu' || me === 'chasa') ? h * 20 * k : 0;
  g('maiden', W / 2 + sp * .5 + dx + pull, hz - up - 62 * k + Math.sin(t * 1.300) * 9, .85, { a: .9, flip: -1, rot: sway, flash: fl }); g('wisp', W / 2 - sp * .5, hz + 10 + Math.sin(t * 2) * 8, .7); g('wisp', W / 2 + sp * .82, hz - 104 * k + Math.sin(t * 1.700 + 2) * 10, .7, { flip: -1 });
  g('dokkaebi', W / 2 + sp * .98 + dx - pull, hz + 34 - up, 1.050, { flip: -1, rot: (stun ? 0 : Math.sin(t * 1.500) * .03) + sway, flash: fl }); g('egg', W / 2 - sp * .92, hz + 40, .85, { rot: Math.sin(t * 3) * .1 }); g('gangsi', W / 2 + sp * .54 + dx + pull, hz + 32 - up - (stun ? 0 : Math.max(0, Math.sin(t * 5)) * 10), .9, { flip: -1, rot: -sway, flash: fl });
  ctx.globalCompositeOperation = 'lighter'; glow('glow', hx, hy - 40 * hk, 90 * hk, .3 + Math.sin(t * 3) * .05); glow('glowB', W / 2 - sp * .5, hz - 8, 50 * k, .5); glow('glowB', W / 2 + sp * .82, hz - 122 * k, 50 * k, .5); ctx.globalCompositeOperation = 'source-over';
  drawHero(px, py, save.sel, { k: z, mv, walk: t * 11, face: back ? -1 : 1, cast: on && q < .62 ? 1 : 0 });
  if (me === 'mudang') for (let i = 0; i < 3; i++) { const a = t * 1.400 + i * TAU / 3; spr(S.talis, px + Math.cos(a) * 46 * z, py - 40 * z + Math.sin(a) * 14 * z, .72 * z, { mid: 1, rot: Math.cos(a) * .4 }); }
  if (on) titleSkill(me, q, px, py, W / 2 + sp * .8, hz + 34, Math.min(k, sp / 165));
}
