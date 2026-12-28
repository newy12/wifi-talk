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
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(flip * sx, sy); if (a < 1) ctx.globalAlpha *= a;
  ctx.drawImage(flash === true ? s.f : s.c, -w / 2, mid ? -h / 2 : -h, w, h);
  if (flash === 2 || flash === 3) { ctx.globalAlpha *= flash === 2 ? .3 : .5; ctx.drawImage(s.f, -w / 2, mid ? -h / 2 : -h, w, h); }   // 2: 두목, 3: 요괴. 새하얗게 칠하면 후반에 화면이 하얘진다
  ctx.restore();
}
const glow = (s, x, y, r, a = 1) => { ctx.globalAlpha = a; ctx.drawImage(S[s].c, x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1; };
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const LIT = { lamp: ['glow', 54, 200], brazier: ['glowR', 62, 190], lava: ['glowR', 24, 130] };   // 빛나는 풍경: 색, 높이, 밝히는 거리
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
  const s = S[e.type === 'crow' ? (Math.sin(e.ph * 16) > 0 ? 'crow' : 'crow2') : e.type]; let y = e.y, sx = 1, sy = 1, rot = 0, a = 1;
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
    case 'water': sx = 1 + Math.sin(e.ph * 4) * .06; sy = 1 - Math.sin(e.ph * 4) * .06; break;
    case 'shade': sx = 1 + Math.sin(e.ph * 2.500) * .05; sy = 1 + Math.cos(e.ph * 2.500) * .04; break;
    case 'dokkaebi': y -= (e.z || 0) + Math.abs(Math.sin(e.ph * 5)) * 5; rot = Math.sin(e.ph * 5) * .05; break;
    case 'fox': y -= Math.abs(Math.sin(e.ph * 6)) * 7; break;
    case 'reaper': y -= 14 + Math.sin(e.ph * 2.500) * 6; break;
  }
  if (e.born > 0) { const k = 1 - e.born / .35; a *= clamp(k, .15, 1); }
  if (!e.b.boss && !e.par && !(e.veil > .5)) ctx.drawImage(S.shadow.c, e.x - e.r * 1.300, e.y - e.r * .42, e.r * 2.600, e.r); else if (e.type !== 'imugi') { const r = e.r * 1.500; ctx.drawImage(S.shadow.c, e.x - r, e.y - r * .4, r * 2, r * .8); }
  if (e.type === 'imugi') spr(s, e.x, e.y, e.k, { mid: 1, rot: Math.abs(e.h || 0) > Math.PI / 2 && Math.cos(e.h) < 0 ? (e.h || 0) - Math.PI : e.h || 0, flip: Math.cos(e.h || 0) < 0 ? -1 : 1, flash: e.hit > 0 && 2 });
  else if (e.par) spr(s, e.x, e.y, e.k, { mid: 1, flash: e.hit > 0 && 2 });
  else { if (e.elite) { ctx.globalCompositeOperation = 'lighter'; glow('glowR', e.x, e.y - e.r, e.r * 2.700, .55 + Math.sin(G.time * 5) * .12); ctx.globalCompositeOperation = 'source-over'; } spr(s, e.x, y + 3, e.k, { flip: e.face, rot, sx, sy, a, flash: e.hit > 0 && (e.b.boss ? 2 : 3) }); }
  if (ice) { ctx.globalAlpha = .55; ctx.fillStyle = '#bdefff'; ctx.beginPath(); ctx.ellipse(e.x, e.y - e.r, e.r * 1.150, e.r * 1.400, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
  if (e.slow > 0 && !ice && e.type !== 'pot') { ctx.globalAlpha = .75; ctx.fillStyle = '#eaf4ff'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(e.x + Math.cos(G.time * 3 + i * 2.100) * e.r, e.y - 4 + Math.sin(G.time * 3 + i * 2.100) * e.r * .35, 2.600, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
  if (e.charm > 0) spr(S.tal, e.x, e.y - e.r * 2.3 - 12 + Math.sin(G.time * 9 + e.ph) * 4, .72, { rot: Math.sin(G.time * 7 + e.ph) * .25 });
  if (e.elite) { const w = 54; ctx.fillStyle = INK; ctx.fillRect(e.x - w / 2 - 1, e.y + 9, w + 2, 6); ctx.fillStyle = '#e0503a'; ctx.fillRect(e.x - w / 2, e.y + 10, w * Math.max(0, e.hp / e.max), 4); }
}
function drawHero(x, y, ch, o = {}) {
  const k = (o.k || 1) * .7;
  ctx.drawImage(S.shadow.c, x - 27 * k, y - 10 * k, 54 * k, 20 * k);
  spr(heroSprite(ch, o), x, y + 4 * k, k, { flip: o.face || 1, rot: o.rot || 0, flash: o.flash, a: o.a ?? 1 });
}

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
  for (const f of G.fx) if (f.k === 'inkwave') { const q = f.t / f.T, r = f.r * (1 - q * q); ctx.strokeStyle = `rgba(28,18,48,${Math.min(1, q * 1.600)})`; ctx.lineWidth = 64 * q + 10; ctx.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, R = r + Math.sin(a * 9 + r * .03) * 13; ctx.lineTo(f.x + Math.cos(a) * R, f.y + Math.sin(a) * R); } ctx.stroke(); ctx.strokeStyle = `rgba(140,120,190,${q})`; ctx.lineWidth = 5; ctx.stroke(); }
    else if (f.k === 'salt') { const q = f.t / f.T; ctx.fillStyle = `rgba(245,250,255,${q * .5})`; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1.050 - q * .35), 0, TAU); ctx.fill(); ctx.strokeStyle = `rgba(255,255,255,${q})`; ctx.lineWidth = 4; ctx.stroke(); }
  for (const g of G.gems) if (inV(g, 10)) { const s = S[g.v >= 25 ? 'gem3' : g.v >= 3 ? 'gem2' : 'gem1']; spr(s, g.x, g.y + Math.sin(G.time * 4 + g.x) * 2, g.v >= 25 ? 1.150 : .85, { mid: 1 }); }
  for (const q of G.nets) {                // 그물: 조여들며 오므라든다
    const r = q.r * (.62 + .38 * q.t / q.T), a = Math.min(1, q.t * 5); ctx.save(); ctx.beginPath(); ctx.ellipse(q.x, q.y, r, r * .8, 0, 0, TAU); ctx.fillStyle = `rgba(20,14,34,${a * .22})`; ctx.fill(); ctx.strokeStyle = `rgba(${q.evo ? '255,214,130' : '226,205,165'},${a})`; ctx.lineWidth = 4; ctx.stroke(); ctx.clip(); ctx.globalAlpha = a * .7; ctx.lineWidth = 1.6; ctx.beginPath(); const g = r / 4; for (let i = -8; i <= 8; i++) { ctx.moveTo(q.x + i * g - r, q.y - r); ctx.lineTo(q.x + i * g + r, q.y + r); ctx.moveTo(q.x + i * g + r, q.y - r); ctx.lineTo(q.x + i * g - r, q.y + r); } ctx.stroke(); ctx.restore();
  }
  const hero = () => drawHero(p.x, p.y, G.ch, { walk: p.walk, mv: p.moving, cast: p.cast, face: p.face, flash: p.hurt > .15, a: p.inv > 0 && Math.sin(G.time * 40) > 0 ? .55 : 1, rot: G.state === 'dying' ? (1.500 - G.dieT) * 1.050 : 0 });
  // 앞뒤 순서대로
  const dec = decor(x0, y0, x1, y1), list = [...dec]; for (const e of G.en) if (inV(e)) list.push(e); for (const i of G.items) if (inV(i)) { i.item = 1; list.push(i); } list.push({ hero: 1, x: p.x, y: p.y }); if (G.doll) list.push({ doll: 1, x: G.doll.x, y: G.doll.y }); if (G.kid && inV(G.kid, 60)) list.push({ kid: G.kid, x: G.kid.x, y: G.kid.y }); if (G.altar && inV(G.altar, 160)) list.push({ altar: 1, x: G.altar.x, y: G.altar.y }); if (G.gale) list.push({ gale: 1, x: G.gale.x, y: G.gale.y }); const hw = G.wep.find(w => w.pets); if (hw) for (const c of hw.pets) list.push({ pet: c, evo: hw.evo, x: c.x, y: c.y }); list.sort((a, b) => a.y - b.y);
  for (const o of list) {
    if (o.dec === 'lava') spr(S.lava, o.x, o.y, 1);
    else if (o.dec) { const near = (S[o.dec].h > 140) && Math.abs(p.x - o.x) < 60 && p.y < o.y && p.y > o.y - 170; ctx.drawImage(S.shadow.c, o.x - S[o.dec].w * .45, o.y - 12, S[o.dec].w * .9, 22); spr(S[o.dec], o.x, o.y, 1, { a: near ? .5 : 1 }); }
    else if (o.hero) hero();
    else if (o.kid) {
      const k = o.kid, y = o.y - 5 - Math.sin(G.time * 3) * 4, cry = k.st === 'lost'; ctx.drawImage(S.shadow.c, o.x - 15, o.y - 5, 30, 10); glow('glowB', o.x, y - 24, 46, .5); spr(S.kid, o.x + (cry ? Math.sin(G.time * 22) * .8 : 0), y, 1, { flip: k.face, a: k.inv > 0 && k.st === 'follow' && Math.sin(G.time * 30) > 0 ? .45 : .92 });
      if (cry) { ctx.fillStyle = '#8fd8ff'; for (const s of [-1, 1]) { const u = (G.time * 1.4 + (s > 0 ? .5 : 0)) % 1; ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.arc(o.x + s * (5 + u * 5), y - 34 + u * 20, 2.4, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
      if (k.st === 'follow') for (let i = 0; i < KID.life; i++) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(o.x + (i - 1) * 11, y - 64, 4.6, 0, TAU); ctx.fill(); ctx.fillStyle = i < k.life ? '#8fd8ff' : '#4a4360'; ctx.beginPath(); ctx.arc(o.x + (i - 1) * 11, y - 64, 3.2, 0, TAU); ctx.fill(); }
    }
    else if (o.altar) { ctx.drawImage(S.shadow.c, o.x - 62, o.y - 16, 124, 32); glow('glow', o.x, o.y - 60, 130 + Math.sin(G.time * 3) * 10, .55); spr(S.altar, o.x, o.y + 6, 1.1); }
    else if (o.gale) { const a = Math.min(1, G.gale.t * 2); ctx.lineCap = 'round'; for (let i = 0; i < 11; i++) { const u = i / 10, s = G.time * 11 + i * .9, r = 14 + u * 62; ctx.strokeStyle = `rgba(${i % 2 ? '215,235,250' : '140,175,215'},${a * (.9 - u * .35)})`; ctx.lineWidth = 8 - u * 2; ctx.beginPath(); ctx.ellipse(o.x + Math.sin(G.time * 5 + u * 4) * 10 * u, o.y - u * 150, r, r * .3, 0, s, s + 4.4); ctx.stroke(); } }
    else if (o.doll) { const t = G.doll.t; ctx.drawImage(S.shadow.c, o.x - 24, o.y - 8, 48, 16); spr(S.i_doll, o.x, o.y, 2, { rot: Math.sin(G.time * (t < 1.5 ? 40 : 7)) * .09 }); }
    else if (o.pet) { const c = o.pet, h = c.mv ? Math.abs(Math.sin(c.ph * 16)) * 7 : 0; ctx.drawImage(S.shadow.c, c.x - 14, c.y - 5, 28, 10); spr(o.evo ? S.phoenix : S.hen, c.x, c.y + 2 - h - (o.evo ? 6 : 0), o.evo ? .95 : .78, { flip: c.face, rot: c.mv ? Math.sin(c.ph * 16) * .14 : 0 }); }
    else if (o.item) { const b = Math.abs(Math.sin(G.time * 3 + o.x)) * 5; ctx.drawImage(S.shadow.c, o.x - 13, o.y - 5, 26, 10); spr(o.k === 'coin' ? S.coin : o.k === 'chest' ? S.chest : S['i_' + o.k], o.x, o.y - b, o.k === 'coin' ? .8 : o.k === 'chest' ? .95 : 1); }
    else drawFoe(o);
  }
  for (const s of G.shots) if (inV(s, 60)) { if (s.k === 'talis') spr(S.talis, s.x, s.y, 1, { mid: 1, rot: Math.atan2(s.vy, s.vx) + Math.PI / 2 }); else if (s.k === 'arrow') spr(S.arrow, s.x, s.y, 1.050, { mid: 1, rot: Math.atan2(s.vy, s.vx) }); else if (s.k === 'tiger') { const f = s.vx < 0 ? -1 : 1, a = Math.min(1, s.t * 4) * (s.evo ? .72 : .9), u = Math.sin(s.t * 18); spr(S.tiger, s.x, s.y - Math.abs(u) * 9, s.r / 34, { mid: 1, flip: f, rot: Math.atan2(s.vy, Math.abs(s.vx)) * .7 * f + u * .08, a }); } else if (s.k === 'bean') spr(S.bean, s.x, s.y, s.src && 1.100, { mid: 1, rot: s.t * 20 }); else if (s.k === 'kid') { glow('glowB', s.x, s.y, 30, .95); ctx.fillStyle = '#eafaff'; ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, TAU); ctx.fill(); } else if (s.k === 'spear') { ctx.strokeStyle = '#e9d3a0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x, p.y - 20); ctx.lineTo(s.x, s.y); ctx.stroke(); spr(S.spear, s.x, s.y, 1.1, { mid: 1, rot: s.back ? Math.atan2(s.y - p.y + 14, s.x - p.x) : s.a }); } else if (s.k === 'top') { ctx.drawImage(S.shadow.c, s.x - 13, s.y + 6, 26, 10); spr(S.top, s.x, s.y - 4, s.r / 15 * (s.evo ? 1.25 : 1), { mid: 1, sx: Math.cos(s.t * 34) * .25 + .85, rot: Math.sin(s.t * 13) * .16 }); } else spr(S.fan, s.x, s.y, s.r / 21, { mid: 1, rot: s.age * 17 }); }
  if (G.pas.t_gwangdae) {                  // 상모 끈
    const q = sangmo(G.pas.t_gwangdae, 14); ctx.lineCap = ctx.lineJoin = 'round'; for (const [c, w] of [[INK, 9], ['#fffaf0', 5]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p.x, p.y - 62); for (const [x, y] of q) ctx.lineTo(x, y); ctx.stroke(); }
    ctx.strokeStyle = '#e5483a'; ctx.lineWidth = 5; ctx.beginPath(); for (const [x, y] of q.slice(-3)) ctx.lineTo(x, y); ctx.stroke();
  }
  for (const w of G.wep) if (w.pos) for (const [x, y, a] of w.pos) spr(S.bell, x, y, 1.050, { mid: 1, rot: a + Math.PI / 2 });

  for (const l of G.lobs) { const k = l.t / l.T; spr(l.k === 'net' ? S.netb : S.gourd, l.x0 + (l.x - l.x0) * k, l.y0 + (l.y - l.y0) * k - Math.sin(k * Math.PI) * 90, 1, { mid: 1, rot: k * 9 }); }

  // 어둠: 등불 둘레만 밝다. 날이 샐수록 옅어진다
  const N = M().night, lt = M().light, k = G.state === 'dawn' || G.state === 'win' ? 0 : clamp(G.t / NIGHT, 0, 1), deep = Math.sin(Math.min(1, k * 1.150) * Math.PI) ** .7;
  const col = k < .75 ? mix(N[0], N[1], Math.min(1, k * 2)) : mix(N[1], N[2], (k - .75) * 4), al = G.state === 'dawn' ? Math.max(0, .4 - G.dawnT * .3) : G.endless ? .5 : .38 + deep * .28 - Math.max(0, k - .8) * 1.100;
  const D = Z / 4, P = o => [(o.x - x0) * D, (o.y - y0) * D];
  dg.globalCompositeOperation = 'source-over'; dg.clearRect(0, 0, dark.width, dark.height); dg.fillStyle = `rgba(${col.map(Math.round)},${clamp(al, 0, .8)})`; dg.fillRect(0, 0, dark.width, dark.height); dg.globalCompositeOperation = 'destination-out';
  const hole = (o, r, a = 1) => { const [x, y] = P(o); dg.globalAlpha = a; dg.drawImage(S.glowW.c, x - r * D, y - r * D, r * 2 * D, r * 2 * D); };
  hole(p, 430 * lt); hole(p, 260 * lt, .8); for (const o of dec) if (LIT[o.dec]) hole({ x: o.x, y: o.y - LIT[o.dec][1] }, LIT[o.dec][2]); for (const f of G.fires) hole(f, f.r * 2.500, .8); for (const e of G.en) if (e.b.glow) hole(e, e.b.boss ? 240 : 70, .8); for (const b of G.bad) hole(b, 50, .8); dg.globalAlpha = 1;
  ctx.imageSmoothingEnabled = true; ctx.drawImage(dark, x0, y0, dark.width / D, dark.height / D);

  // 빛
  ctx.globalCompositeOperation = 'lighter';
  glow('glow', p.x, p.y - 20, 150, .2);
  for (const o of dec) { const l = LIT[o.dec]; if (l) glow(l[0], o.x, o.y - l[1], l[2] * .45 + Math.sin(G.time * 7 + o.x) * 5, .65); }
  for (const f of G.fires) { const a = Math.min(1, f.t * 2, (f.T - f.t) * 5), n = 7; for (let i = 0; i < n; i++) { const q = (G.time * 1.300 + i / n) % 1, an = i * 2.400; glow(f.salt || f.herb ? 'glowW' : f.evo ? 'glowB' : 'glowR', f.x + Math.cos(an) * f.r * .62, f.y + Math.sin(an) * f.r * .4 - q * 34, (1 - q) * 21 + 5, a * (1 - q) * .8); glow('glow', f.x + Math.cos(an) * f.r * .55, f.y + Math.sin(an) * f.r * .36 - q * 20, (1 - q) * 12, a * (1 - q)); } }
  for (const e of G.en) if (e.b.glow && inV(e)) glow(e.b.glow, e.x, e.y - e.r, e.b.boss ? 130 : 38, e.b.boss ? .4 : .5);
  for (const s of G.shots) if (s.k !== 'bean' && inV(s, 30)) glow(s.k === 'fan' ? 'glowB' : 'glow', s.x, s.y, s.r * 2, .35);
  for (const w of G.wep) if (w.pos) for (const [x, y] of w.pos) glow('glow', x, y, 24, .45);
  for (const i of G.items) if (i.k !== 'coin' && inV(i)) glow('glow', i.x, i.y - 16, i.k === 'chest' ? 70 + Math.sin(G.time * 4) * 8 : 38, .5);
  for (const f of G.fx) {
    const q = f.t / f.T;
    if (f.k === 'bolt') { let x = f.from ? f.from.x : f.x + 40 * Math.sin(f.seed), y = f.from ? f.from.y : f.y - 460; const n = f.from ? 5 : 10, sx = x, sy = y; ctx.beginPath(); ctx.moveTo(x, y); for (let i = 1; i <= n; i++) { const j = i < n ? 17 : 0; ctx.lineTo(sx + (f.x - sx) * i / n + Math.sin(f.seed * i * 9 + (q * 4 | 0)) * j, sy + (f.y - sy) * i / n); } ctx.strokeStyle = `rgba(150,170,255,${q * .7})`; ctx.lineWidth = 13 * q; ctx.stroke(); ctx.strokeStyle = `rgba(255,250,215,${q})`; ctx.lineWidth = 4; ctx.stroke(); glow('glow', f.x, f.y, f.r * 1.500, q); }
    else if (f.k === 'slash') { const s = f.side ? -1 : 1, u = 1 - q; ctx.lineCap = 'butt'; for (let i = 0; i < 5; i++) { ctx.strokeStyle = `rgba(${i < 2 ? '255,255,245' : '150,205,255'},${q * (1 - i * .17)})`; ctx.lineWidth = 9 - i; const r = f.r * (.95 - i * .085), a0 = f.a - f.h * s, a1 = f.a - f.h * s + 2 * f.h * s * Math.min(1, u * 1.900 + .25); ctx.beginPath(); ctx.arc(p.x, p.y - 12, r, a0, a1, s < 0); ctx.stroke(); } }
    else if (f.k === 'pop') glow('glow', f.x, f.y, f.r * (1.500 - q * .4), q);
    else if (f.k === 'ring') { ctx.strokeStyle = `rgba(${f.col},${q})`; ctx.lineWidth = 24 * q; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1 - q * .8), 0, TAU); ctx.stroke(); }
    else if (f.k === 'pillar') { const h = 190 * Math.sin(Math.min(1, (1 - q) * 2.200) * 1.570) * Math.min(1, q * 2.500); for (let i = 0; i < 9; i++) { const u = i / 9, wob = Math.sin(G.time * 26 + i * 1.700) * 7 * u; glow('glowR', f.x + wob, f.y - u * h, f.r * (1.050 - u * .6), q); glow('glow', f.x + wob, f.y - u * h * .85, f.r * (.6 - u * .35), q); } }
    else if (f.k === 'slam') { ctx.strokeStyle = `rgba(255,205,130,${q})`; ctx.lineWidth = 26 * q; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1 - q * q * .8), 0, TAU); ctx.stroke(); ctx.lineWidth = 6 * q + 1; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .2; ctx.beginPath(); ctx.moveTo(f.x, f.y); for (let j = 1; j <= 4; j++) { const R = f.r * j / 4 * (1 - q * .4), b = a + Math.sin(i * 7 + j * 3) * .13; ctx.lineTo(f.x + Math.cos(b) * R, f.y + Math.sin(b) * R); } ctx.stroke(); } glow('glow', f.x, f.y, f.r, q * .7); }
    else if (f.k === 'hawk') { const u = 1 - q, s = u < .5 ? 1 - u * 2 : u * 2 - 1, x = f.x + (u - .5) * 420, y = f.y - 20 - s * s * 190; glow('glow', f.x, f.y, 60, 1 - s); spr(S.hawk, x, y, 1); }
    else if (f.k === 'arrowhit') { glow('glow', f.x, f.y, f.r * 1.300, q); ctx.strokeStyle = `rgba(255,250,225,${q})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(f.x + 26, f.y - 190 * q - 30); ctx.lineTo(f.x, f.y); ctx.stroke(); }
    else if (f.k === 'gut') { const r = f.r * Math.min(1, (1 - q) * 4); ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(G.time * .8); ctx.strokeStyle = `rgba(255,205,110,${q})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.moveTo(r * .72, 0); ctx.arc(0, 0, r * .72, 0, TAU); ctx.stroke(); for (let i = 0; i < 10; i++) { ctx.rotate(TAU / 10); ctx.globalAlpha = q; if (f.img) ctx.drawImage(S[f.img].c, -15, -r * .86 - 18, 30, 36); else ctx.drawImage(S.talis.c, -11, -r * .86 - 19, 22, 38); } ctx.restore(); ctx.globalAlpha = 1; glow('glow', f.x, f.y, r * 1.200, q * .5); }
    else if (f.k === 'dash') { ctx.save(); ctx.translate(f.x, f.y - 16); ctx.rotate(f.a); ctx.fillStyle = `rgba(190,225,255,${q * .75})`; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(f.r * .6, -64 * q, f.r * 1.150, 0); ctx.quadraticCurveTo(f.r * .6, 64 * q, 0, 0); ctx.fill(); ctx.fillStyle = `rgba(255,255,255,${q})`; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(f.r * .6, -20 * q, f.r * 1.150, 0); ctx.quadraticCurveTo(f.r * .6, 20 * q, 0, 0); ctx.fill(); ctx.restore(); }
    else if (f.k === 'aim') { ctx.strokeStyle = `rgba(255,80,60,${.75 - q * .5})`; ctx.lineWidth = 38 * (1 - q) + 5; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x + Math.cos(f.a) * 480, f.y + Math.sin(f.a) * 480); ctx.stroke(); }
    else if (f.k === 'soul') glow('glowP', f.x, f.y - (1 - q) * 34 - 12, 22 * q + 6, q * .6);
  }
  ctx.globalCompositeOperation = 'source-over';
  hero();                                  // 요괴와 빛에 묻히지 않도록 주인공을 한 번 더 그린다
  for (const b of G.bad) spr(S.orb, b.x, b.y, 1.150, { mid: 1 });
  for (const q of G.parts) { ctx.globalAlpha = Math.min(1, q.t * 3); ctx.fillStyle = q.col; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
  if (p.ward > 0) { const a = p.ward < 1.500 ? .4 + Math.sin(G.time * 18) * .3 : .8; ctx.strokeStyle = `rgba(255,224,122,${a})`; ctx.fillStyle = `rgba(255,224,122,${a * .16})`; ctx.lineWidth = 3.500; ctx.beginPath(); ctx.arc(p.x, p.y - 32, 50, 0, TAU); ctx.fill(); ctx.stroke(); }
  if (G.orb > 0) { const a = G.time * 4, x = p.x + Math.cos(a) * 34, y = p.y - 34 + Math.sin(a) * 12; glow('glowP', x, y, 34, G.orb < 2 ? .5 + Math.sin(G.time * 18) * .4 : .95); spr(S.i_orb, x, y + 8, .55); }
  if (G.tonic > 0 && Math.random() < .35) G.parts.push({ x: p.x + rnd(-20, 20), y: p.y - rnd(50), vx: 0, vy: -70, t: .5, T: .5, r: rnd(2, 4), col: '#8fe9ff' });
  if (p.zeal > 0 && Math.random() < .4) G.parts.push({ x: p.x + rnd(-18, 18), y: p.y - rnd(50), vx: 0, vy: -90, t: .45, T: .45, r: rnd(2, 4), col: '#ff9a4c' });
  // 체력 막대
  if (G.state === 'play') { const w = 46; ctx.fillStyle = INK; ctx.fillRect(p.x - w / 2 - 1.500, p.y + 10, w + 3, 8); ctx.fillStyle = p.hp / G.s.hp < .3 ? '#ff5d47' : '#74cf8c'; ctx.fillRect(p.x - w / 2, p.y + 11.500, w * clamp(p.hp / G.s.hp, 0, 1), 5); }
  ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  for (const q of G.txt) { ctx.globalAlpha = Math.min(1, q.t * 4) * (!q.bad && !q.heal && !q.name && Math.abs(q.x - p.x) < 34 && q.y < p.y + 12 && q.y > p.y - 66 ? .3 : 1); ctx.font = `700 ${q.name ? 20 : q.crit ? 21 : q.bad || q.heal ? 19 : 14}px "Gowun Batang",serif`; ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.fillStyle = q.bad ? '#ff7a66' : q.heal ? '#8fe6a4' : q.crit || q.name ? '#ffd968' : '#fff8ea'; ctx.strokeText(q.s, q.x, q.y); ctx.fillText(q.s, q.x, q.y); } ctx.globalAlpha = 1;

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
  for (const e of G.en) if (e.type === 'pot') dot(e, 2.2, '#d99a63'); else if (!e.b.boss && !e.elite) dot(e, e.par ? 2 : 1.2, 'rgba(255,110,90,.7)');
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
  } else if (o.erupt) { for (let i = 0; i < 46; i++) { const s = 1 + hash(i, 3) * 2.200, x = wrap(hash(i, 1) * 2000 + Math.sin(t * 1.500 + i) * 26 - x0 * Z, W + 20) - 10, y = wrap(hash(i, 2) * 1500 - t * (26 + s * 22) - y0 * Z, H + 20) - 10; ctx.globalAlpha = .4 + Math.sin(t * 5 + i) * .3; ctx.fillStyle = i % 3 ? '#ff8a4c' : '#ffd968'; ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.fill(); } }
  ctx.globalAlpha = 1;
}
let snowX = 0;
// 맵 고르기 화면의 작은 그림
function mapThumb(c, id) {
  const g = c.getContext('2d'), m = MAPS[id], w = c.width, h = c.height, put = (s, x, y, k, f = 1) => { g.save(); g.translate(x, y); g.scale(f * k, k); g.drawImage(s.c, -s.w / 2, -s.h, s.w, s.h); g.restore(); };
  g.fillStyle = g.createPattern(groundTile(m.ground).c, 'repeat'); g.fillRect(0, 0, w, h); const A = { field: ['pine', 'lamp', 'egg', 'maiden'], bamboo: ['bamboo', 'bamboo', 'spider', 'fox'], snow: ['snowpine', 'snowman', 'snowy', 'reaper'], hell: ['deadtree', 'brazier', 'yaksha', 'yama'] }[id];
  const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, `rgba(${m.night[1]},.72)`); q.addColorStop(1, `rgba(${m.night[0]},.12)`); g.fillStyle = q; g.fillRect(0, 0, w, h);
  put(S[A[0]], w * .13, h * .98, h / 190); put(S[A[1]], w * .9, h * .94, h / 170, -1); put(S[A[2]], w * .37, h * .92, h / 165); put(S[A[3]], w * .64, h * .95, h * .82 / S[A[3]].h, -1);
}

// ---------- 첫 화면 그림 ----------
function drawTitle() {
  const t = G.time, hz = titleHz || clamp(H - 400, H * .34, H * .62);
  if (!scene) {
    scene = document.createElement('canvas'); scene.width = W * DPR; scene.height = H * DPR; const g = scene.getContext('2d'); g.scale(DPR, DPR);
    let q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#241a47'); q.addColorStop(.45, '#5c3568'); q.addColorStop(.72, '#c0596a'); q.addColorStop(1, '#e58a63'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) { g.globalAlpha = .2 + hash(i, 3) * .7; g.fillStyle = '#fff1d8'; g.fill(ell(hash(i, 1) * W, hash(i, 2) * H * .45, .6 + hash(i, 5) * 1.200)); } g.globalAlpha = 1;
    const mr = Math.min(W * .34, hz * .46), mx = W / 2, my = hz - mr * .55; q = g.createRadialGradient(mx, my, mr * .8, mx, my, mr * 2.200); q.addColorStop(0, 'rgba(255,220,160,.45)'); q.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    form(g, ell(mx, my, mr), '#ffeec4', '#f3c98e', mr * .12, 0); g.save(); g.clip(ell(mx, my, mr)); g.globalAlpha = .3; for (const [a, b, r] of [[-.4, -.3, .2], [.3, .1, .28], [-.2, .45, .16], [.45, -.45, .12]]) g.fill(Object.assign(ell(mx + a * mr, my + b * mr, r * mr, r * mr * .8)), (g.fillStyle = '#d99a6c', 'nonzero')); g.restore(); g.globalAlpha = 1;
    [['#8d4568', .09, 0, 90], ['#62345f', .05, 5, 70], ['#3f2750', .0, 9, 52]].forEach(([c, up, sd, amp]) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 20; x += 20) g.lineTo(x, hz - H * up - (Math.sin(x * .006 + sd) + Math.sin(x * .013 + sd * 2) * .5 + Math.sin(x * .031 + sd) * .16) * amp * Math.min(1, W / 700)); g.lineTo(W, H); g.fill(); });
    g.fillStyle = '#28203f'; g.fillRect(0, hz + 6, W, H); q = g.createLinearGradient(0, hz, 0, H); q.addColorStop(0, '#3a3a55'); q.addColorStop(1, '#17111f'); g.fillStyle = q; g.beginPath(); g.moveTo(0, H); g.lineTo(0, hz + 14); g.quadraticCurveTo(W / 2, hz - 14, W, hz + 14); g.lineTo(W, H); g.fill();
    const put = (n, x, y, k, f = 1) => { const s = S[n]; g.save(); g.translate(x, y); g.scale(f * k, k); g.drawImage(s.c, -s.w / 2, -s.h, s.w, s.h); g.restore(); }, k = clamp(H / 640, .75, 1.500);
    put('pine', Math.max(20, W * .07), hz + 60, k * 1.900); put('pine', W - Math.max(30, W * .05), hz + 40, k * 1.600, -1); put('totem', W * .2, hz + 42, k); put('lamp', W * .8, hz + 46, k * 1.100); put('grave', W * .68, hz + 14, k * .7); for (let i = 0; i < 16; i++) put('reed', hash(i, 8) * W, hz + 40 + hash(i, 9) * 26, k);
  }
  ctx.drawImage(scene, 0, 0, W, H);
  const k = clamp(H / 760, .7, 1.300), g = (n, x, y, s, o) => spr(S[n], x, y, s * k, o), sp = Math.min(W * .4, 420);
  g('maiden', W / 2 - sp * .95, hz - 60 * k + Math.sin(t * 1.300) * 9, 1, { a: .9 }); g('wisp', W / 2 - sp * .6, hz - 16 + Math.sin(t * 2) * 8, .8); g('wisp', W / 2 + sp * .72, hz - 80 * k + Math.sin(t * 1.700 + 2) * 10, .7, { flip: -1 });
  g('dokkaebi', W / 2 + sp * .98, hz + 30, 1.100, { flip: -1, rot: Math.sin(t * 1.500) * .03 }); g('egg', W / 2 - sp * .72, hz + 34, .95, { rot: Math.sin(t * 3) * .1 }); g('gangsi', W / 2 + sp * .5, hz + 26 - Math.max(0, Math.sin(t * 5)) * 10, .9, { flip: -1 });
  g(Math.sin(t * 14) > 0 ? 'crow' : 'crow2', (t * 60) % (W + 200) - 100, H * .17 + Math.sin(t) * 12, .8);
  ctx.globalCompositeOperation = 'lighter'; glow('glow', W / 2, hz - 10, 110 * k, .3); glow('glow', W * .8, hz - 10, 70 * k, .6); glow('glowB', W / 2 - sp * .6, hz - 36, 60 * k, .6); glow('glowB', W / 2 + sp * .72, hz - 100 * k, 55 * k, .6); ctx.globalCompositeOperation = 'source-over';
  drawHero(W / 2, hz + 36, save.sel, { k: titleTop ? clamp((hz + 36 - titleTop) / 86, 1, 1.900 * k) : 1.900 * k });   // 제목 글을 가리지 않는 크기
  for (let i = 0; i < 3; i++) { const a = t * 1.400 + i * TAU / 3; spr(S.talis, W / 2 + Math.cos(a) * 88 * k, hz - 40 * k + Math.sin(a) * 26 * k, 1.200 * k, { mid: 1, rot: Math.cos(a) * .4 }); }
}
