// 그림: 모든 스프라이트를 코드로 그려 캔버스에 미리 구워 둔다. 빛은 왼쪽 위(달)에서 온다.
const TAU = Math.PI * 2, INK = '#17111f';
const S = {};      // 스프라이트
const ICON = {};   // 무기·부적 아이콘 (data URL)

function mk(w, h, fn, k = 3) {
  const c = document.createElement('canvas');
  c.width = w * k; c.height = h * k;
  const g = c.getContext('2d');
  g.scale(k, k); g.lineJoin = g.lineCap = 'round';
  fn(g);
  const f = document.createElement('canvas');   // 피격 때 번쩍이는 흰 실루엣
  f.width = c.width; f.height = c.height;
  const q = f.getContext('2d');
  q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-in';
  q.fillStyle = '#fff6e0'; q.fillRect(0, 0, f.width, f.height);
  return { c, f, w, h };
}
const ell = (x, y, a, b = a, r = 0) => { const p = new Path2D(); p.ellipse(x, y, a, b, r, 0, TAU); return p; };
// 면 하나: 그늘색을 깔고, 빛 방향으로 민 밝은 면을 겹친 뒤 먹선을 두른다
function form(g, d, base, shade, o = 4, lw = 2.2, ol = INK) {
  const p = d instanceof Path2D ? d : new Path2D(d);
  g.fillStyle = shade; g.fill(p);
  g.save(); g.clip(p); g.translate(-o, -o * .6); g.fillStyle = base; g.fill(p); g.restore();
  if (lw) { g.strokeStyle = ol; g.lineWidth = lw; g.stroke(p); }
}
function line(g, d, col, w = 2) { g.strokeStyle = col; g.lineWidth = w; g.stroke(new Path2D(d)); }
function dot(g, x, y, a, b, col) { g.fillStyle = col; g.fill(ell(x, y, a, b)); }

function human(g, o) {
  if (o.back) o.back(g);
  form(g, 'M22 40 Q32 35 42 40 L51 67 Q32 75 13 67Z', o.robe[0], o.robe[1], 6);
  if (o.trim) line(g, 'M15 64 Q32 71 49 64', o.trim, 3);
  if (o.arms !== 'front') {
    form(g, 'M24 41 Q12 45 8 58 Q12 63 18 61 Q22 52 27 48Z', o.sleeve[0], o.sleeve[1], 3);
    form(g, 'M40 41 Q52 45 56 58 Q52 63 46 61 Q42 52 37 48Z', o.sleeve[0], o.sleeve[1], 3);
  }
  if (o.sash) line(g, 'M20 53 Q32 57 44 53', o.sash, 4);
  line(g, 'M27 39 L33 47 L39 39', o.collar || '#f4ead2', 3.4);
  form(g, ell(32, 26, 14.5, 13.5), o.skin?.[0] || '#f6d9bd', o.skin?.[1] || '#d9a68c', 3);
  if (o.hair !== 0) form(g, 'M17 28 Q15 10 32 10 Q49 10 47 28 Q44 20 37 18 Q28 24 17 28Z', o.hair || '#2b2231', '#1a1420', 2, 1.6);
  if (o.eyes !== 0) {
    dot(g, 31, 28, 1.9, 2.8, o.eyes || INK); dot(g, 41, 28, 1.9, 2.8, o.eyes || INK);
    dot(g, 30.4, 27, .7, .9, '#fff'); dot(g, 40.4, 27, .7, .9, '#fff');
    dot(g, 27, 32.5, 2.6, 1.5, '#e98b7a88'); dot(g, 44, 32.5, 2, 1.5, '#e98b7a88');
  }
  if (o.front) o.front(g);
}

// 땅: 이어 붙는 512 타일. P = [바탕, 얼룩들, 흙, 풀 두 색, 꽃들]
const groundTile = P => mk(512, 512, g => {
  g.fillStyle = P[0]; g.fillRect(0, 0, 512, 512);
  let sd = 7; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  const wrap = f => { for (const x of [-512, 0, 512]) for (const y of [-512, 0, 512]) { g.save(); g.translate(x, y); f(); g.restore(); } };
  for (let i = 0; i < 30; i++) { const x = r() * 512, y = r() * 512, a = 30 + r() * 80, b = a * (.35 + r() * .3), c = P[1][i % 4]; wrap(() => { g.globalAlpha = .5; g.fillStyle = c; g.fill(ell(x, y, a, b)); }); }
  for (let i = 0; i < 10; i++) { const x = r() * 512, y = r() * 512, a = 20 + r() * 36; wrap(() => { g.globalAlpha = .35; g.fillStyle = P[2]; g.fill(ell(x, y, a, a * .4)); }); }
  g.globalAlpha = 1;
  if (P[5]) for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) {      // 박석: 어긋나게 깐 돌바닥
    const x = i * 128 + (j % 2) * 64, y = j * 64, c = P[1][Math.floor(r() * 4)]; wrap(() => { form(g, `M${x + 5} ${y + 8} Q${x + 4} ${y + 4} ${x + 9} ${y + 4} L${x + 120} ${y + 5} Q${x + 124} ${y + 6} ${x + 124} ${y + 10} L${x + 123} ${y + 57} Q${x + 122} ${y + 61} ${x + 117} ${y + 61} L${x + 9} ${y + 60} Q${x + 4} ${y + 59} ${x + 5} ${y + 54}Z`, c, P[3][1], 2, 0); g.globalAlpha = .35; line(g, `M${x + 10} ${y + 7} H${x + 116}`, P[3][0], 1.6); g.globalAlpha = 1; });
  }
  for (let i = 0; i < (P[5] ? 0 : 150); i++) { const x = r() * 512, y = r() * 512, c = r() > .5 ? P[3][0] : P[3][1], h = 5 + r() * 6; wrap(() => line(g, `M${x} ${y} l-3 ${-h} M${x + 2} ${y} l1 ${-h - 2} M${x + 4} ${y} l4 ${-h + 1}`, c, 1.4)); }
  for (let i = 0; i < 36; i++) { const x = r() * 512, y = r() * 512, c = P[4][i % 3]; wrap(() => dot(g, x, y, 1.8, 1.4, c)); }
}, 1);

// 타격 그림: 한 번 그린 장면을 구워 두고 찍기만 한다. 무기 색과 모양마다 다섯 장
const FXN = 5, fxCache = {};
function fxArt(kind, col, i) {
  return fxCache[kind + col + i] ||= (() => {
    const c = document.createElement('canvas'), g = c.getContext('2d'), u = (i + .35) / FXN, rgb = col.split(',').map(Number), tone = (k, a = 1) => `rgba(${rgb.map(v => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)))},${a})`;
    c.width = c.height = 132; g.scale(.66, .66); g.translate(100, 100); g.lineJoin = g.lineCap = 'round'; const out = 1 - (1 - u) ** 2.500, fade = u < .55 ? 1 : 1 - (u - .55) / .5;
    const star = (n, R, r, sd) => { const p = new Path2D(); for (let j = 0; j < n * 2; j++) { const a = j / n / 2 * TAU + sd, q = j % 2 ? r : R * (.72 + .28 * Math.abs(Math.sin(j * 2.300 + sd * 5))); p.lineTo(Math.cos(a) * q, Math.sin(a) * q); } p.closePath(); return p; };
    const fill = (p, f, o, w) => { if (o) { g.strokeStyle = o; g.lineWidth = w; g.stroke(p); } g.fillStyle = f; g.fill(p, 'evenodd'); };
    g.globalAlpha = fade;
    if (kind === 'burst' || kind === 'crit') {
      const big = kind === 'crit', R = (big ? 58 : 46) + out * (big ? 38 : 30), h = Math.min(R * .43, Math.max(0, u - .22) * R * 1.150), p = star(big ? 11 : 8, R, R * (.5 - u * .02), .3); if (h > 1) p.addPath(ell(0, 0, h, h));
      fill(p, tone(0), tone(-.62), 7); if (u < .7) { const m = star(big ? 11 : 8, R * .76, R * .47, .3); if (h > 1) m.addPath(ell(0, 0, h, h)); fill(m, tone(.72)); } if (u < .4) fill(ell(0, 0, R * .34 * (1 - u)), '#ffffff');
      for (let j = 0; j < (big ? 9 : 6); j++) { const a = j * 2.399 + .5, d = 34 + out * (big ? 58 : 48), r = (big ? 6 : 4.500) * (1 - u * .8); fill(ell(Math.cos(a) * d, Math.sin(a) * d, r), tone(.5), tone(-.62), 4); }
      if (big) { const L = 96 * (1 - u * .5), w = 9 * (1 - u); g.rotate(.2); for (let j = 0; j < 2; j++) { g.rotate(Math.PI / 2); fill(new Path2D(`M${-L} 0 Q0 ${-w} ${L} 0 Q0 ${w} ${-L} 0Z`), '#fffdf0'); } }
    } else if (kind === 'slash') {      // 초승달 모양으로 베고 지나간다
      const s = -1.250 + out * .5, e = -1.250 + 2.500 * Math.min(1, .35 + out), arc = (R, t) => { const p = new Path2D(), n = 18; for (let j = 0; j <= n; j++) { const a = s + (e - s) * j / n; p.lineTo(-46 + Math.cos(a) * R, Math.sin(a) * R); } for (let j = n; j >= 0; j--) { const v = j / n, a = s + (e - s) * v, q = R - Math.sin(v * Math.PI) * t * (1 - u * .5); p.lineTo(-46 + Math.cos(a) * q, Math.sin(a) * q); } p.closePath(); return p; };
      fill(arc(96, 38), tone(.1), tone(-.6), 6); fill(arc(93, 24), tone(.65)); fill(arc(91, 12), '#ffffff'); for (let j = 0; j < 5; j++) { const a = -1 + j * .5, d = 52 + out * 46; fill(ell(-46 + Math.cos(a) * d + 6, Math.sin(a) * d, 4.500 * (1 - u)), '#ffffff', tone(-.4), 3); }
    } else if (kind === 'flame') {
      for (const [x, sc, d] of [[-26, .7, .1], [27, .62, .2], [0, 1, 0]]) { const v = clamp((u - d) / (1 - d) + .25, 0, 1), H = (62 + v * 34) * sc, w = 25 * sc * (1.150 - v * .7), y = 34 - v * 22, sh = k => new Path2D(`M${x} ${y - H * k} Q${x + w * 1.500 * k} ${y - H * .3 * k} ${x + w * k} ${y} Q${x} ${y + w * 1.100 * k} ${x - w * k} ${y} Q${x - w * 1.200 * k} ${y - H * .4 * k} ${x} ${y - H * k}Z`); fill(sh(1), tone(-.08), tone(-.62), 6); fill(sh(.66), tone(.5)); fill(sh(.36), '#ffffff'); }
      for (let j = 0; j < 6; j++) fill(ell(Math.sin(j * 2.600) * 52, 20 - out * (40 + j * 9), 4.500 * (1 - u)), tone(.6), tone(-.5), 3);
    } else if (kind === 'zap') {
      fill(ell(0, 0, 26 * (1 - u) + 4), '#ffffff', tone(.1), 10); for (const [w, k] of [[13, -.6], [8, .15], [3.500, 1]]) { g.strokeStyle = tone(k); g.lineWidth = w * (1 - u * .5); for (let j = 0; j < 6; j++) { const a = j / 6 * TAU + .4; g.beginPath(); for (let q = 0; q <= 4; q++) { const d = 12 + out * 14 + q * (11 + out * 7), b = a + (q % 2 ? .15 : -.13) * (q ? 1 : 0) + Math.sin(i * 5 + j * 3 + q) * .1; g.lineTo(Math.cos(b) * d, Math.sin(b) * d); } g.stroke(); } }
    } else {      // 'poof': 사라질 때의 연기
      const P = [[-30, 6, 22], [28, 8, 21], [-14, -20, 23], [18, -18, 20], [0, 8, 27]], k = .6 + out * .32, sz = 1.120 - u * .5; for (const o of [5, 0]) for (const [x, y, r] of P) { const q = ell(x * k * 1.300, y * k * 1.300 - out * 22, Math.max(1, r * sz + o)); g.fillStyle = o ? tone(-.55) : tone(.12); g.fill(q); } for (const [x, y, r] of P) { g.fillStyle = tone(.62); g.fill(ell(x * k * 1.300 - r * .2, y * k * 1.300 - out * 22 - r * .24, Math.max(1, r * sz * .62))); }
    }
    return c;
  })();
}

// 기술을 쓸 때 바닥에 펼쳐지는 그림. 캐릭터마다 한 장만 굽는다. 반지름 300
const castCache = {};
function castArt(ch) {
  return castCache[ch] ||= (() => {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 640; g.translate(320, 320); g.lineJoin = g.lineCap = 'round';
    const ring = (r, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.stroke(ell(0, 0, r)); }, spin = (n, f) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * TAU); f(i); g.restore(); } }, rn = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.545; return v - Math.floor(v); };
    const halo = (col, a) => { const q = g.createRadialGradient(0, 0, 40, 0, 0, 300); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(.8, `rgba(${col},${a * .45})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fill(ell(0, 0, 300)); };
    if (ch === 'mudang') {              // 팔괘와 태극
      halo('255,190,70', .4); for (const [r, w] of [[290, 9], [262, 3], [176, 5], [92, 5]]) { ring(r, w + 5, 'rgba(110,50,20,.55)'); ring(r, w, '#ffd968'); }
      spin(8, i => { for (let j = 0; j < 3; j++) { const y = -244 + j * 19, cut = (i * 3 + 5 >> j) & 1; for (const [w, col] of [[14, 'rgba(110,50,20,.6)'], [9, '#ffe9a6']]) line(g, cut ? `M-30 ${y} H-8 M8 ${y} H30` : `M-30 ${y} H30`, col, w); } line(g, 'M0 -170 L16 -132 L0 -98 L-16 -132Z', '#ffd968', 4); });
      const y1 = new Path2D('M0 -84 A84 84 0 0 1 0 84 A42 42 0 0 1 0 0 A42 42 0 0 0 0 -84Z'); g.globalAlpha = .85; g.fillStyle = '#3f6fc4'; g.fill(ell(0, 0, 84)); g.fillStyle = '#dc4438'; g.fill(y1); g.globalAlpha = 1;
    } else if (ch === 'gwangdae') {     // 오방색 바람개비
      halo('255,150,190', .35); spin(10, i => { g.globalAlpha = .8; form(g, 'M0 -62 Q74 -150 26 -286 Q-34 -220 0 -62Z', ['#e5483a', '#ffd257', '#3f7fd0', '#fff6e4', '#48a868'][i % 5], ['#9c2b35', '#d08a2c', '#274c8c', '#c9b9c4', '#2b6b55'][i % 5], 8, 5, 'rgba(40,20,50,.8)'); }); g.globalAlpha = 1; ring(60, 12, '#e5483a'); ring(48, 7, '#fff6e4');
    } else if (ch === 'seonbi') {       // 붓으로 한 번에 돌린 먹 고리
      for (let j = 0; j < 46; j++) { const r = 222 + rn(j, 1) * 66, a = rn(j, 2) * TAU, L = 1.200 + rn(j, 3) * 3.400; g.strokeStyle = j % 7 === 0 ? 'rgba(124,102,196,.75)' : `rgba(${j % 3 ? '24,15,44' : '46,32,82'},.6)`; g.lineWidth = 3 + rn(j, 4) * 15; g.beginPath(); g.arc(0, 0, r, a, a + L); g.stroke(); }
      for (let j = 0; j < 60; j++) { const a = rn(j, 5) * TAU, r = 200 + rn(j, 6) * 112, q = 2 + rn(j, 7) ** 3 * 15; g.fillStyle = 'rgba(24,15,44,.85)'; g.fill(ell(Math.cos(a) * r, Math.sin(a) * r, q * 1.500, q, a)); }
    } else if (ch === 'duri') {         // 갈라진 땅
      halo('255,170,80', .3); spin(9, i => { let x = 0, d = 'M-13 -8', b = ''; const n = 7, L = 210 + rn(i, 1) * 80; for (let j = 1; j <= n; j++) { x = (rn(i, j + 3) - .5) * 44; const w = 12 * (1 - j / n); d += ` L${x - w} ${-L * j / n}`; b = ` L${x + w} ${-L * j / n}` + b; } const p = new Path2D(d + b + ' L13 -8Z'); g.fillStyle = '#ffb14e'; g.strokeStyle = '#1d1220'; g.lineWidth = 12; g.stroke(p); g.fill(p); }); g.fillStyle = '#1d1220'; g.fill(ell(0, 0, 36)); g.fillStyle = '#ffd98a'; g.fill(ell(0, 0, 25));
    } else if (ch === 'herb') {         // 쑥잎 고리
      halo('150,215,110', .4); for (const [n, r, k] of [[18, 262, 1], [12, 172, .85]]) spin(n, i => { g.translate(0, -r); g.rotate(.9); g.scale(k, k); form(g, 'M0 36 Q-9 20 -26 20 Q-14 10 -22 -6 Q-10 -6 -9 -22 Q-3 -22 0 -40 Q4 -22 10 -22 Q11 -6 23 -6 Q14 10 27 20 Q9 20 0 36Z', i % 2 ? '#8ccf72' : '#6db35f', '#3a7549', 5, 4, '#1f3a34'); line(g, 'M0 32 V-24', '#d6f2ae', 3); });
    } else if (ch === 'hunter') {       // 과녁
      halo('255,225,150', .28); for (const [r, w, col] of [[286, 10, '#ffe7a8'], [200, 6, '#e2604a'], [112, 6, '#ffe7a8']]) { ring(r, w + 6, 'rgba(60,30,30,.5)'); ring(r, w, col); } spin(4, () => form(g, 'M0 -190 L26 -262 L0 -244 L-26 -262Z', '#fff4d6', '#d9a45c', 5, 5)); spin(24, () => line(g, 'M0 -272 V-256', '#ffe7a8', 5));
    } else if (ch === 'dosa') {         // 구름 고리와 팔방의 별
      halo('150,232,255', .42); for (const [r, w] of [[284, 8], [158, 5]]) { ring(r, w + 6, 'rgba(20,60,90,.55)'); ring(r, w, '#c9f6ff'); } spin(8, i => { g.translate(0, -222); g.rotate(-i / 8 * TAU); g.scale(1.500, 1.500); form(g, 'M-34 14 Q-46 12 -40 0 Q-36 -10 -24 -8 Q-18 -24 0 -20 Q14 -26 22 -10 Q38 -12 38 2 Q40 14 28 14Z', '#ffffff', '#a9d8ec', 5, 3.400, '#2a6a8a'); });
      spin(8, () => form(g, 'M0 -140 L15 -72 L0 -44 L-15 -72Z', '#ffe89a', '#e0a23c', 4, 4, '#4a3a5a')); ring(38, 7, '#ffe89a');
    } else if (ch === 'chasa') {        // 저승 문양과 여덟 갈래 사슬
      halo('170,110,255', .45); for (const [r, w, col] of [[288, 11, '#b98cff'], [262, 4, '#e8d6ff'], [96, 7, '#b98cff']]) { ring(r, w + 6, 'rgba(24,10,44,.7)'); ring(r, w, col); }
      spin(8, () => { for (const [w, col] of [[13, '#1a1030'], [6, '#d5deec']]) for (let j = 0; j < 8; j++) { g.strokeStyle = col; g.lineWidth = w; g.stroke(ell(0, -112 - j * 20, j % 2 ? 4 : 9, 13)); } }); spin(24, () => line(g, 'M0 -276 V-250', '#e8d6ff', 4)); g.fillStyle = 'rgba(24,10,44,.8)'; g.fill(ell(0, 0, 82)); form(g, 'M-40 -30 H40 M0 -56 V-30', '#e5483a', '#e5483a', 0, 0); line(g, 'M-44 -26 H44 M0 -54 V-26 M-26 -26 L-44 14 M-30 0 H-6 L-34 44 M14 -20 V36 Q14 46 26 44 H44 V28 M42 -8 L14 14', '#ff7a62', 9);
    } else if (ch === 'sansin') {       // 산봉우리를 두른 구름과 호랑이 발자국
      halo('200,232,255', .45); for (const [r, w, col] of [[288, 10, '#eaf6ff'], [150, 6, '#ffd968']]) { ring(r, w + 6, 'rgba(30,50,90,.55)'); ring(r, w, col); }
      spin(10, i => { form(g, 'M-58 -168 L-26 -224 L-12 -206 L8 -252 L30 -212 L40 -222 L60 -168 Q0 -186 -58 -168Z', i % 2 ? '#8fc7b8' : '#6fa9b8', '#3a6684', 6, 4, '#22405e'); form(g, 'M-4 -226 L8 -252 L21 -228 L12 -232 L6 -224Z', '#ffffff', '#dcecff', 1, 2, '#22405e'); });
      form(g, 'M-50 34 Q-56 -6 0 -12 Q56 -6 50 34 Q42 66 0 54 Q-42 66 -50 34Z', '#ffffff', '#b4c8e6', 6, 5, '#22405e'); for (const [x, y, a] of [[-60, -22, -.5], [-22, -58, -.15], [22, -58, .15], [60, -22, .5]]) { g.save(); g.translate(x, y); g.rotate(a); form(g, ell(0, 0, 17, 24), '#ffffff', '#b4c8e6', 4, 5, '#22405e'); g.restore(); }
    } else {                            // 물결 (어부)
      halo('90,190,240', .45); for (const [r, w, k] of [[276, 16, 18], [206, 12, 14], [132, 9, 10]]) for (const [dw, col] of [[8, 'rgba(24,60,110,.6)'], [0, r > 250 ? '#eafaff' : '#8fdcff']]) { g.strokeStyle = col; g.lineWidth = w + dw; g.beginPath(); for (let j = 0; j <= 180; j++) { const a = j / 180 * TAU, q = r + Math.abs(Math.sin(a * k / 2)) * 17; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.stroke(); }
      for (let j = 0; j < 40; j++) { const a = rn(j, 1) * TAU, r = 90 + rn(j, 2) * 205; g.fillStyle = '#eafaff'; g.fill(ell(Math.cos(a) * r, Math.sin(a) * r, 2 + rn(j, 3) * 5)); }
    }
    return c;
  })();
}

function makeArt() {
  // ---------- 잡귀 ----------
  S.egg = mk(56, 66, g => {
    form(g, 'M28 5 C43 5 49 27 48 41 C47 56 39 62 28 62 C17 62 9 56 8 41 C7 27 13 5 28 5Z', '#f5ecdc', '#b9a9bd', 7);
    form(g, 'M10 36 Q1 42 5 51 Q10 50 14 43Z', '#f5ecdc', '#b9a9bd', 2, 1.8);
    form(g, 'M46 36 Q55 42 51 51 Q46 50 42 43Z', '#d9ccd0', '#a595ad', 2, 1.8);
    line(g, 'M28 6 Q24 0 18 3 M29 6 Q32 0 38 2', INK, 1.8);
    line(g, 'M22 30 Q26 33 23 37 M36 30 Q39 34 36 37', '#c7b6c1', 2); dot(g, 20, 17, 4, 7, '#fffaf0');
  });
  S.wisp = mk(48, 60, g => {
    form(g, 'M24 3 Q29 15 38 22 Q47 33 41 45 Q35 57 24 57 Q12 57 7 45 Q3 33 13 25 Q12 16 24 3Z', '#4fc4d6', '#2679a8', 5, 2, '#123a5c');
    dot(g, 24, 42, 11, 12, '#c8fff4');
    dot(g, 21, 40, 2.2, 3.4, INK); dot(g, 30, 40, 2.2, 3.4, INK); line(g, 'M22 48 Q26 52 30 47', INK, 1.8);
  });
  S.maiden = mk(64, 80, g => human(g, {
    robe: ['#efeaf2', '#9f98bd'], sleeve: ['#f6f2f6', '#aba3c5'], collar: '#c9443b', skin: ['#d9d7e6', '#a59fc0'], eyes: 0, hair: 0,
    back(g) { form(g, 'M15 24 Q10 48 14 62 L50 62 Q54 48 49 24Z', '#251d30', '#120d19', 3); },
    front(g) {
      dot(g, 40, 28, 2.6, 3.6, '#e23b2f'); dot(g, 40, 28, 1, 1.5, '#fff'); line(g, 'M36 34 Q40 37 43 33', '#8d2a34', 1.5);
      form(g, 'M16 30 Q12 8 32 8 Q52 8 48 30 L47 45 Q43 34 43 22 Q38 17 35 17 Q36 40 29 58 Q17 54 16 30Z', '#2f253c', '#16101f', 3, 1.8);
    }
  }));
  S.gangsi = mk(70, 80, g => human(g, {
    robe: ['#35608a', '#203556'], sleeve: ['#457aa6', '#264567'], trim: '#f0c04f', sash: '#c9443b', skin: ['#a9c79a', '#6b8f78'], arms: 'front', eyes: '#e23b2f',
    front(g) {
      form(g, 'M34 42 L58 40 L60 50 L36 52Z', '#457aa6', '#264567', 3); form(g, ell(62, 45, 5, 4.5), '#a9c79a', '#6b8f78', 2, 1.8);
      form(g, 'M14 17 Q32 10 50 17 L48 21 Q32 16 16 21Z', '#2a2135', INK, 1);
      form(g, 'M20 15 Q22 4 32 4 Q42 4 44 15 Q32 11 20 15Z', '#7c2a35', '#4d1826', 3); dot(g, 32, 4, 3, 3, '#f0c04f');
      form(g, 'M31 14 L43 15 L42 37 L32 36Z', '#f3cf62', '#c9983e', 2, 1.5); line(g, 'M37 18 L37 32 M34 21 L40 22 M34 27 L40 28', '#b52b24', 1.6);
    }
  }));
  S.broom = mk(64, 80, g => {
    line(g, 'M38 6 L32 38', INK, 8); line(g, 'M38 6 L32 38', '#a87945', 4.4);
    form(g, 'M20 34 Q32 28 45 35 L55 70 Q44 66 40 74 Q34 67 29 75 Q23 67 9 71Z', '#d8a552', '#8e5a31', 6);
    line(g, 'M25 48 L20 66 M33 52 L33 68 M41 48 L46 65', '#8e5a31', 2); line(g, 'M20 41 Q32 46 46 41', '#c9443b', 4);
    form(g, ell(33, 52, 9, 8), '#fff3d6', '#d9bd98', 2); dot(g, 36, 52, 4, 5, '#c9443b'); dot(g, 37, 52, 1.8, 3, INK);
    form(g, 'M23 34 L19 21 L30 31Z', '#f3e6c4', '#b99b77', 2, 1.8);
  });
  // 첫 화면의 수탉. 0: 서 있기, 1: 날개 치기
  const cock = up => mk(72, 78, g => {
    for (const [d, a, b] of [['M22 48 Q0 46 4 20 Q14 28 28 40Z', '#2f7d6d', '#1d4f52'], ['M24 46 Q6 34 14 10 Q24 22 32 40Z', '#3c5fa0', '#273a70'], ['M27 44 Q18 26 28 8 Q34 24 36 42Z', '#c4352b', '#8a2430']]) form(g, d, a, b, 2, 2);
    line(g, 'M32 62 L31 74 M31 74 L25 76 M31 74 L37 76 M42 62 L42 74 M42 74 L36 76 M42 74 L48 76', INK, 5); line(g, 'M32 62 L31 74 M31 74 L25 76 M31 74 L37 76 M42 62 L42 74 M42 74 L36 76 M42 74 L48 76', '#f0b544', 2.4);
    form(g, 'M20 44 Q22 64 38 65 Q56 64 57 42 Q56 34 57 24 L42 22 Q42 38 32 41 Q26 42 20 44Z', '#d9662e', '#9c3b2c', 5);
    form(g, 'M42 20 Q38 34 32 40 Q38 48 44 43 Q50 50 58 41 Q60 30 58 20Z', '#ffcf5a', '#dd8f35', 4, 2);
    form(g, 'M41 13 Q37 3 45 6 Q46 -1 51 5 Q57 0 57 8 Q62 9 58 15Z', '#e23b32', '#a3232c', 2, 2);
    form(g, ell(50, 19, 9.5, 9), '#ffd976', '#e5a044', 3); form(g, 'M58 17 L68 21 L58 24Z', '#f5a93a', '#c4762a', 1, 2);
    form(g, 'M55 25 Q62 27 58 35 Q52 34 53 26Z', '#e23b32', '#a3232c', 1, 1.8); dot(g, 52, 18, 2.2, 2.8, INK); dot(g, 51.300, 17, .8, 1, '#fff');
    if (up) form(g, 'M40 48 Q30 40 14 18 Q12 32 18 38 Q12 38 14 44 Q22 56 38 54Z', '#b34a2a', '#7a2c2c', 3); else form(g, 'M44 44 Q46 56 34 57 Q24 56 21 47 Q32 50 36 42Z', '#b34a2a', '#7a2c2c', 3);
  });
  S.cock = cock(0); S.cock2 = cock(1);
  for (const [n, d] of [['crow', 'M28 26 Q16 2 3 5 Q8 12 6 17 Q12 18 12 24 Q18 24 22 31Z'], ['crow2', 'M28 25 Q14 28 3 42 Q11 41 13 45 Q18 40 24 40 Q29 36 31 31Z']])
    S[n] = mk(60, 50, g => {
      form(g, 'M18 30 Q30 18 44 24 Q52 26 50 32 Q44 40 28 38 Q16 42 6 40 Q12 36 18 30Z', '#463a5e', '#211830', 4);
      form(g, 'M49 26 L59 30 L49 33Z', '#e0a63f', '#9a6a3c', 1, 1.6); dot(g, 45, 28, 2, 2.2, '#ff5d47');
      form(g, d, '#5a4a78', '#2b2140', 3);
    });
  S.water = mk(64, 76, g => {
    form(g, 'M16 36 Q14 10 32 9 Q51 10 49 36 Q57 50 54 66 Q48 61 44 71 Q38 63 32 73 Q26 63 20 71 Q15 61 9 66 Q8 50 16 36Z', '#4aa294', '#245d6b', 7);
    form(g, 'M15 40 Q11 6 32 6 Q53 6 50 40 Q44 28 43 20 Q32 25 24 21 Q24 32 15 40Z', '#1f3a40', '#10212b', 3);
    dot(g, 28, 31, 4, 5, '#eaffc0'); dot(g, 40, 31, 4, 5, '#eaffc0'); dot(g, 29, 32, 1.6, 2.4, INK); dot(g, 41, 32, 1.6, 2.4, INK);
    form(g, ell(35, 44, 4.5, 6), '#153039', '#0c1c24', 1, 1.5);
  });
  S.shade = mk(96, 100, g => {
    form(g, 'M48 6 Q74 6 82 34 Q92 58 86 92 Q76 84 70 95 Q60 86 50 96 Q40 86 30 95 Q22 84 10 92 Q4 60 14 34 Q22 6 48 6Z', '#4a3770', '#271c42', 9, 2.6, '#100a1a');
    for (const [x, y, r] of [[36, 34, 6], [58, 32, 8], [46, 50, 4.5], [68, 50, 4], [28, 54, 3.5]]) {
      dot(g, x, y, r, r * .8, '#ffe08a'); dot(g, x + 1, y, r * .35, r * .7, INK);
    }
    form(g, 'M28 66 Q48 82 72 64 Q62 90 46 88 Q32 86 28 66Z', '#120b1c', '#120b1c', 0, 1.5);
    g.fillStyle = '#f1e4cb'; for (const x of [35, 44, 53, 62]) g.fill(new Path2D(`M${x} ${71 + (x % 5) * .3} l3 8 l3 -8Z`));
  });

  S.spider = mk(76, 56, g => {
    const L = 'M30 34 Q16 20 6 30 L2 44 M31 38 Q18 32 12 42 L10 52 M46 34 Q60 18 70 28 L74 44 M46 38 Q58 32 64 42 L66 52 M33 32 Q26 14 16 14 L8 20 M44 32 Q52 14 62 14 L69 20'; line(g, L, INK, 5.500); line(g, L, '#7d5a94', 2.400);
    form(g, ell(29, 25, 19, 16), '#6d4a8c', '#33224f', 6); form(g, 'M20 18 L29 26 L20 34 L25 26Z M36 18 L30 26 L36 34 L33 26Z', '#ffd968', '#e0913c', 1, 1.200); form(g, ell(48, 33, 12, 10.500), '#8560a6', '#43306a', 4);
    for (const [x, y, r] of [[46, 31, 3], [53, 31, 3], [43, 26, 1.700], [50, 25.500, 1.700], [56, 26.500, 1.500]]) dot(g, x, y, r, r, '#ff5d6c'); dot(g, 46.500, 30.500, 1, 1, '#fff'); dot(g, 53.500, 30.500, 1, 1, '#fff'); line(g, 'M47 41 L46 47 M53 41 L54 47', '#fff3d6', 2.400);
  });
  S.snowy = mk(64, 80, g => human(g, {
    robe: ['#cfeaf8', '#7d9fd0'], sleeve: ['#e6f6ff', '#90b2dc'], collar: '#4d7fc4', sash: '#4d7fc4', trim: '#ffffff', skin: ['#eaf4ff', '#a9c0e2'], hair: 0, eyes: '#2f6fc4',
    back(g) { form(g, 'M16 22 Q8 46 12 64 Q20 60 24 64 L42 64 Q48 60 53 63 Q56 46 49 22Z', '#f4fbff', '#9db8de', 5); },
    front(g) { form(g, 'M16 31 Q12 9 32 9 Q52 9 48 31 Q45 20 36 19 Q28 25 20 25 Q19 30 16 31Z', '#ffffff', '#b3cbe8', 3, 1.800); line(g, 'M42 5 L42 17 M36.500 8 L47.500 14 M47.500 8 L36.500 14', '#2f6fc4', 4); line(g, 'M42 5 L42 17 M36.500 8 L47.500 14 M47.500 8 L36.500 14', '#c4f1ff', 2); line(g, 'M34 36 L39 35.500', '#4d7fc4', 1.700); }
  }));
  S.yaksha = mk(72, 82, g => {
    line(g, 'M60 74 L60 16', INK, 6); line(g, 'M60 74 L60 16', '#8a5a3c', 3); form(g, 'M52 20 L53 6 L57 14 L60 1 L63 14 L67 6 L68 20Z', '#e8eef4', '#8fa0b8', 2, 2);
    form(g, 'M24 64 L22 78 L33 78 L34 66Z M42 66 L42 78 L53 78 L49 63Z', '#3f8a94', '#1f4a62', 3); form(g, 'M20 42 Q34 34 50 42 L52 62 Q36 70 18 62Z', '#4fa3a8', '#25586f', 6); form(g, 'M18 56 Q36 64 53 56 L54 68 L46 65 L38 71 L30 66 L20 70Z', '#e5483a', '#8a1f35', 4);
    form(g, 'M20 43 Q6 50 9 62 Q14 66 19 61 Q18 54 26 50Z', '#4fa3a8', '#25586f', 3); form(g, 'M50 43 Q62 46 64 54 Q61 61 55 58 Q53 53 45 50Z', '#4fa3a8', '#25586f', 3);
    form(g, 'M16 24 Q8 8 18 2 Q18 12 26 13 Q28 2 36 0 Q40 6 44 12 Q52 10 54 1 Q62 10 53 25Z', '#ff7a3c', '#c4322c', 3); form(g, ell(35, 27, 18, 15.500), '#5cb4b4', '#2b6478', 5); form(g, 'M22 16 L17 5 L29 13Z M47 15 L54 5 L41 12Z', '#f6e8c4', '#b99b77', 1, 1.800);
    line(g, 'M25 22 L33 25 M49 21 L41 25', INK, 3.200); dot(g, 30, 28, 3.300, 3.300, '#ffe36e'); dot(g, 44, 28, 3.300, 3.300, '#ffe36e'); dot(g, 31, 28, 1.300, 2.200, INK); dot(g, 45, 28, 1.300, 2.200, INK); form(g, 'M27 34 Q37 40 47 34 Q44 41 37 41 Q30 41 27 34Z', '#4a1220', '#4a1220', 0, 1.600); g.fillStyle = '#fff3d6'; g.fill(new Path2D('M29 37 l2 -6 l3 6Z M41 37 l3 -6 l2 6Z'));
  });

  // ---------- 두목 ----------
  S.yama = mk(150, 156, g => {
    form(g, 'M46 66 Q75 52 104 66 L128 142 Q75 160 22 142Z', '#c4362b', '#6d1a30', 13, 3); line(g, 'M26 136 Q75 153 124 136', '#ffd968', 5); form(g, 'M62 62 L88 62 L94 148 L56 148Z', '#3a2d49', '#1c1428', 6, 2.400); line(g, 'M66 66 L62 146 M84 66 L88 146', '#ffd968', 2);
    for (const y of [92, 116]) { form(g, ell(75, y, 8.500, 8.500), '#ffd968', '#c08033', 3, 2); line(g, `M75 ${y - 4} l0 8 M71 ${y} l8 0`, '#8a1f35', 2); }
    form(g, 'M48 66 Q18 78 12 112 Q26 124 40 114 Q42 96 56 84Z', '#d8432e', '#7a1c30', 7, 2.600); form(g, 'M102 66 Q130 76 138 104 Q126 118 110 110 Q106 94 94 84Z', '#c4362b', '#6d1a30', 7, 2.600);
    line(g, 'M124 112 L132 46', INK, 11); line(g, 'M124 112 L132 46', '#f6e8c4', 6.500); form(g, ell(126, 98, 8, 7), '#d98a6c', '#8f4a4a', 3); form(g, ell(22, 116, 8, 7), '#d98a6c', '#8f4a4a', 3);
    form(g, ell(75, 44, 28, 25), '#e59a78', '#9a4a4c', 7, 2.800); form(g, 'M49 50 Q52 62 62 60 Q75 54 88 60 Q98 62 101 50 Q106 78 90 88 L82 78 L75 98 L67 78 L59 88 Q44 76 49 50Z', '#33283f', '#15101c', 4, 2.400);
    form(g, 'M64 62 Q75 58 86 62 Q82 70 75 70 Q67 70 64 62Z', '#fff3d6', '#dcc2b0', 1, 2); line(g, 'M70 60 L70 69 M75 60 L75 70 M80 60 L80 69', INK, 1.400);
    line(g, 'M54 35 L69 41 M96 35 L81 41', INK, 5.500); dot(g, 63, 46, 5.500, 5, '#fff6c9'); dot(g, 87, 46, 5.500, 5, '#fff6c9'); dot(g, 64, 46, 2.200, 3.300, '#c4243b'); dot(g, 88, 46, 2.200, 3.300, '#c4243b');
    form(g, 'M46 32 L48 14 L102 14 L104 32 Q75 24 46 32Z', '#3a2d49', '#1c1428', 6, 2.600); line(g, 'M48 28 Q75 20 102 28', '#ffd968', 3.400); form(g, 'M36 8 L114 8 L108 17 L42 17Z', '#4a3a5d', '#211830', 4, 2.600); form(g, ell(75, 21, 5.500, 5.500), '#ff5d47', '#a31f35', 2, 1.900);
    for (const x of [42, 50, 100, 108]) for (let i = 0; i < 4; i++) dot(g, x, 21 + i * 5, 2, 2, i % 2 ? '#ffd968' : '#e5483a');
  });
  S.dokkaebi = mk(140, 140, g => {
    line(g, 'M112 96 L122 24', INK, 24); line(g, 'M112 96 L122 24', '#7d5233', 18); line(g, 'M108 90 L117 26', '#a87345', 6);
    for (const [x, y] of [[113, 32], [128, 40], [110, 52], [125, 60], [112, 72]]) dot(g, x, y, 3.4, 3.4, '#e9dcc0');
    form(g, 'M44 108 L40 132 L62 132 L64 112Z', '#b8462f', '#7a2530', 5); form(g, 'M76 112 L78 132 L100 132 L94 106Z', '#b8462f', '#7a2530', 5);
    form(g, 'M36 62 Q68 46 100 62 Q112 90 98 114 Q68 124 40 114 Q26 90 36 62Z', '#d65a38', '#8a2c33', 11);
    form(g, 'M36 98 Q68 110 102 98 L102 118 L90 112 L80 122 L68 114 L56 122 L48 112 L35 118Z', '#e5a53d', '#a8682c', 5);
    line(g, 'M48 105 L52 113 M66 108 L66 114 M84 108 L82 115', INK, 4);
    form(g, 'M36 64 Q14 74 16 100 Q22 110 32 104 Q32 88 44 80Z', '#d65a38', '#8a2c33', 5); form(g, 'M98 62 Q124 70 122 94 Q114 104 104 98 Q104 84 92 78Z', '#c04c34', '#7a2530', 5);
    form(g, ell(68, 44, 30, 27), '#e4683f', '#9a3436', 7);
    form(g, 'M60 20 L70 0 L78 20Z', '#f6e8c4', '#b99b77', 4);
    form(g, 'M39 40 Q36 16 60 17 L55 27 L69 20 L70 28 L82 18 Q101 20 97 42 Q88 28 68 30 Q48 28 39 40Z', '#33283f', '#1a1322', 3);
    line(g, 'M51 37 L64 42 M90 36 L76 42', INK, 4); dot(g, 59, 46, 5, 5, '#fff3b8'); dot(g, 81, 46, 5, 5, '#fff3b8'); dot(g, 60, 46, 2, 3, INK); dot(g, 82, 46, 2, 3, INK);
    form(g, 'M50 56 Q70 68 90 56 Q84 71 70 71 Q56 71 50 56Z', '#4a1220', '#4a1220', 0); g.fillStyle = '#fff3d6'; g.fill(new Path2D('M54 59 l4 -9 l4 11Z M80 61 l4 -11 l4 9Z'));
  });
  S.fox = mk(150, 130, g => {
    for (let i = 0; i < 9; i++) {
      g.save(); g.translate(56, 92); g.rotate(-1.75 + i * .25);
      form(g, 'M-5 0 Q-22 -34 -8 -66 Q0 -82 6 -66 Q18 -34 5 0Z', '#f1e8e4', '#b68fa5', 6); form(g, 'M-10 -58 Q-4 -84 4 -76 Q10 -66 8 -55 Q0 -62 -10 -58Z', '#ef7b52', '#b8425a', 3, 1.6);
      g.restore();
    }
    form(g, 'M44 78 Q66 62 92 76 L100 122 L88 122 L84 104 L64 106 L60 122 L46 122Z', '#fff5ea', '#c9a7b4', 7);
    form(g, 'M74 52 L72 24 L88 40 L104 38 L122 24 L118 54 Q122 70 98 82 Q74 72 74 52Z', '#fff5ea', '#d0adb8', 6);
    form(g, 'M76 40 L75 29 L84 38Z', '#ef7b52', '#b8425a', 1, 1.2); form(g, 'M110 39 L119 29 L117 42Z', '#ef7b52', '#b8425a', 1, 1.2);
    line(g, 'M82 55 Q87 51 92 57 M104 57 Q109 51 114 55', '#c9243b', 3.6); dot(g, 98, 70, 3.4, 2.6, INK); dot(g, 98, 46, 2.5, 4, '#c9243b');
  });
  S.reaper = mk(110, 134, g => {
    g.save(); g.scale(1.7, 1.7);
    human(g, {
      robe: ['#38304a', '#191423'], sleeve: ['#463c5c', '#1f192b'], collar: '#cfc6de', skin: ['#e4e0ea', '#9f97b4'], hair: 0, eyes: 0, sash: '#6d5f8c',
      front(g) {
        dot(g, 29, 28, 4, 4.4, '#231a2e'); dot(g, 41, 28, 4, 4.4, '#231a2e'); dot(g, 30, 28, 1.6, 2, '#8df0ff'); dot(g, 42, 28, 1.6, 2, '#8df0ff'); line(g, 'M31 36 L40 36', '#5b1d33', 2);
        form(g, 'M1 18 Q32 6 63 18 Q56 24 32 22 Q8 24 1 18Z', '#241c30', '#0e0a14', 2); form(g, 'M22 16 L25 1 Q32 -1 39 1 L42 16 Q32 19 22 16Z', '#352b45', '#17111f', 3);
      }
    });
    g.restore();
  });
  S.imugi = mk(130, 116, g => {
    line(g, 'M40 34 Q26 18 10 18 M34 26 Q28 14 32 6', INK, 9); line(g, 'M40 34 Q26 18 10 18 M34 26 Q28 14 32 6', '#e9d3a0', 5);
    form(g, 'M14 58 Q16 26 50 26 Q80 24 98 44 Q124 48 124 64 Q122 78 96 82 Q70 100 42 92 Q14 86 14 58Z', '#3fa08a', '#1c5264', 9, 2.8);
    form(g, 'M70 74 Q98 80 122 68 Q116 88 90 92 Q72 92 62 82Z', '#e8d9a4', '#a38a68', 4); g.fillStyle = '#fff8e2'; g.fill(new Path2D('M82 75 l4 10 l5 -9Z M102 74 l3 10 l6 -11Z'));
    form(g, ell(70, 48, 11, 9), '#ffd64a', '#e2762c', 2); dot(g, 73, 48, 2.6, 7, INK); line(g, 'M56 36 L84 40', INK, 5); dot(g, 116, 56, 2.4, 2, INK);
    line(g, 'M108 70 Q120 88 108 104 M96 78 Q100 98 86 110', '#f0c04f', 2.6);
    form(g, 'M20 44 Q2 44 4 62 Q0 74 14 80 Q26 74 26 58Z', '#d8432e', '#8f2230', 4);
    line(g, 'M34 54 q6 6 12 0 M34 68 q6 6 12 0 M50 66 q6 6 12 0', '#1c5264', 2.2);
  });
  S.dragon = mk(130, 116, g => {      // 여의주가 부르는 청룡
    line(g, 'M40 34 Q26 18 10 18 M34 26 Q28 14 32 6', INK, 9); line(g, 'M40 34 Q26 18 10 18 M34 26 Q28 14 32 6', '#ffe9a8', 5);
    form(g, 'M30 40 Q4 34 2 50 Q14 50 12 58 Q-2 62 4 76 Q14 72 16 80 Q10 90 22 94 Q36 88 40 70Z', '#eafcff', '#7cc4e8', 4);
    form(g, 'M18 58 Q20 28 50 27 Q80 24 98 44 Q124 48 124 64 Q122 78 96 82 Q70 98 42 90 Q18 84 18 58Z', '#3f9fe0', '#1d3f9a', 9, 2.8);
    form(g, 'M70 74 Q98 80 122 68 Q116 88 90 92 Q72 92 62 82Z', '#fff1c4', '#c79a55', 4); g.fillStyle = '#fff'; g.fill(new Path2D('M82 75 l4 10 l5 -9Z M102 74 l3 10 l6 -11Z'));
    form(g, ell(70, 48, 11, 9), '#fff7c0', '#ffb52e', 2); dot(g, 73, 48, 2.6, 7, INK); line(g, 'M56 36 L84 40', INK, 5); dot(g, 116, 56, 2.4, 2, INK);
    line(g, 'M108 70 Q122 88 108 106 M96 78 Q100 98 84 112', '#ffd968', 3); line(g, 'M36 54 q6 6 12 0 M36 68 q6 6 12 0 M52 66 q6 6 12 0', '#1d3f9a', 2.2);
  });
  S.dseg = mk(70, 70, g => {
    form(g, 'M20 13 L35 0 L50 13Z', '#eafcff', '#7cc4e8', 3); form(g, ell(35, 37, 27, 26), '#3f9fe0', '#1d3f9a', 8, 2.8);
    form(g, 'M15 50 Q35 40 55 50 Q48 63 35 63 Q22 63 15 50Z', '#fff1c4', '#c79a55', 4, 1.6); line(g, 'M20 28 q6 7 12 0 M36 28 q6 7 12 0 M28 38 q6 7 12 0', '#1d3f9a', 2.4);
  });
  S.moonfall = mk(120, 120, g => { form(g, ell(60, 60, 56, 56), '#fff6cf', '#e8b95c', 12, 3); for (const [x, y, r] of [[40, 38, 11], [78, 52, 15], [48, 80, 13], [84, 86, 7], [26, 62, 6]]) form(g, ell(x, y, r, r * .9), '#ead49a', '#c79a4a', 3, 1.4, '#c79a4a'); });
  S.seg = mk(70, 70, g => {
    form(g, 'M22 12 L35 1 L48 12Z', '#d8432e', '#8f2230', 3); form(g, ell(35, 37, 29, 28), '#3fa08a', '#1c5264', 8, 2.8);
    form(g, 'M14 50 Q35 40 56 50 Q48 65 35 65 Q22 65 14 50Z', '#e8d9a4', '#a38a68', 4, 1.6);
    line(g, 'M20 28 q6 7 12 0 M36 28 q6 7 12 0 M28 38 q6 7 12 0', '#1c5264', 2.4);
  });

  // ---------- 빛 ----------
  S.rays = mk(200, 200, g => { g.translate(100, 100); const q = g.createRadialGradient(0, 0, 6, 0, 0, 98); q.addColorStop(0, 'rgba(255,252,232,.95)'); q.addColorStop(.35, 'rgba(255,224,140,.55)'); q.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = q; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, w = i % 2 ? .07 : .13, R = i % 2 ? 72 : 98; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - w) * R, Math.sin(a - w) * R); g.lineTo(Math.cos(a + w) * R, Math.sin(a + w) * R); g.fill(); } }, 2);
  S.flare = mk(200, 40, g => { g.translate(100, 20); g.scale(1, .1); const q = g.createRadialGradient(0, 0, 0, 0, 0, 100); q.addColorStop(0, '#fff'); q.addColorStop(.3, 'rgba(255,246,214,.9)'); q.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = q; g.fill(ell(0, 0, 100, 100)); }, 2);
  S.beam = mk(44, 130, g => { for (const [w, a] of [[40, .16], [24, .24], [9, .5]]) { const q = g.createLinearGradient(0, 0, 0, 130); q.addColorStop(0, 'rgba(255,236,170,0)'); q.addColorStop(1, `rgba(255,240,190,${a})`); g.fillStyle = q; g.fillRect(22 - w / 2, 0, w, 130); } }, 2);

  // ---------- 물건 ----------
  S.pot = mk(44, 46, g => {
    form(g, 'M9 15 Q2 28 11 42 Q22 46 33 42 Q42 28 35 15Z', '#9a5a3a', '#54283a', 6); form(g, 'M7 14 Q22 4 37 14 Q30 19 22 19 Q14 19 7 14Z', '#b8734a', '#73394a', 3);
    line(g, 'M10 27 Q22 32 35 27', '#5e3140', 1.8); line(g, 'M12 21 Q9 28 12 35', '#d99c6c', 2.4);
  });
  S.chest = mk(60, 50, g => {
    form(g, 'M6 22 L54 22 L52 46 L8 46Z', '#a3342e', '#651f33', 6); form(g, 'M5 22 Q8 6 30 6 Q52 6 55 22Z', '#c9443b', '#7f2636', 5);
    line(g, 'M16 9 L16 45 M44 9 L44 45', '#f0c04f', 4); form(g, ell(30, 25, 7, 7), '#ffd968', '#c08a35', 2); line(g, 'M30 24 L30 28', INK, 2.4);
  });
  const post = (body, shade, hat, brow) => mk(46, 92, g => {
    form(g, 'M10 30 Q9 16 23 15 Q37 16 36 30 L35 88 Q23 92 11 88Z', body, shade, 5);
    hat(g);
    for (const x of [16, 30]) { form(g, ell(x, 34, 6, 6.500), '#fffdf0', '#d8c6b0', 1, 2); dot(g, x + (x < 23 ? 1 : -1), 35, 2.600, 3, INK); }
    line(g, brow, INK, 4); form(g, 'M20 36 Q17 47 23 48 Q29 47 26 36Z', '#d98a5a', '#9a5236', 2, 1.800);
    form(g, 'M11 51 Q23 47 35 51 Q34 61 23 61 Q12 61 11 51Z', '#7a1c30', '#4a1020', 1, 2); g.fillStyle = '#fffdf0'; for (let i = 0; i < 5; i++) g.fillRect(13.500 + i * 4.200, 51, 3.200, 4); form(g, 'M14 57 L16.500 51 L19 57Z M27 57 L29.500 51 L32 57Z', '#fffdf0', '#d8c6b0', 0, 1);
    form(g, 'M17 66 L29 66 L29 87 L17 87Z', '#f7e8c4', '#cfae84', 2, 1.700); line(g, 'M19.500 70 H26.500 M23 68 V73 L20 76 M23 73 L26 76 M20 80 H26 M23 78 V85', '#2a1a28', 1.500);
  });
  S.totem = post('#c9824c', '#7d4632', g => { form(g, 'M6 21 Q23 11 40 21 L38 25 Q23 18 8 25Z', '#4d4560', '#1f192b', 2, 2); form(g, 'M13 18 L15 4 Q23 0 31 4 L33 18 Q23 13 13 18Z', '#5d5474', '#2a2339', 3, 2.200); }, 'M9 28 L20 31 M37 28 L26 31');
  S.totem2 = post('#d8925c', '#8a4e3a', g => { form(g, 'M9 26 Q8 8 23 8 Q38 8 37 26 Q23 15 9 26Z', '#3f3450', '#1c1526', 3, 2.200); form(g, ell(23, 7, 8, 5), '#3f3450', '#1c1526', 2, 2); line(g, 'M12 7 H34', '#ffd968', 2.600); dot(g, 14, 45, 3, 2.400, '#e5604c'); dot(g, 32, 45, 3, 2.400, '#e5604c'); }, 'M10 29 Q15 25 20 29 M36 29 Q31 25 26 29');
  S.star = mk(26, 26, g => form(g, 'M13 1 L16.500 9 L25 10 L18.500 15.500 L20.500 24 L13 19.500 L5.500 24 L7.500 15.500 L1 10 L9.500 9Z', '#fff6c4', '#ffc95a', 2, 1.800));
  S.kite = mk(50, 62, g => { form(g, 'M5 5 Q25 1 45 5 L43 57 L7 57Z', '#fffaf0', '#d3c3c0', 3, 2.200); form(g, 'M6 6 Q25 2 44 6 L43.500 17 L6.500 17Z', '#e5483a', '#a82a3a', 2, 1.600); form(g, 'M7 46 L43.300 46 L43 57 L7 57Z', '#4d86c6', '#2a4b85', 2, 1.600); form(g, ell(25, 31, 9, 9), '#ffd968', '#d99a3c', 2, 2); form(g, ell(25, 31, 4.500, 4.500), '#5a4a64', '#2a2038', 0, 1.400); line(g, 'M7 6 L43 56 M43 6 L7 56', 'rgba(90,60,50,.35)', 1.200); });
  S.ray = mk(66, 76, g => { line(g, 'M33 44 Q26 58 36 66 Q38 70 34 75', INK, 6); line(g, 'M33 44 Q26 58 36 66 Q38 70 34 75', '#e5483a', 3); form(g, 'M33 2 L63 28 Q48 32 33 48 Q18 32 3 28Z', '#8f7be8', '#4b3a96', 5, 2.400); form(g, 'M33 7 L43 19 L33 36 L23 19Z', '#ffd968', '#d99a3c', 3, 1.600); dot(g, 27, 18, 2.400, 3, INK); dot(g, 39, 18, 2.400, 3, INK); line(g, 'M10 27 L22 24 M56 27 L44 24', '#d9d0ff', 2.200); });
  S.jar = mk(44, 50, g => { form(g, 'M12 13 Q1 26 10 43 Q22 50 34 43 Q43 26 32 13Z', '#7a5a86', '#3a2648', 6); form(g, 'M10 12 Q22 6 34 12 Q32 18 22 18 Q12 18 10 12Z', '#9a78a8', '#4d3560', 2, 2); form(g, 'M17 22 L27 22 L27 39 L17 39Z', '#ffe07a', '#e0a63f', 1, 1.600); line(g, 'M22 24 V36 M19 27 H25 M19 32 L25 35', '#c9243b', 1.700); line(g, 'M11 22 Q7 30 11 37', '#c4a6d2', 2.200); });
  S.top = mk(34, 38, g => { line(g, 'M17 4 L17 12', INK, 6); line(g, 'M17 4 L17 12', '#c98f56', 3); form(g, 'M4 14 Q17 7 30 14 Q29 25 17 36 Q5 25 4 14Z', '#d8432e', '#8f2230', 4); form(g, ell(17, 14, 13, 5), '#ffd968', '#c08a35', 2, 2); line(g, 'M8 23 Q17 28 26 23', '#ffe9b0', 2.6); });
  S.tal = mk(40, 48, g => { form(g, 'M5 14 Q6 3 20 3 Q34 3 35 14 Q37 32 28 41 Q20 48 12 41 Q3 32 5 14Z', '#e0503a', '#8f2230', 5); form(g, 'M6 12 Q20 -2 34 12 Q20 8 6 12Z', '#3c3050', '#1c1428', 2, 1.8); for (const x of [13, 27]) { dot(g, x, 19, 5, 4, '#fff3d6'); dot(g, x, 19.500, 2.300, 2.500, INK); } line(g, 'M8 14 Q13 10 18 14 M22 14 Q27 10 32 14', INK, 2.600); form(g, 'M17 20 L23 20 L25 29 Q20 32 15 29Z', '#f07a58', '#a3342e', 2, 1.700); form(g, 'M11 34 Q20 31 29 34 Q26 42 20 42 Q14 42 11 34Z', '#fff3d6', '#cdb5a8', 1, 1.900); for (const [x, y] of [[8, 27], [32, 27], [20, 11]]) dot(g, x, y, 2, 2, '#ffd968'); });
  S.spear = mk(72, 26, g => { line(g, 'M3 13 L48 13', INK, 7); line(g, 'M3 13 L48 13', '#c98f56', 3.600); form(g, 'M44 10 L52 10 L50 3 L70 13 L50 23 L52 16 L44 16Z', '#eef4f8', '#8fa6bd', 2, 2); line(g, 'M38 9 L38 17 M42 9 L42 17', '#e5483a', 2.600); });
  S.netb = mk(34, 34, g => { form(g, ell(17, 17, 13, 12), '#d9c49a', '#9a7f55', 4); line(g, 'M7 11 L25 27 M12 6 L29 21 M5 19 L16 29 M27 11 L9 27 M22 6 L5 21 M29 18 L18 29', '#6b5233', 1.6); });
  const gem = (a, b, c) => mk(20, 20, g => { form(g, 'M10 2 L17 9 L10 18 L3 9Z', a, b, 3, 1.6, '#1a1430'); line(g, 'M7 8 L10 5', c, 1.8); });
  S.gem1 = gem('#7be3dc', '#2f87a8', '#fff'); S.gem2 = gem('#ffd968', '#d07a2c', '#fff'); S.gem3 = gem('#ff7d92', '#b0285e', '#fff');
  S.coin = mk(22, 22, g => { form(g, ell(11, 11, 9), '#f2c65a', '#b57a2f', 2.5, 1.8); g.fillStyle = INK; g.fillRect(8, 8, 6, 6); });
  S.talis = mk(16, 28, g => { form(g, 'M2 2 L14 2 L14 26 L2 26Z', '#ffe07a', '#e0a63f', 2, 1.4); line(g, 'M8 5 L8 23 M4.5 9 L11.500 9 M5 14 L11 18 M11 14 L5 18', '#c9243b', 1.7); });
  S.bell = mk(30, 32, g => { form(g, 'M4 24 Q5 5 15 4 Q25 5 26 24Z', '#ffd968', '#b57a2f', 4, 1.8); line(g, 'M3 24 L27 24', INK, 4.4); line(g, 'M4 24 L26 24', '#f2c65a', 2); dot(g, 15, 28, 3, 3, '#d8432e'); });
  S.bean = mk(14, 14, g => { form(g, ell(7, 7, 5, 4.200, .5), '#d8432e', '#7a1c30', 2, 1.3); dot(g, 5.500, 5.500, 1.3, 1, '#ffc9a8'); });
  S.fan = mk(52, 46, g => {
    form(g, 'M26 42 L3 18 Q26 -8 49 18Z', '#f8efd8', '#c6a79a', 5, 2); form(g, 'M10 25 Q26 6 42 25 L49 18 Q26 -8 3 18Z', '#3d8fb0', '#2a5a88', 3, 1.6);
    line(g, 'M26 40 L11 13 M26 40 L21 7 M26 40 L31 7 M26 40 L41 13', '#6a4a4a', 1.4); dot(g, 26, 40, 3, 3, '#d8432e');
  });
  S.arrow = mk(56, 16, g => { line(g, 'M6 8 L44 8', INK, 5); line(g, 'M6 8 L44 8', '#c98f56', 2.400); form(g, 'M40 2 L54 8 L40 14 L43 8Z', '#eef4f8', '#8fa6bd', 2, 1.600); form(g, 'M2 2 L13 8 L2 14 L7 8Z', '#e5483a', '#99223a', 1, 1.400); });
  S.gourd = mk(28, 28, g => { form(g, ell(14, 15, 11, 10), '#d8a552', '#8e5a31', 3, 2); form(g, ell(14, 10, 9.500, 4.500), '#ffffff', '#ccd6e4', 2, 1.800); });
  const cat = (C, D, E, F, G1, G2) => mk(124, 76, g => {
    line(g, 'M20 38 Q2 34 6 14', INK, 11); line(g, 'M20 38 Q2 34 6 14', C, 6.500); line(g, 'M9 28 L4 27 M7 19 L3 20', INK, 3);
    for (const d of ['M26 46 Q14 58 8 66 L20 68 Q32 60 38 52Z', 'M78 48 Q96 58 106 68 L94 72 Q78 64 68 54Z']) form(g, d, E, F, 4, 2.400);
    form(g, 'M16 38 Q22 22 46 24 Q70 18 90 26 Q98 40 86 52 Q60 60 34 56 Q14 54 16 38Z', C, D, 8, 2.600); form(g, 'M34 53 Q58 59 82 52 Q62 47 34 53Z', '#fff3da', '#dcbfae', 2, 0);
    for (const d of ['M34 24 Q38 34 33 42', 'M47 23 Q52 34 46 45', 'M61 21 Q66 32 60 44', 'M24 33 Q28 40 24 47']) line(g, d, INK, 4);
    for (const d of ['M34 50 Q26 64 26 72 L38 72 Q44 62 48 54Z', 'M72 50 Q86 60 88 72 L76 73 Q66 64 62 55Z']) form(g, d, C, D, 4, 2.400);
    form(g, ell(82, 13, 6, 6), C, D, 2, 2.200); form(g, ell(105, 12, 6, 6), C, D, 2, 2.200); form(g, 'M74 28 Q74 10 95 10 Q115 11 115 28 Q115 46 96 48 Q75 47 74 28Z', G1, G2, 5, 2.600);
    form(g, 'M86 34 Q98 27 114 33 Q114 47 98 48 Q86 46 86 34Z', '#fff6e2', '#dcc2b0', 3, 1.600); line(g, 'M89 13 L103 13 M91 17.500 L101 17.500 M96 11 L96 21', INK, 2.600);
    line(g, 'M83 22 L92 25.500 M110 22 L103 25.500', INK, 3); dot(g, 89, 28, 3, 3.400, C === '#fbfdff' ? '#7fe0ff' : '#ffe36e'); dot(g, 106, 28, 3, 3.400, C === '#fbfdff' ? '#7fe0ff' : '#ffe36e'); dot(g, 90, 28, 1.400, 2.800, INK); dot(g, 107, 28, 1.400, 2.800, INK); form(g, ell(101, 33.500, 4, 2.600), '#e5647a', '#99223a', 1, 1.500);
    form(g, 'M90 38 Q101 43 112 37 Q109 47 100 47 Q92 46 90 38Z', '#7d2236', '#7d2236', 0, 1.700); g.fillStyle = '#fff'; g.fill(new Path2D('M92.500 39 l2.500 5 l2.500 -4Z M105 40 l2 4 l3 -5.500Z'));
  });
  S.tiger = cat('#f7ab50', '#bf5f38', '#d8813a', '#9a4a34', '#f9b45c', '#c8693c'); S.baekho = cat('#fbfdff', '#a9b9d8', '#cfdaee', '#7f8fb4', '#ffffff', '#b4c3de');
  const hen = (b, w, c, tail) => mk(56, 56, g => {
    tail.forEach((t, i) => { const d = `M16 34 Q${6 - i * 2} ${26 - i * 6} ${10 + i * 5} ${15 - i * 4}`; line(g, d, INK, 8); line(g, d, t, 4.500); });
    line(g, 'M25 46 L24 53 L29 53 M33 46 L33 53 L38 53', INK, 4); line(g, 'M25 46 L24 53 L28 53 M33 46 L33 53 L37 53', '#f2a83c', 2);
    form(g, 'M12 31 Q18 26 27 29 Q31 18 38 16 Q47 17 46 27 Q47 48 29 48 Q13 47 12 31Z', b[0], b[1], 5, 2.300); form(g, 'M18 33 Q27 30 34 36 Q29 45 21 42 Q17 39 18 33Z', w[0], w[1], 3, 1.900);
    form(g, 'M32 17 Q29 8 35 11 Q37 4 41 10 Q47 7 45 17 Q39 14 32 17Z', c[0], c[1], 2, 1.900); form(g, 'M45 22 L54 25.500 L45 28Z', '#ffc24a', '#d9822c', 1, 1.700); form(g, ell(44, 31, 2.600, 4), c[0], c[1], 1, 1.500); dot(g, 41, 22, 2.200, 2.900, INK); dot(g, 41.600, 21.200, .8, 1, '#fff');
  });
  S.hen = hen(['#fff6e4', '#d8bfae'], ['#e59a4c', '#a8562f'], ['#e5483a', '#99223a'], ['#2f7a6b', '#35508c', '#e5483a']); S.phoenix = hen(['#ffb14a', '#e0503a'], ['#ffe27a', '#f0913c'], ['#ff5d6c', '#a8224a'], ['#ffd968', '#ff7a4c', '#e5486a']);
  S.orb = mk(24, 24, g => { const r = g.createRadialGradient(12, 12, 1, 12, 12, 11); r.addColorStop(0, '#fff'); r.addColorStop(.35, '#ff9db0'); r.addColorStop(.7, '#e0315c'); r.addColorStop(1, '#e0315c00'); g.fillStyle = r; g.fillRect(0, 0, 24, 24); });
  for (const [n, col] of [['glow', '255,214,140'], ['glowB', '110,225,240'], ['glowR', '255,96,80'], ['glowW', '255,255,255'], ['glowP', '190,130,255']])
    S[n] = mk(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, `rgba(${col},.9)`); r.addColorStop(.3, `rgba(${col},.35)`); r.addColorStop(1, `rgba(${col},0)`); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }, 2);
  S.shadow = mk(40, 16, g => { g.fillStyle = 'rgba(12,8,24,.42)'; g.fill(ell(20, 8, 19, 7)); }, 2);

  // ---------- 풍경 ----------
  S.pine = mk(150, 190, g => {
    form(g, 'M68 184 Q80 140 66 112 Q60 88 78 60 L86 64 Q74 92 82 112 Q96 146 90 184Z', '#6d4350', '#3a2438', 6);
    line(g, 'M74 116 Q52 108 38 92 M80 98 Q104 92 116 76', '#3a2438', 7);
    for (const [x, y, a, b] of [[36, 88, 34, 16], [114, 72, 33, 16], [78, 42, 44, 22], [66, 24, 28, 14]]) {
      form(g, `M${x - a} ${y + 5} Q${x - a} ${y - b} ${x - a * .3} ${y - b * .8} Q${x} ${y - b * 1.5} ${x + a * .4} ${y - b * .8} Q${x + a} ${y - b} ${x + a} ${y + 5} Q${x} ${y + b} ${x - a} ${y + 5}Z`, '#2f6f63', '#173a47', 7, 2.4, '#0f1c28');
      line(g, `M${x - a * .6} ${y - 1} q6 -7 12 0 M${x - 4} ${y - 5} q6 -7 12 0`, '#62a383', 2);
    }
  }, 2);
  S.grave = mk(110, 66, g => { form(g, 'M4 60 Q10 10 55 8 Q100 10 106 60 Q55 68 4 60Z', '#4b7564', '#28444c', 11, 2.4, '#14202b'); line(g, 'M24 34 l3 -8 l3 8 M50 22 l3 -8 l3 8 M70 38 l3 -8 l3 8', '#83ad83', 2); form(g, 'M44 40 L66 40 L66 64 L44 64Z', '#a7a3b4', '#666079', 4); line(g, 'M55 45 L55 58', '#4b4560', 2.4); }, 2);
  S.totem = mk(54, 128, g => {
    form(g, 'M12 24 L42 24 L44 124 L10 124Z', '#a5673f', '#5e3140', 8); form(g, 'M6 24 Q27 2 48 24 Q27 31 6 24Z', '#3a2d49', '#1e1629', 4);
    dot(g, 19, 40, 7, 8, '#f6ecd6'); dot(g, 35, 40, 7, 8, '#f6ecd6'); dot(g, 20, 41, 3, 3.500, INK); dot(g, 34, 41, 3, 3.500, INK);
    form(g, 'M22 46 Q27 42 32 46 L35 58 Q27 62 19 58Z', '#c07c4c', '#73394a', 3, 1.8); form(g, 'M14 64 L40 64 L38 76 L16 76Z', '#7a1c30', '#7a1c30', 0, 1.8); line(g, 'M16 68 L38 68', '#f6ecd6', 4); line(g, 'M27 86 L27 114 M20 92 L34 92 M21 101 L33 101', '#2b1a28', 3);
  }, 2);
  S.lamp = mk(50, 92, g => {
    form(g, 'M8 84 L42 84 L46 91 L4 91Z', '#8f8ca2', '#545069', 3); form(g, 'M20 50 L30 50 L33 85 L17 85Z', '#a5a2b6', '#605b77', 4); form(g, 'M10 46 L40 46 L36 53 L14 53Z', '#a5a2b6', '#605b77', 3);
    form(g, 'M13 26 L37 26 L37 47 L13 47Z', '#8f8ca2', '#545069', 4); form(g, 'M19 30 L31 30 L31 44 L19 44Z', '#ffe59a', '#ff9d4a', 2, 1.8); form(g, 'M3 27 Q14 20 18 12 L32 12 Q36 20 47 27 Q25 32 3 27Z', '#b4b1c4', '#67627e', 4); form(g, ell(25, 8, 5, 5), '#b4b1c4', '#67627e', 2, 1.8);
  }, 2);
  S.beom = mk(104, 76, g => {              // 장산범: 희고 긴 털을 늘어뜨린 범
    line(g, 'M16 40 Q0 32 8 14', INK, 12); line(g, 'M16 40 Q0 32 8 14', '#e9e6f5', 7.5);
    for (const d of ['M24 46 L18 70 L31 71 L38 52Z', 'M62 48 L66 70 L79 71 L76 48Z']) form(g, d, '#c9c3de', '#8d86ab', 4, 2.4);
    form(g, 'M12 38 Q18 20 44 22 Q66 16 82 26 Q88 44 78 54 L74 62 L69 55 L63 65 L57 56 L50 67 L44 57 L37 66 L32 56 L25 63 L21 54 Q10 50 12 38Z', '#f8f6ff', '#b3acd0', 7, 2.6);
    for (const d of ['M32 28 Q35 38 31 47', 'M45 26 Q49 37 44 48', 'M58 26 Q62 36 57 47']) line(g, d, '#a79fc6', 2.6);
    form(g, 'M70 14 L72 3 L81 10Z', '#f8f6ff', '#b3acd0', 2, 2.2); form(g, 'M91 10 L99 4 L100 16Z', '#f8f6ff', '#b3acd0', 2, 2.2);
    form(g, 'M66 26 Q66 8 85 8 Q103 9 102 27 L99 42 L94 37 L89 47 L83 39 L77 46 L73 37 L67 40Z', '#fffdff', '#c0b9da', 5, 2.6);
    form(g, 'M77 30 Q88 25 99 30 Q97 41 88 41 Q79 40 77 30Z', '#7d2236', '#4a1226', 2, 1.7); g.fillStyle = '#fff'; g.fill(new Path2D('M80 30 l2.5 6 l2.5 -7Z M91 29 l2.5 6 l3 -6Z'));
    line(g, 'M73 17 L82 21 M99 17 L92 21', INK, 2.8); dot(g, 78, 23.5, 3.4, 3, '#ff5d47'); dot(g, 95, 23.5, 3.2, 3, '#ff5d47'); dot(g, 79, 23.5, 1.2, 2.4, INK); dot(g, 95.500, 23.5, 1.2, 2.4, INK); form(g, ell(89, 28, 3, 2), INK, INK, 0, 0);
  });
  S.bulga = mk(92, 76, g => {              // 불가사리: 쇠를 먹는 짐승. 코끼리 코, 곰의 몸, 쇠 비늘
    line(g, 'M12 40 Q2 40 4 28', INK, 8); line(g, 'M12 40 Q2 40 4 28', '#c08a35', 4.5);
    for (const d of ['M20 50 L18 72 L33 72 L36 54Z', 'M50 52 L50 72 L65 72 L66 50Z']) form(g, d, '#6d6a86', '#3c3956', 4, 2.4);
    form(g, 'M8 42 Q8 16 38 14 Q70 14 72 38 Q72 60 42 61 Q10 61 8 42Z', '#8d8aa8', '#4d496b', 8, 2.6);
    for (const [x, y] of [[20, 30], [33, 24], [46, 24], [26, 42], [40, 38], [18, 46], [34, 52], [50, 50]]) form(g, `M${x - 5} ${y - 3} Q${x} ${y - 7} ${x + 5} ${y - 3} Q${x + 4} ${y + 5} ${x} ${y + 6} Q${x - 4} ${y + 5} ${x - 5} ${y - 3}Z`, '#e0b255', '#9a6a2c', 2, 1.5);
    form(g, 'M50 18 Q48 6 58 8 Q64 10 62 20Z', '#8d8aa8', '#4d496b', 3, 2.2); form(g, 'M52 34 Q52 14 68 14 Q83 15 82 32 Q82 46 68 47 Q54 46 52 34Z', '#a3a0bd', '#5d5980', 5, 2.6);
    line(g, 'M78 32 Q90 34 86 48 Q84 54 78 52', INK, 11); line(g, 'M78 32 Q90 34 86 48 Q84 54 78 52', '#a3a0bd', 6.5); line(g, 'M66 43 Q72 52 80 45', INK, 6); line(g, 'M66 43 Q72 52 80 45', '#fff6e2', 3);
    line(g, 'M60 22 L68 25 M80 22 L75 25', INK, 2.8); dot(g, 66, 29, 3, 3.4, '#ffe36e'); dot(g, 77, 28, 2.6, 3.2, '#ffe36e'); dot(g, 67, 29, 1.2, 2.2, INK); dot(g, 77.5, 28, 1.2, 2.2, INK);
  });
  S.kid = mk(44, 56, g => {               // 길 잃은 아이 혼령: 단발머리에 색동저고리, 발은 없다
    form(g, 'M10 30 Q22 22 34 30 Q39 44 34 50 Q30 46 27 52 Q23 47 19 53 Q15 47 9 50 Q5 42 10 30Z', '#eaf4ff', '#9fb6dc', 4);
    form(g, 'M11 30 Q22 23 33 30 L34 39 L10 39Z', '#ffd9e4', '#d08aa8', 3, 1.8); line(g, 'M8 33 L4 40 M36 33 L40 40', INK, 7); line(g, 'M8 33 L4 40', '#8fd0c0', 4); line(g, 'M36 33 L40 40', '#ffd968', 4); line(g, 'M22 29 L20 38 M22 29 L25 37', '#d8432e', 2);
    form(g, ell(22, 18, 13, 12), '#fff3e6', '#cdb9d6', 3); form(g, 'M8 20 Q6 3 22 3 Q38 3 36 20 L33 21 Q33 12 29 12 L15 12 Q11 12 11 21Z', '#3a2c4e', '#201732', 3);
    dot(g, 17, 19, 1.7, 2.3, INK); dot(g, 27, 19, 1.7, 2.3, INK); dot(g, 14, 23, 2.4, 1.4, '#ffb3b3'); dot(g, 30, 23, 2.4, 1.4, '#ffb3b3'); line(g, 'M20 25 Q22 23.500 24 25', INK, 1.5);
  });
  S.altar = mk(120, 150, g => {            // 서낭당: 오색 천을 두른 신목과 돌무더기
    form(g, 'M52 136 Q56 96 46 66 L60 74 L66 50 L72 76 L88 62 Q74 96 78 136Z', '#8a5f45', '#4c3140', 7);
    for (const [x, y, a, b] of [[36, 48, 30, 22], [84, 46, 31, 23], [60, 28, 34, 24]]) form(g, ell(x, y, a, b), '#4f9a72', '#27574f', 8);
    line(g, 'M44 84 Q64 96 86 82', '#f3e6c4', 5); line(g, 'M44 84 Q64 96 86 82', '#c9ac7a', 1.6);
    ['#d8432e', '#ffd968', '#fff6e0', '#5fa8cc', '#4a3a70'].forEach((c, i) => { const x = 44 + i * 9.5, y = 87 + [0, 3, 4, 3, 0][i]; form(g, `M${x} ${y} L${x + 7} ${y} L${x + 8} ${y + 27} L${x + 4} ${y + 23} L${x - 1} ${y + 27}Z`, c, c, 0, 1.6); });
    for (const [x, y, a, b] of [[24, 138, 15, 8], [46, 141, 14, 7], [76, 141, 15, 7], [98, 138, 14, 8], [34, 128, 10, 6], [90, 128, 10, 6]]) form(g, ell(x, y, a, b), '#a7a3ba', '#5d5878', 4, 2);
  }, 2);
  S.cairn = mk(70, 70, g => { for (const [x, y, a, b] of [[35, 60, 32, 10], [34, 46, 25, 9], [37, 34, 19, 8], [34, 23, 13, 7], [36, 13, 8, 6]]) form(g, ell(x, y, a, b), '#9490a8', '#514c68', 5, 2); }, 2);
  S.reed = mk(60, 50, g => { for (let i = 0; i < 9; i++) { const x = 8 + i * 5.500, t = (i * 37 % 13) - 6; line(g, `M${x} 48 Q${x + t * .4} 28 ${x + t} ${12 + i * 7 % 11}`, i % 2 ? '#4f8272' : '#35605f', 2.4); if (i % 3 === 1) dot(g, x + t, 12 + i * 7 % 11, 2.4, 5, '#d7b98c'); } }, 2);

  const BB = (n, seed) => g => { for (let i = 0; i < n; i++) { const x = 18 + i * (84 / n), t = ((i * 29 + seed) % 11) - 5, top = 14 + (i * 41 + seed * 7) % 46; line(g, `M${x} 184 L${x + t} ${top}`, INK, 12); line(g, `M${x} 184 L${x + t} ${top}`, '#3f7a4c', 8); line(g, `M${x - 1.500} 184 L${x + t - 1.500} ${top}`, '#86b866', 3); for (let y = top + 22; y < 180; y += 27) { const u = x + t * (184 - y) / (184 - top); line(g, `M${u - 4.500} ${y} l9 0`, INK, 2); }
    for (const [dx, dy, r] of [[-20, 8, -.5], [18, 14, .5], [-13, -6, -.9], [15, -4, 1], [-22, 30, -.2], [21, 38, .3]]) { g.save(); g.translate(x + t + dx * .55, top + dy); g.rotate(r + (dx > 0 ? 0 : Math.PI)); form(g, 'M-6 0 Q6 -8 22 0 Q6 6 -6 0Z', i % 2 ? '#79b060' : '#5c9a58', '#2f6148', 2, 1.500, '#14281f'); g.restore(); } } };
  S.bamboo = mk(120, 190, BB(4, 3), 2); S.bamboo2 = mk(120, 190, BB(2, 8), 2);
  S.snowpine = mk(110, 160, g => { form(g, 'M48 156 L50 118 L62 118 L64 156Z', '#6d4a58', '#3a2a42', 4); for (const [y, a, h] of [[122, 48, 46], [88, 38, 42], [54, 27, 40]]) { form(g, `M${56 - a} ${y} Q${56 - a * .3} ${y - h * .5} 56 ${y - h} Q${56 + a * .3} ${y - h * .5} ${56 + a} ${y} Q${56 + a * .5} ${y + 9} ${56 + a * .2} ${y + 3} Q56 ${y + 11} ${56 - a * .3} ${y + 3} Q${56 - a * .6} ${y + 9} ${56 - a} ${y}Z`, '#3d7480', '#204a62', 7, 2.400, '#13243a'); form(g, `M${56 - a * .62} ${y - h * .22} Q${56 - a * .2} ${y - h * .6} 56 ${y - h} Q${56 + a * .2} ${y - h * .6} ${56 + a * .62} ${y - h * .22} Q${56 + a * .3} ${y - h * .08} ${56 + a * .14} ${y - h * .28} Q${56 - a * .1} ${y - h * .04} ${56 - a * .28} ${y - h * .26} Q${56 - a * .45} ${y - h * .1} ${56 - a * .62} ${y - h * .22}Z`, '#ffffff', '#bccfe8', 5, 1.600, '#5a7396'); } }, 2);
  S.ice = mk(90, 80, g => { form(g, 'M8 74 L16 34 L30 20 L40 50 L46 74Z', '#c9f0fa', '#6fa8d4', 6, 2.400, '#2a4470'); form(g, 'M34 74 L44 12 L58 4 L70 40 L74 74Z', '#dcf7ff', '#7db6de', 8, 2.400, '#2a4470'); form(g, 'M62 74 L72 44 L82 74Z', '#c9f0fa', '#6fa8d4', 4, 2.200, '#2a4470'); line(g, 'M52 14 L49 44 M24 34 L22 56', '#ffffff', 2.600); }, 2);
  S.snowman = mk(64, 84, g => { form(g, ell(32, 60, 25, 21), '#ffffff', '#b3c6e2', 7, 2.400, '#3a4a70'); form(g, ell(32, 30, 17, 16), '#ffffff', '#b3c6e2', 5, 2.400, '#3a4a70'); dot(g, 27, 28, 2.400, 3, INK); dot(g, 38, 28, 2.400, 3, INK); form(g, 'M32 32 L45 35 L32 37Z', '#f28a3c', '#b0432f', 1, 1.600); line(g, 'M18 43 Q32 50 46 43', '#d8432e', 5.500); form(g, 'M10 17 Q32 9 54 17 Q32 22 10 17Z', '#3c3549', '#15101c', 2); form(g, 'M22 15 L24 2 L40 2 L42 15 Q32 18 22 15Z', '#4a3f5b', '#211a2d', 3); }, 2);
  S.deadtree = mk(120, 150, g => { const d = 'M58 148 Q62 108 54 82 M55 92 Q34 78 24 44 M38 68 Q22 66 12 56 M56 84 Q64 52 58 18 M61 50 Q80 42 88 18 M58 98 Q82 86 104 62 M86 78 Q98 82 108 80'; line(g, d, '#160c18', 14); line(g, d, '#5d3a4c', 8.500); g.save(); g.translate(-1.500, -1); line(g, d, '#8a5a66', 2.600); g.restore(); form(g, 'M44 148 Q54 128 60 126 Q70 134 78 148Z', '#5d3a4c', '#38202f', 5); }, 2);
  S.lava = mk(130, 60, g => { form(g, 'M6 36 Q18 18 40 24 Q58 6 82 18 Q112 16 124 34 Q108 54 80 48 Q52 60 34 48 Q14 50 6 36Z', '#ff7a3c', '#c4322c', 7, 3, '#2a0f1c'); form(g, 'M28 36 Q48 26 66 30 Q88 24 102 34 Q80 42 62 40 Q44 44 28 36Z', '#ffd968', '#ff9a4a', 4, 0); }, 2);
  S.bones = mk(80, 56, g => { for (const [d] of [['M10 48 L44 36'], ['M40 50 L74 42']]) { line(g, d, INK, 10); line(g, d, '#e9dcc8', 6); } form(g, 'M18 30 Q16 8 38 7 Q60 8 58 30 L52 34 L52 42 L26 42 L25 34Z', '#f6ecd8', '#b7a2a6', 5); dot(g, 31, 25, 5, 6, INK); dot(g, 47, 25, 5, 6, INK); dot(g, 31, 26, 1.800, 2, '#ff6a4c'); dot(g, 47, 26, 1.800, 2, '#ff6a4c'); line(g, 'M39 32 L38 34 M32 38 L32 42 M38 38 L38 42 M44 38 L44 42', INK, 1.800); }, 2);
  S.brazier = mk(60, 96, g => { form(g, 'M18 92 L26 52 L34 52 L42 92 L35 92 L30 66 L25 92Z', '#6d5566', '#33222f', 4); form(g, 'M30 6 Q40 20 44 32 Q44 48 30 48 Q16 48 16 34 Q18 26 24 22 Q24 14 30 6Z', '#ff8a3c', '#d43c2c', 5, 2, '#4a1420'); form(g, 'M31 22 Q38 34 34 44 Q24 46 24 36 Q28 32 31 22Z', '#ffe27a', '#ffb14a', 2, 0); form(g, 'M8 42 L52 42 Q48 58 30 58 Q12 58 8 42Z', '#7d6273', '#3d2938', 5); }, 2);

  // ---------- 용궁 ----------
  S.jelly = mk(52, 64, g => {
    for (const d of ['M14 30 Q8 42 14 50 Q18 56 13 61', 'M22 32 Q18 44 23 52 Q26 58 22 62', 'M31 32 Q35 44 30 52 Q28 58 32 62', 'M39 30 Q45 42 39 50 Q35 56 41 61']) { line(g, d, '#3a2462', 5); line(g, d, '#d9a8ff', 2.6); }
    form(g, 'M5 32 Q4 5 26 4 Q48 5 47 32 Q42 38 37 32 Q32 39 26 33 Q20 39 15 32 Q10 38 5 32Z', '#c08af0', '#6a48b8', 6, 2.2, '#2c1a50'); dot(g, 18, 13, 5, 4, '#f0dcff');
    dot(g, 21, 24, 2.2, 3.2, INK); dot(g, 34, 24, 2.2, 3.2, INK); line(g, 'M25 29 Q28 31 30 29', INK, 1.6);
  });
  S.fish = mk(66, 34, g => {
    form(g, 'M14 17 L2 6 L6 17 L2 28Z', '#9fb9d8', '#5a749c', 2, 2); form(g, 'M22 9 Q32 1 42 8Z', '#8fa9cc', '#4f688f', 2, 1.8);
    form(g, 'M10 17 Q28 4 50 9 Q62 12 63 18 Q58 25 48 26 Q28 29 10 17Z', '#e8f2fb', '#8aa6c9', 4); line(g, 'M18 17 Q34 13 46 16', '#a9c0dc', 2); dot(g, 53, 15, 2.6, 3, '#ff6a5a'); dot(g, 53.6, 15, 1.1, 1.8, INK); line(g, 'M55 21 L62 20', INK, 1.8);
  });
  S.crab = mk(86, 66, g => {
    const L = 'M24 44 L10 50 L6 60 M28 48 L18 56 L17 63 M62 44 L76 50 L80 60 M58 48 L68 56 L69 63'; line(g, L, INK, 6); line(g, L, '#d9583a', 3);
    for (const f of [1, -1]) { g.save(); g.translate(43, 0); g.scale(f, 1); line(g, 'M20 34 L31 22', INK, 8); line(g, 'M20 34 L31 22', '#e5693f', 4.5); form(g, 'M25 20 Q22 6 35 4 L33 13 L41 7 Q45 19 34 25 Q27 26 25 20Z', '#f07a48', '#a8332f', 3); line(g, 'M8 26 L9 17', INK, 4); dot(g, 9, 15, 4.6, 5, INK); dot(g, 9, 15, 3.2, 3.6, '#fff8e6'); dot(g, 9.8, 15.5, 1.4, 2, INK); g.restore(); }
    form(g, 'M15 38 Q18 22 43 22 Q68 22 71 38 Q66 55 43 55 Q20 55 15 38Z', '#ec6a40', '#a02f33', 7); line(g, 'M34 40 Q43 47 53 40', INK, 2.4); g.fillStyle = '#fff3d6'; g.fill(new Path2D('M37 41.500 l2 5 l2.500 -3.500Z M46 43 l2.500 3.500 l2 -5Z')); for (const [x, y] of [[26, 33], [60, 33], [43, 29]]) dot(g, x, y, 2.6, 2, '#ffb48a');
  });
  S.turtle = mk(76, 84, g => {              // 자라 병사. 방패(S.shell)는 향한 쪽에 따로 그린다
    line(g, 'M62 80 L62 12', INK, 5.5); line(g, 'M62 80 L62 12', '#c98f56', 2.6); form(g, 'M62 1 L68 15 L62 20 L56 15Z', '#eef4f8', '#8fa6bd', 2, 2); line(g, 'M57 21 L52 28 M62 21 L62 29', '#e5483a', 3);
    form(g, 'M22 64 L20 80 L33 80 L33 66Z M42 66 L42 80 L54 80 L51 63Z', '#7fb56a', '#3f7050', 3); form(g, 'M14 50 Q12 32 36 31 Q60 32 58 52 Q56 70 36 71 Q16 70 14 50Z', '#4f7f5a', '#264a48', 7);
    form(g, 'M24 44 Q36 38 50 44 Q53 62 37 67 Q22 63 24 44Z', '#f0dfa4', '#b79a62', 4, 2); line(g, 'M25 52 H50 M27 60 H47 M37 42 V66', '#a5834e', 1.7);
    form(g, 'M50 46 Q60 45 65 52 Q64 58 58 57 Q54 53 48 54Z', '#8fc77a', '#4b7d55', 2); form(g, ell(37, 23, 15.5, 14), '#97cf80', '#4f8659', 4);
    form(g, 'M20 20 Q20 4 37 3 Q54 4 54 20 Q37 13 20 20Z', '#c4433a', '#7a2436', 4); line(g, 'M20 19 Q37 12 54 19', '#ffd968', 3); form(g, 'M34 5 L37 -2 L40 5Z', '#ffd968', '#c08a35', 1, 1.5);
    line(g, 'M27 20 L34 23 M48 20 L42 23', INK, 2.6); dot(g, 32, 26, 2.2, 2.8, INK); dot(g, 44, 26, 2.2, 2.8, INK); line(g, 'M33 32 Q39 30 45 32', INK, 2);
  });
  S.shell = mk(48, 54, g => { form(g, 'M24 3 Q43 6 45 27 Q43 48 24 51 Q5 48 3 27 Q5 6 24 3Z', '#8a6a3c', '#4a3428', 5, 2.8); form(g, 'M24 14 L34 20 L34 34 L24 40 L14 34 L14 20Z', '#c9a25a', '#8a6438', 3, 2); line(g, 'M24 14 V4 M34 20 L43 15 M34 34 L43 40 M24 40 V50 M14 34 L5 40 M14 20 L5 15', '#33231f', 2.4); line(g, 'M10 14 Q16 7 24 7', '#e9cf94', 2.4); });
  S.yongwang = mk(160, 166, g => {          // 용왕: 용의 얼굴에 익선관, 푸른 곤룡포
    line(g, 'M136 152 L142 34', INK, 8); line(g, 'M136 152 L142 34', '#e0b255', 4.5); form(g, ell(142, 24, 13, 13), '#aef0ff', '#3f8fd0', 4, 2.6); dot(g, 138, 19, 4, 3.5, '#ffffff');
    form(g, 'M50 76 Q78 60 106 76 L132 154 Q78 172 24 154Z', '#2f7fb8', '#173f78', 13, 3); line(g, 'M27 148 Q78 165 129 148', '#ffd968', 5); line(g, 'M38 138 q8 -12 16 0 q8 -12 16 0 q8 -12 16 0 q8 -12 16 0 q8 -12 16 0', '#9fe0f0', 3);
    form(g, ell(78, 112, 19, 18), '#ffd968', '#c08033', 4, 2.6); line(g, 'M68 116 Q66 102 78 102 Q90 102 88 112 Q86 120 78 117 Q74 112 80 110', '#8a4a2a', 3);
    form(g, 'M52 78 Q20 88 14 122 Q28 134 44 124 Q46 106 62 94Z', '#3f92c8', '#1c4c86', 7, 2.6); form(g, 'M104 76 Q136 84 146 108 Q134 122 118 116 Q112 100 96 92Z', '#2f7fb8', '#173f78', 7, 2.6); form(g, ell(137, 112, 8, 7), '#6cc9a0', '#2f7a6d', 3); form(g, ell(24, 128, 8, 7), '#6cc9a0', '#2f7a6d', 3);
    for (const d of ['M52 36 Q38 24 40 6 M44 22 Q34 20 28 12', 'M104 36 Q118 24 116 6 M112 22 Q122 20 128 12']) { line(g, d, INK, 9); line(g, d, '#f0dfa8', 5); }
    form(g, 'M44 50 Q28 56 24 74 Q36 70 42 82 Q48 72 56 80Z M112 50 Q128 56 132 74 Q120 70 114 82 Q108 72 100 80Z', '#f4fbff', '#9cc4dc', 4, 2.4);
    form(g, 'M46 46 Q46 22 78 22 Q110 22 110 46 Q110 62 100 70 Q96 86 78 87 Q60 86 56 70 Q46 62 46 46Z', '#5cbf98', '#24706a', 9, 2.8); form(g, 'M58 66 Q78 56 98 66 Q96 82 78 83 Q60 82 58 66Z', '#8fdcb0', '#4a9a80', 4, 2.2); dot(g, 71, 66, 2.6, 2, INK); dot(g, 85, 66, 2.6, 2, INK);
    line(g, 'M62 75 Q78 82 94 75', INK, 2.6); g.fillStyle = '#fff8e6'; g.fill(new Path2D('M65 75.500 l3 8 l4 -6Z M84 77.500 l4 6 l3 -8Z')); for (const d of ['M60 70 Q38 76 34 98', 'M96 70 Q118 76 122 98']) { line(g, d, INK, 5); line(g, d, '#ffd968', 2.6); }
    form(g, 'M66 84 Q78 88 90 84 L86 104 L78 98 L71 105Z', '#f4fbff', '#9cc4dc', 3, 2.2);
    line(g, 'M56 42 L71 49 M100 42 L85 49', INK, 5.5); dot(g, 65, 54, 5.5, 5, '#fff6c9'); dot(g, 91, 54, 5.5, 5, '#fff6c9'); dot(g, 66, 54, 2, 3.6, '#c4243b'); dot(g, 90, 54, 2, 3.6, '#c4243b');
    form(g, 'M50 36 Q48 14 62 12 L64 4 L72 11 L78 1 L84 11 L92 4 L94 12 Q108 14 106 36 Q78 24 50 36Z', '#ffd968', '#b8792c', 6, 2.6); dot(g, 78, 20, 5, 5, INK); dot(g, 78, 20, 3.4, 3.4, '#ff5d6c');
  });
  S.weed = mk(76, 130, g => { for (const [x, h, s, c] of [[16, 84, 9, '#2f8a70'], [32, 112, -10, '#3fa67c'], [48, 96, 10, '#2f8a70'], [62, 66, -8, '#4db888']]) { const d = `M${x} 126 Q${x + s} ${126 - h * .25} ${x} ${126 - h * .5} Q${x - s} ${126 - h * .75} ${x + s * .5} ${126 - h}`; line(g, d, '#123848', 11); line(g, d, c, 6.500); line(g, d, '#8fe0a855', 1.6); } }, 2);
  S.coral = mk(100, 96, g => { const d = 'M50 92 Q48 70 50 56 M50 72 Q32 66 26 44 M34 58 Q20 56 14 42 M50 58 Q44 34 50 12 M48 34 Q38 28 36 16 M51 66 Q70 62 76 36 M68 52 Q84 52 88 38'; line(g, d, '#4a1c3c', 15); line(g, d, '#e8607a', 10); g.save(); g.translate(-1.600, -1.400); line(g, d, '#ff9aa4', 3.500); g.restore(); for (const [x, y] of [[26, 43], [14, 41], [50, 11], [36, 15], [76, 35], [88, 37]]) dot(g, x, y, 3.4, 3.4, '#ffe0d0'); }, 2);
  S.clam = mk(84, 62, g => { form(g, 'M10 34 Q12 4 42 3 Q72 4 74 34 Q42 26 10 34Z', '#d8b8e8', '#8562ac', 5, 2.6); line(g, 'M42 6 V28 M28 9 L24 30 M56 9 L60 30 M17 18 L14 31 M67 18 L70 31', '#6a4a92', 2); form(g, 'M10 34 Q42 24 74 34 Q42 48 10 34Z', '#5a2a5c', '#3a1840', 3, 2.2); form(g, ell(42, 34, 10, 9.500), '#fffdf2', '#c9d8ea', 3, 2); dot(g, 39, 30, 3, 2.4, '#ffffff'); form(g, 'M6 36 Q42 54 78 36 Q74 58 42 59 Q10 58 6 36Z', '#e8cdf2', '#9a78bd', 5, 2.6); line(g, 'M42 47 V57 M26 45 L30 56 M58 45 L54 56', '#7a589c', 2); }, 2);
  S.seapost = mk(64, 156, g => {            // 용궁의 무너진 기둥
    form(g, 'M8 140 L56 140 L60 153 L4 153Z', '#8fb0b8', '#4a6a80', 4); form(g, 'M16 34 L30 26 L36 36 L48 28 L50 142 L14 142Z', '#c4485a', '#7a2448', 9, 2.6);
    form(g, 'M14 58 L50 58 L50 70 L14 70Z', '#3fa090', '#1f5a68', 3, 2); line(g, 'M15 64 H49', '#ffd968', 3); line(g, 'M20 134 Q46 118 30 100 Q18 88 44 78', '#1c5a5a', 8); line(g, 'M20 134 Q46 118 30 100 Q18 88 44 78', '#4db888', 4.500); for (const [x, y] of [[20, 122], [44, 108], [22, 46]]) dot(g, x, y, 4, 3.4, '#e8dcc0');
  }, 2);

  // ---------- 도깨비 대궐 ----------
  S.mask = mk(74, 84, g => {                // 탈 쓴 도깨비: 색동 저고리에 붉은 하회탈
    line(g, 'M60 62 L66 24', INK, 13); line(g, 'M60 62 L66 24', '#8a5a3c', 9); for (const [x, y] of [[62, 28], [68, 34], [61, 42]]) dot(g, x, y, 2, 2, '#e9dcc0');
    form(g, 'M22 66 L20 81 L33 81 L34 68Z M40 68 L41 81 L54 81 L50 65Z', '#4a5fae', '#28305f', 3); form(g, 'M18 46 Q36 36 54 46 L57 68 Q36 77 15 68Z', '#5a48a0', '#2f2560', 6);
    form(g, 'M18 47 Q5 53 7 66 Q13 70 18 65 Q18 57 25 53Z', '#e5483a', '#8f2230', 3); line(g, 'M8 60 L17 58', '#ffd968', 3.4); form(g, 'M53 46 Q65 50 66 61 Q61 67 55 62 Q54 56 47 52Z', '#3fa07a', '#1f5a58', 3); line(g, 'M56 58 L65 57', '#ffd968', 3.4); line(g, 'M17 60 Q36 68 56 60', '#ffd968', 4);
    form(g, 'M29 10 L35 -1 L42 10Z', '#f6e8c4', '#b99b77', 2, 2); form(g, 'M13 28 Q10 7 36 7 Q62 7 59 28 L56 38 L16 38Z', '#33283f', '#17111f', 3);
    form(g, 'M16 25 Q17 11 36 11 Q55 11 56 25 Q57 44 45 51 Q36 55 27 51 Q15 44 16 25Z', '#e8553c', '#9a2836', 5); line(g, 'M20 22 Q26 16 33 23 M39 23 Q46 16 52 22', INK, 3.4); line(g, 'M22 29 Q27 25 32 30 M40 30 Q45 25 50 29', INK, 2.6);
    form(g, 'M33 26 L39 26 L42 37 Q36 41 30 37Z', '#ff8260', '#b83a38', 2, 1.8); form(g, 'M23 41 Q36 38 49 41 Q45 50 36 50 Q27 50 23 41Z', '#fff3d6', '#cdb5a8', 1, 2); line(g, 'M24 42 Q36 46 48 42', INK, 1.6); for (const [x, y] of [[20, 35], [52, 35], [36, 17]]) dot(g, x, y, 2.4, 2.4, '#ffd968');
  });
  S.lantern = mk(48, 68, g => {              // 초롱귀신: 혀를 내민 외눈 청사초롱
    line(g, 'M24 2 V10', INK, 5); line(g, 'M24 2 V10', '#c98f56', 2.4); form(g, 'M8 14 Q24 6 40 14 L42 34 L6 34Z', '#ff6a50', '#b82c34', 5); form(g, 'M6 34 L42 34 L40 50 Q24 57 8 50Z', '#5a8fe8', '#2c4c9c', 5); line(g, 'M8 14 H40 M9 50 H39', INK, 5.5); line(g, 'M8 14 H40 M9 50 H39', '#ffd968', 2.6);
    dot(g, 24, 26, 9, 8, INK); dot(g, 24, 26, 7.200, 6.300, '#fff6c9'); dot(g, 26, 26, 2.600, 4, INK); form(g, 'M14 39 Q24 44 34 39 Q33 47 24 47 Q15 47 14 39Z', '#3a1024', '#3a1024', 0, 1.6); form(g, 'M22 43 L30 43 Q32 56 28 62 Q23 60 22 43Z', '#ff8a9c', '#c43a5c', 2, 1.8); line(g, 'M13 53 V63 M36 53 V61', '#e5483a', 2.6);
  });
  const stone = up => mk(82, 85, g => {      // 해태 석상. up: 깨어난 모습
    g.translate(0, 5);
    const A = up ? ['#7fb8a8', '#386a74'] : ['#c4c0d2', '#787390'], B = up ? ['#96cdb8', '#467c82'] : ['#d6d2e2', '#8a85a2'], C = up ? ['#ff9a4c', '#c4402c'] : ['#b8b3cc', '#6d6888'];
    form(g, 'M58 58 Q76 56 72 36 Q80 44 78 56 Q74 70 58 68Z', C[0], C[1], 3); for (const d of ['M18 56 L15 77 L30 77 L33 60Z', 'M46 60 L47 77 L62 77 L60 54Z']) form(g, d, A[0], A[1], 3); form(g, 'M14 50 Q16 36 40 36 Q64 36 65 52 Q64 67 40 67 Q14 67 14 50Z', A[0], A[1], 6);
    for (const [x, y] of [[13, 17], [20, 8], [32, 4], [45, 5], [55, 11], [60, 22], [10, 28], [60, 33]]) form(g, ell(x, y, 7.500, 7), C[0], C[1], 2, 2); form(g, 'M12 27 Q12 7 36 7 Q59 7 59 28 Q59 48 36 50 Q13 48 12 27Z', B[0], B[1], 5); form(g, 'M32 9 L36 -1 L40 9Z', '#f6ecd6', '#b0a08c', 1, 2);
    if (up) { line(g, 'M19 16 L30 21 M52 16 L42 21', INK, 3.400); dot(g, 26, 25, 4.500, 4.500, '#ffe36e'); dot(g, 46, 25, 4.500, 4.500, '#ffe36e'); dot(g, 27, 25, 1.700, 3, INK); dot(g, 45, 25, 1.700, 3, INK); form(g, 'M21 36 Q36 32 51 36 Q49 47 36 47 Q23 47 21 36Z', '#6a1a30', '#4a1024', 1, 2); g.fillStyle = '#fff6e2'; g.fill(new Path2D('M24 35 l3 7 l3 -7Z M42 35 l3 7 l3 -7Z M31 47 l2.500 -5 l2.500 5Z')); }
    else { line(g, 'M21 25 Q26 29 31 25 M41 25 Q46 29 51 25', INK, 2.600); line(g, 'M24 38 Q36 44 48 38', INK, 2.600); line(g, 'M44 10 L40 17 L45 21 M22 56 L28 61 L25 66', '#6d6888', 2); }
    form(g, ell(36, 31, 5, 3.600), up ? '#386a74' : '#a39ebb', up ? '#224650' : '#625d7c', 1, 1.8);
  });
  S.statue = stone(0); S.statue2 = stone(1);
  S.imgeum = mk(166, 164, g => {            // 도깨비 임금: 붉은 곤룡포, 두 뿔, 금방망이
    line(g, 'M136 118 L148 40', INK, 27); line(g, 'M136 118 L148 40', '#d99a2c', 21); line(g, 'M132 110 L143 42', '#ffe07a', 7); for (const [x, y] of [[136, 50], [154, 56], [133, 70], [150, 78], [131, 90]]) form(g, ell(x, y, 4.500, 4.500), '#fff6d0', '#c08a35', 1, 1.8);
    form(g, 'M50 132 L46 158 L72 158 L74 136Z M88 136 L90 158 L116 158 L110 130Z', '#5a2f5e', '#301838', 4); form(g, 'M42 72 Q80 54 118 72 L132 140 Q80 158 28 140Z', '#a82a3c', '#5a1430', 13, 3); line(g, 'M31 134 Q80 151 129 134', '#ffd968', 6); form(g, ell(80, 104, 19, 18), '#ffd968', '#b8792c', 4, 2.6); line(g, 'M70 99 L77 103 M90 99 L83 103 M71 110 Q80 117 89 110', '#8a3a2a', 3);
    form(g, 'M42 74 Q14 84 12 116 Q24 128 38 120 Q40 102 54 92Z', '#c23548', '#701a36', 7, 2.6); form(g, 'M118 72 Q146 82 148 108 Q138 120 124 114 Q120 98 106 90Z', '#a82a3c', '#5a1430', 7, 2.6); form(g, ell(138, 112, 10, 9), '#4f8fc0', '#244a80', 3); form(g, ell(22, 122, 10, 9), '#5a9fd0', '#2a5a92', 3);
    form(g, 'M52 24 Q44 14 48 0 Q60 6 66 20Z M108 24 Q116 14 112 0 Q100 6 94 20Z', '#f6e8c4', '#a8885c', 4, 2.6); form(g, 'M44 50 Q38 16 80 16 Q122 16 116 50 Q124 62 116 74 L108 66 L52 66 L44 74 Q36 62 44 50Z', '#2a2038', '#120c1a', 4);
    form(g, 'M48 46 Q50 22 80 22 Q110 22 112 46 Q114 78 80 84 Q46 78 48 46Z', '#5aa2d6', '#28568f', 9, 2.8); line(g, 'M54 39 L72 47 M106 39 L88 47', INK, 6.500); dot(g, 65, 51, 6, 5.500, '#ffe36e'); dot(g, 95, 51, 6, 5.500, '#ffe36e'); dot(g, 66, 51, 2.2, 4, '#a3142c'); dot(g, 94, 51, 2.2, 4, '#a3142c');
    form(g, ell(80, 58, 8, 6), '#7fbfe8', '#3a70a8', 2, 2.2); form(g, 'M56 64 Q80 74 104 64 Q100 82 80 82 Q60 82 56 64Z', '#4a1220', '#2a0a14', 0, 2.4); g.fillStyle = '#fff3d6'; g.fill(new Path2D('M60 66 l5 -11 l5 14Z M90 69 l5 -14 l5 11Z M74 70 l3 6 l3 -6Z M81 70 l3 6 l3 -6Z'));
    form(g, 'M58 26 L60 8 L70 17 L80 2 L90 17 L100 8 L102 26 Q80 18 58 26Z', '#ffd968', '#b8792c', 4, 2.6); for (const [x, y] of [[66, 21], [80, 17], [94, 21]]) { dot(g, x, y, 3.6, 3.6, INK); dot(g, x, y, 2.4, 2.4, x === 80 ? '#ff5d6c' : '#7be3dc'); }
  });
  S.column = mk(84, 196, g => {             // 단청 기둥
    form(g, 'M14 180 L70 180 L76 193 L8 193Z', '#a5a2b6', '#5c5774', 4); form(g, 'M26 48 L58 48 L60 182 L24 182Z', '#c43e36', '#741f36', 9, 2.6); form(g, 'M24 48 L60 48 L60 66 L24 66Z', '#2f8a78', '#1a4f58', 3, 2); line(g, 'M25 54 H59 M25 61 H59', '#ffd968', 2.4);
    for (const x of [32, 42, 52]) dot(g, x, 74, 4, 5, '#3f7fd0'); form(g, 'M18 30 L66 30 L62 48 L22 48Z', '#3fa07a', '#1f5a58', 4); form(g, 'M8 16 L76 16 L66 31 L18 31Z', '#e8804a', '#9a3a38', 4); line(g, 'M16 23 H68', '#fff0c8', 2.6); form(g, 'M2 6 Q42 -2 82 6 L76 17 L8 17Z', '#3a4a70', '#1d2440', 4); for (const x of [16, 30, 44, 58, 70]) dot(g, x, 14, 3, 3, '#8fa0c8');
  }, 2);
  S.cheong = mk(64, 132, g => {             // 청사초롱
    form(g, 'M10 122 L44 122 L48 130 L6 130Z', '#8f8ca2', '#545069', 3); line(g, 'M26 124 V12 Q28 6 46 10', INK, 7.500); line(g, 'M26 124 V12 Q28 6 46 10', '#7a4a3c', 4); line(g, 'M45 10 V24', INK, 2.6);
    form(g, 'M32 26 Q45 20 58 26 L58 46 L32 46Z', '#ff6a50', '#c4322c', 3, 2.2); form(g, 'M32 46 L58 46 L58 66 Q45 72 32 66Z', '#5a8fe8', '#2f54a8', 3, 2.2); dot(g, 45, 46, 8, 13, '#fff0b088'); line(g, 'M39 26 V68 M51 26 V68', '#2a1a3888', 1.4); line(g, 'M31 25 H59 M31 67 H59', INK, 4); line(g, 'M31 25 H59 M31 67 H59', '#ffd968', 2); line(g, 'M45 70 V84', '#e5483a', 3.4);
  }, 2);
  S.haetae = mk(104, 104, g => {            // 해태 돌상
    form(g, 'M8 84 L94 84 L100 101 L2 101Z', '#8a869e', '#4c4866', 5); form(g, 'M22 84 Q14 54 36 44 L70 46 Q86 58 82 84 L66 84 L62 68 L52 84Z', '#c4c0d2', '#787390', 7, 2.6); line(g, 'M82 80 Q98 70 88 54', INK, 9); line(g, 'M82 80 Q98 70 88 54', '#b4b0c6', 5);
    form(g, 'M20 34 Q18 8 46 8 Q72 8 72 34 Q72 56 46 58 Q22 56 20 34Z', '#d6d2e2', '#8a85a2', 6, 2.6); for (const [x, y] of [[24, 14], [36, 7], [50, 6], [63, 11], [71, 22]]) form(g, ell(x, y, 7, 6.500), '#b8b3cc', '#6d6888', 2, 2);
    form(g, 'M42 4 L46 -4 L50 4Z', '#e8e4f0', '#9a95b0', 1, 2); dot(g, 36, 29, 6, 6, '#f8f5ff'); dot(g, 57, 29, 6, 6, '#f8f5ff'); dot(g, 37, 30, 2.6, 3, INK); dot(g, 56, 30, 2.6, 3, INK); form(g, ell(46, 38, 6, 4), '#a39ebb', '#625d7c', 1, 2); line(g, 'M30 46 Q46 54 63 46', INK, 3); g.fillStyle = '#fff'; g.fill(new Path2D('M35 47 l3 7 l3 -5Z M52 49 l3 5 l3 -7Z'));
  }, 2);
  S.jars = mk(96, 70, g => { for (const [x, y, k] of [[24, 60, 1], [72, 60, .92], [48, 67, 1.12]]) { g.save(); g.translate(x, y); g.scale(k, k); form(g, 'M-12 0 Q-23 -18 -12 -35 L12 -35 Q23 -18 12 0Z', x === 48 ? '#e8edf2' : '#8a4a3a', x === 48 ? '#94a8c4' : '#54293a', 5, 2.4); form(g, ell(0, -36, 14, 5), x === 48 ? '#f6f8fb' : '#a55d45', x === 48 ? '#a8b8d0' : '#6d3a3c', 2, 2.2); if (x === 48) line(g, 'M-10 -14 Q-4 -26 2 -16 Q8 -8 12 -20', '#3f6fc4', 2.6); g.restore(); } }, 2);

  // ---------- 아이콘 ----------
  const ic = (id, fn) => ICON[id] = mk(48, 48, fn, 3).c.toDataURL();
  const put = (g, s, x, y, k, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(s.c, -s.w * k / 2, -s.h * k / 2, s.w * k, s.h * k); g.restore(); };
  ic('talis', g => { put(g, S.talis, 17, 25, 1.35, -.25); put(g, S.talis, 31, 24, 1.35, .22); });
  ic('bell', g => { put(g, S.bell, 17, 28, 1, -.3); put(g, S.bell, 32, 20, .95, .3); });
  ic('bean', g => { for (const [x, y] of [[14, 16], [32, 13], [24, 25], [11, 32], [37, 28], [25, 38]]) put(g, S.bean, x, y, 1.15); });
  ic('bolt', g => form(g, 'M28 3 L10 27 L22 27 L16 45 L39 18 L26 19 L34 3Z', '#ffe36e', '#e8943a', 4));
  ic('blade', g => { line(g, 'M10 40 L17 33', INK, 9); line(g, 'M10 40 L17 33', '#d8432e', 5); form(g, 'M16 28 Q32 22 42 5 Q44 26 21 34Z', '#eef4f4', '#8fa6bd', 4); form(g, 'M11 26 L24 38 L21 41 L8 29Z', '#f2c65a', '#b57a2f', 2, 1.8); });
  ic('drum', g => { form(g, 'M6 10 L22 21 L26 21 L42 10 L42 38 L26 28 L22 28 L6 38Z', '#c9443b', '#7a2435', 5); form(g, ell(7, 24, 5, 15), '#f6ecd6', '#c9ab9a', 3); form(g, ell(41, 24, 5, 15), '#f6ecd6', '#c9ab9a', 3); line(g, 'M10 14 L38 34 M10 34 L38 14', '#f2c65a', 1.6); });
  ic('fire', g => put(g, S.wisp, 24, 23, .76));
  ic('fan', g => put(g, S.fan, 24, 24, .88));
  ic('ink', g => { form(g, 'M6 26 L36 18 L43 34 L12 43Z', '#4d4560', '#231a2e', 5); form(g, ell(24, 31, 10, 4.500, -.25), '#14101c', '#14101c', 0, 1.4); line(g, 'M27 27 L36 5', INK, 6); line(g, 'M27 27 L36 5', '#c98f56', 3); });
  ic('ring', g => { for (const x of [17, 31]) { line(g, `M${x - 9} 25 a9 11 0 1 0 18 0 a9 11 0 1 0 -18 0`, INK, 8); line(g, `M${x - 9} 25 a9 11 0 1 0 18 0 a9 11 0 1 0 -18 0`, '#8fd6bd', 4.500); } });
  ic('pouch', g => { form(g, 'M16 18 Q4 28 9 40 Q24 48 39 40 Q44 28 32 18Z', '#d8432e', '#8f2230', 6); form(g, 'M13 9 L20 12 L24 7 L28 12 L35 9 L32 19 L16 19Z', '#e8684a', '#8f2230', 3); line(g, 'M15 19 L33 19', '#f2c65a', 3); dot(g, 24, 32, 6, 6, '#f2c65a'); });
  ic('censer', g => { line(g, 'M20 10 q-5 -4 0 -8 M28 12 q5 -5 0 -10', '#c9c2dc', 2.4); form(g, 'M8 20 L40 20 Q42 36 32 38 L34 45 L29 45 L27 39 L21 39 L19 45 L14 45 L16 38 Q6 36 8 20Z', '#5fa08d', '#2a5560', 6); form(g, 'M12 20 Q24 8 36 20Z', '#7cbca3', '#35686c', 3); });
  ic('shoe', g => { form(g, 'M5 30 Q9 20 20 24 Q34 28 43 25 Q47 36 38 39 L12 39 Q3 38 5 30Z', '#e3bd74', '#9a6a3c', 5); form(g, ell(21, 28, 9, 4, .15), '#6b452f', '#4a2d28', 1, 1.6); line(g, 'M30 27 L28 38 M37 27 L35 38', '#9a6a3c', 2); });
  ic('ginseng', g => { form(g, 'M18 17 Q12 30 17 34 Q12 40 10 45 Q18 43 23 36 Q28 43 38 44 Q33 38 30 32 Q35 26 30 17Z', '#f0d6a0', '#b98a5c', 4); line(g, 'M24 17 Q23 8 14 6 M24 17 Q25 7 34 5 M24 17 L24 5', '#4c9a72', 3); for (const [x, y] of [[13, 6], [35, 5], [24, 4]]) dot(g, x, y, 3, 3, '#d8432e'); });
  ic('clock', g => { form(g, 'M10 6 L38 6 Q37 18 28 24 Q37 30 38 42 L10 42 Q11 30 20 24 Q11 18 10 6Z', '#a9dbe6', '#5a94b5', 5); line(g, 'M8 6 L40 6 M8 42 L40 42', INK, 7); line(g, 'M8 6 L40 6 M8 42 L40 42', '#c98f56', 3.6); form(g, 'M15 40 Q24 28 33 40Z', '#3d7fb0', '#2a5a88', 2, 1); });
  ic('magnet', g => { form(g, 'M7 8 L18 8 L18 24 Q18 31 24 31 Q30 31 30 24 L30 8 L41 8 L41 25 Q40 43 24 43 Q8 43 7 25Z', '#6d678a', '#37304e', 5); form(g, 'M7 8 L18 8 L18 15 L7 15Z', '#f2c65a', '#b57a2f', 2, 1.8); form(g, 'M30 8 L41 8 L41 15 L30 15Z', '#f2c65a', '#b57a2f', 2, 1.8); });
  ic('gat', g => { form(g, 'M2 32 Q24 21 46 32 Q40 40 24 39 Q8 40 2 32Z', '#4d4560', '#1f192b', 3); form(g, 'M14 31 L17 9 Q24 6 31 9 L34 31 Q24 35 14 31Z', '#5d5474', '#2a2339', 5); line(g, 'M14 29 Q24 33 34 29', '#d8432e', 2.6); });
  ic('persim', g => { form(g, ell(24, 28, 18, 15), '#f28a3c', '#b0432f', 6); form(g, 'M24 16 L13 12 L20 19 L15 25 L24 20 L33 25 L28 19 L35 12Z', '#5fa06c', '#2f6350', 2, 1.8); line(g, 'M24 15 L25 7', '#5b3a2e', 3); });
  ic('cake', g => { form(g, 'M5 26 Q24 14 43 26 L41 37 Q24 46 7 37Z', '#fff3e2', '#d8b0ab', 5); form(g, 'M5 26 Q24 14 43 26 Q24 37 5 26Z', '#ffd9cf', '#f0a9a4', 3, 1.8); for (const [x, y] of [[17, 25], [25, 22], [32, 26], [24, 29]]) dot(g, x, y, 2.4, 1.6, '#a3342e'); });
  ic('bomb', g => { line(g, 'M10 44 L38 14', INK, 7); line(g, 'M10 44 L38 14', '#c98f56', 4); form(g, 'M17 28 L28 39 L38 28 L27 18Z', '#d8432e', '#8f2230', 4); form(g, 'M34 10 L45 4 L40 17Z', '#dfe8ee', '#8fa6bd', 2); line(g, 'M10 32 L5 38 M16 40 L12 47', '#ffb14a', 3); });
  ic('ice', g => { form(g, 'M24 3 L40 15 L38 35 L24 45 L9 34 L8 15Z', '#c4f1f7', '#5fa8cc', 6); line(g, 'M24 12 L24 36 M14 17 L34 31 M34 17 L14 31', '#fff', 2.4); });
  ic('lode', g => { put(g, S.gem1, 13, 34, 1); put(g, S.gem2, 35, 35, 1); form(g, 'M12 5 L20 5 L20 17 Q20 21 24 21 Q28 21 28 17 L28 5 L36 5 L36 18 Q35 30 24 30 Q13 30 12 18Z', '#e0503a', '#8f2230', 4); line(g, 'M13 9 L20 9 M28 9 L36 9', '#fff3d6', 4); });
  ic('coin', g => put(g, S.coin, 24, 24, 1.9)); ic('chest', g => put(g, S.chest, 24, 25, .8));
  ic('sound', g => { form(g, 'M6 18 L15 18 L26 8 L26 40 L15 30 L6 30Z', '#ecd9a0', '#c9a868', 3); line(g, 'M32 17 Q38 24 32 31 M37 11 Q47 24 37 37', '#ecd9a0', 3); });
  ic('tiger', g => { g.drawImage(S.tiger.c, 68 * 3, 0, 52 * 3, 52 * 3, 1, 1, 46, 46); });
  ic('hen', g => put(g, S.hen, 24, 23, .84)); ic('salt', g => { put(g, S.gourd, 24, 28, 1.350); for (const [x, y] of [[12, 9], [24, 5], [35, 10], [18, 14], [30, 15]]) form(g, ell(x, y, 2.600, 2.600), '#fff', '#b9c6d6', 1, 1.300); });
  ic('bow', g => { line(g, 'M14 5 Q44 10 36 24 Q44 38 14 43', INK, 8); line(g, 'M14 5 Q44 10 36 24 Q44 38 14 43', '#c0703c', 4.500); line(g, 'M14 5 L14 43', '#fff3d6', 1.600); put(g, S.arrow, 23, 24, .8); });
  ic('tally', g => { line(g, 'M24 12 Q14 6 20 2 Q30 2 24 12', '#e5483a', 2.600); form(g, 'M14 14 Q24 6 34 14 L34 44 L14 44Z', '#c98f56', '#7d4a34', 4); line(g, 'M24 19 L24 38 M19 23 L29 23 M19.500 30 L28.500 30', '#3a2438', 2.400); dot(g, 24, 13.500, 2, 2, INK); });
  ic('millet', g => { form(g, 'M5 25 L43 25 Q41 43 24 43 Q7 43 5 25Z', '#a86b43', '#5d3330', 5); form(g, 'M6 25 Q12 12 24 11 Q37 12 42 25Z', '#ffd968', '#d99a3c', 4); for (const [x, y] of [[15, 21], [21, 16], [28, 17], [33, 22], [24, 22]]) dot(g, x, y, 1.500, 1.500, '#a8682c'); });
  ic('mirror', g => { form(g, 'M20 34 L28 34 L30 46 L18 46Z', '#c98f56', '#7d4a34', 2); form(g, ell(24, 20, 17), '#d9a052', '#8e5a31', 4); form(g, ell(24, 20, 12), '#c9f2e6', '#6fb3a8', 4, 1.800); line(g, 'M18 20 L25 13 M20 25 L29 16', '#fff', 2.400); });
  ic('wine', g => { form(g, 'M17 5 L31 5 L30 13 Q42 20 40 34 Q38 45 24 45 Q10 45 8 34 Q6 20 18 13Z', '#8fd0b8', '#3f8274', 6); line(g, 'M16 14 L32 14', '#e5483a', 3.400); form(g, 'M15 24 L33 24 L33 36 L15 36Z', '#fff3d6', '#dcc2a5', 2, 1.700); line(g, 'M19 27.500 L29 27.500 M24 27.500 L24 33.500 M19.500 33.500 L28.500 33.500', '#3a2438', 2); });
  ic('ward', g => { form(g, 'M24 3 L41 9 Q42 32 24 45 Q6 32 7 9Z', '#ffe07a', '#d9963c', 5); line(g, 'M24 11 L24 35 M15 17 L33 17 M16 23 L32 30 M32 23 L16 30', '#c4362b', 2.800); });
  ic('zeal', g => { form(g, 'M24 2 Q29 13 38 20 Q46 32 37 42 Q30 47 24 46 Q12 46 9 34 Q8 24 16 18 Q16 24 20 25 Q18 12 24 2Z', '#ff8a4c', '#c4362b', 5); form(g, 'M25 23 Q34 32 30 40 Q26 44 21 41 Q15 35 25 23Z', '#ffe27a', '#f2a83c', 2, 0); });
  ic('dew', g => { form(g, 'M20 9 Q20 3 25 3 Q30 3 29 9 Q28 14 33 17 Q43 24 39 36 Q35 45 24 45 Q12 45 9 36 Q6 24 16 17 Q21 14 20 9Z', '#e9b45c', '#a8682c', 6); line(g, 'M15 18 Q24 23 34 18', '#c4362b', 3); dot(g, 24, 33, 5.500, 7, '#a9ecf2'); dot(g, 22.500, 31, 1.700, 2.400, '#fff'); });
  ic('sk_mudang', g => { put(g, S.glow, 24, 24, .75); put(g, S.bell, 24, 23, 1.250); line(g, 'M5 14 Q2 24 5 34 M43 14 Q46 24 43 34', '#ffd968', 3); });
  ic('sk_seonbi', g => { line(g, 'M5 35 Q12 14 25 27 Q34 38 43 26', INK, 11); line(g, 'M5 35 Q12 14 25 27 Q34 38 43 26', '#5a4a78', 6); line(g, 'M29 21 L41 4', INK, 7); line(g, 'M29 21 L41 4', '#c98f56', 3.600); });
  ic('sk_geomgaek', g => { form(g, 'M3 41 Q20 32 44 4 Q36 34 8 45Z', '#ffffff', '#8fc0e8', 4); line(g, 'M4 27 L18 19 M10 15 L24 8', '#cfe8ff', 3); });
  S.hawk = mk(76, 56, g => { form(g, 'M36 28 Q26 4 4 4 Q8 20 22 34Z', '#a8693f', '#5d3330', 4); form(g, 'M14 34 Q2 36 1 46 Q14 48 26 40Z', '#f2dfc0', '#a87a5c', 3); form(g, 'M16 36 Q30 22 54 24 Q58 36 42 44 Q26 48 16 36Z', '#c98a56', '#7d4a34', 5); form(g, 'M38 30 Q36 6 52 1 Q58 18 50 32Z', '#a8693f', '#5d3330', 4); form(g, ell(57, 27, 9, 8.5), '#f6ead2', '#c9a98a', 3); form(g, 'M64 24 L74 30 L64 33Z', '#ffc94a', '#d9862c', 1, 1.8); dot(g, 59, 25, 2, 2.4, INK); line(g, 'M36 44 l2 7 M43 42 l3 7', '#ffc94a', 2.6); }, 2);
  ic('t_mudang', g => { put(g, S.glow, 24, 24, .7); put(g, S.bell, 13, 31, .8, -.4); put(g, S.bell, 35, 31, .8, .4); put(g, S.bell, 24, 18, .95); line(g, 'M10 6 Q24 0 38 6', '#e5483a', 3); });
  ic('t_seonbi', g => { form(g, 'M5 16 Q24 6 43 16 L43 38 Q24 47 5 38Z', '#5a5470', '#26203a', 5); form(g, ell(24, 30, 13, 7), '#15101f', '#15101f', 0, 1.6); line(g, 'M11 18 Q17 11 23 17 Q29 22 36 15', '#ffd968', 2.6); dot(g, 37, 15, 2.4, 2.4, '#ffd968'); line(g, 'M18 29 Q22 26 27 27', '#8f86b8', 1.8); });
  ic('t_hunter', g => put(g, S.hawk, 24, 24, .62));
  ic('t_herb', g => { line(g, 'M18 9 q-4 -4 0 -8 M28 9 q4 -4 0 -8', '#d5efc4', 2.4); line(g, 'M36 28 L46 20', INK, 8); line(g, 'M36 28 L46 20', '#a86b43', 4.5); form(g, 'M8 19 L38 19 Q44 40 31 44 L15 44 Q2 40 8 19Z', '#a86b43', '#5d3330', 5); form(g, 'M7 18 Q23 7 39 18 Q23 24 7 18Z', '#fff3d6', '#cdb5a8', 3); form(g, 'M23 40 Q14 33 23 26 Q32 33 23 40Z', '#7cc06a', '#3d7f58', 2, 1.7); });
  ic('t_geomgaek', g => { line(g, 'M8 41 L37 11', INK, 13); line(g, 'M8 41 L37 11', '#2f6f78', 9); for (let i = 0; i < 5; i++) line(g, `M${11 + i * 5} ${32 - i * 5} q4 1 5 5`, '#8fe0d0', 1.8); line(g, 'M31 11 L38 18', '#ffd968', 4); line(g, 'M37 11 L44 4', INK, 8); line(g, 'M37 11 L44 4', '#d8432e', 4.5); line(g, 'M20 29 Q30 34 27 44', '#e5483a', 2.6); });
  ic('t_duri', g => { put(g, S.glowW, 24, 26, .5); form(g, 'M7 34 Q6 10 24 7 Q42 10 41 34 Q24 41 7 34Z', '#6f62a8', '#33285c', 6); form(g, 'M3 34 Q24 26 45 34 Q43 43 24 43 Q5 43 3 34Z', '#8f82c9', '#4a3d7a', 3); form(g, 'M20 9 L24 0 L28 9Z', '#fff0c4', '#c99a6c', 1, 1.8); line(g, 'M15 21 q3 -3 6 0 M27 21 q3 -3 6 0', '#ffe27a', 2.4); });
  ic('lock', g => { line(g, 'M14 24 L14 15 Q14 5 24 5 Q34 5 34 15 L34 24', INK, 10); line(g, 'M14 24 L14 15 Q14 5 24 5 Q34 5 34 15 L34 24', '#cfd6e4', 5); form(g, 'M7 21 L41 21 L41 41 Q41 45 37 45 L11 45 Q7 45 7 41Z', '#ffd968', '#c08a35', 5, 2.800); dot(g, 24, 30, 4, 4, INK); line(g, 'M24 31 L24 38', INK, 4); });
  ic('sk_gwangdae', g => { put(g, S.glow, 24, 24, .7); put(g, S.tal, 24, 24, .92); line(g, 'M4 12 Q0 22 5 32 M44 12 Q48 22 43 32', '#ffd968', 3); });
  ic('sk_eobu', g => { form(g, 'M24 3 Q42 14 45 34 Q24 48 3 34 Q6 14 24 3Z', '#5fa8cc', '#2f6f94', 5); form(g, 'M10 29 Q20 18 32 27 L40 21 L39 36 L32 31 Q20 40 10 29Z', '#ffb14a', '#c4622c', 3, 2); dot(g, 16, 28, 1.800, 2, INK); line(g, 'M24 4 Q14 18 13 38 M24 4 Q34 18 35 38 M12 14 Q24 19 36 14', '#f3e6c4', 1.800); });
  ic('t_gwangdae', g => { line(g, 'M25 12 Q44 -2 44 16 Q44 34 22 40 Q8 44 4 36', INK, 7); line(g, 'M25 12 Q44 -2 44 16 Q44 34 22 40 Q8 44 4 36', '#fffaf0', 3.800); form(g, 'M7 27 Q9 10 22 10 Q35 10 37 27 Q22 33 7 27Z', '#4a3f5b', '#211a2d', 5); form(g, 'M2 27 Q22 19 42 27 Q40 34 22 34 Q4 34 2 27Z', '#5d5474', '#2a2339', 3); line(g, 'M9 24 Q22 29 35 24', '#e5483a', 3); dot(g, 22, 10, 3.400, 3.400, '#ffd968'); });
  ic('sk_dosa', g => { put(g, S.glowB, 24, 24, .75); for (const [x, c, d] of [[12, '#8fdcf0', '#3f7fa8'], [36, '#8fdcf0', '#3f7fa8'], [24, '#fff6e0', '#d0a88c']]) { form(g, `M${x - 10} 43 Q${x - 9} 25 ${x} 25 Q${x + 9} 25 ${x + 10} 43Z`, c, d, 3, 2); form(g, ell(x, 18, 7, 7), c, d, 2, 2); form(g, ell(x, 9, 3.200, 3.600), '#43344f', '#1f1830', 1, 1.600); } });
  ic('sk_chasa', g => { put(g, S.glowP, 24, 24, .75); for (const [w, c] of [[8.500, INK], [4.200, '#d5deec']]) for (let i = 0; i < 5; i++) { g.strokeStyle = c; g.lineWidth = w; g.stroke(ell(8 + i * 8, 40 - i * 8, i % 2 ? 3 : 5.500, i % 2 ? 3 : 5.500)); } });
  ic('t_dosa', g => { form(g, 'M8 6 L37 4 L41 41 L12 44Z', '#3fa79c', '#1f5a6b', 5); form(g, 'M15 12 L31 11 L33 33 L17 35Z', '#fff3d0', '#d4b48a', 2, 2); line(g, 'M24 15 L18 25 H25 L22 32 L31 21 H24 L28 15', '#c4362b', 2.400); line(g, 'M10 14 L6 15 M11 24 L7 25 M12 34 L8 35', '#ffd968', 3); });
  ic('t_chasa', g => { form(g, 'M14 9 H34 V44 H14Z', '#d8432e', '#841e36', 5); form(g, 'M11 9 Q24 -1 37 9 L35 14 H13Z', '#3a3050', '#120d1a', 3); line(g, 'M24 18 V38 M18 23 H30 M19 31 H29', '#ffe9b0', 3); });
  ic('sk_sansin', g => { put(g, S.glowB, 24, 24, .75); g.drawImage(S.baekho.c, 68 * 3, 0, 52 * 3, 52 * 3, 1, 1, 46, 46); });
  ic('t_sansin', g => { put(g, S.glow, 24, 18, .6); line(g, 'M22 46 Q18 34 25 24 Q28 18 24 12', INK, 9); line(g, 'M22 46 Q18 34 25 24 Q28 18 24 12', '#a8693f', 5); form(g, 'M5 17 Q8 3 24 3 Q41 3 43 17 Q33 22 24 19 Q14 22 5 17Z', '#e5583a', '#99223a', 4); line(g, 'M12 14 Q24 5 36 14', '#ffd968', 2.600); form(g, 'M26 32 Q36 24 42 30 Q38 37 27 36Z', '#ffb14a', '#c4622c', 2, 2); });
  ic('t_eobu', g => { line(g, 'M8 26 Q0 40 14 44 Q26 46 24 36', '#e9d3a0', 2.600); put(g, S.spear, 25, 23, .78, -.75); });
  ic('sk_hunter', g => { for (const [x, y] of [[12, 22], [25, 16], [37, 25]]) put(g, S.arrow, x, y, .62, 1.700); line(g, 'M6 42 L18 42 M20 38 L31 38 M32 44 L43 44', '#ffd968', 3); });
  ic('sk_herb', g => { form(g, 'M7 34 Q8 25 17 26 Q18 13 29 17 Q40 15 39 26 Q46 28 41 37 Q24 44 7 34Z', '#c9ecb0', '#6fae7a', 5); form(g, 'M24 36 Q14 28 21 20 Q18 12 25 6 Q31 12 28 20 Q35 28 24 36Z', '#7cc06a', '#3d7f58', 3); line(g, 'M24 34 L25 14', '#2f6148', 2); });
  ic('sk_duri', g => { g.save(); g.translate(29, 19); g.rotate(.75); form(g, 'M-5 13 L-9 -12 Q0 -19 9 -12 L5 13Z', '#a87345', '#643631', 4); for (const [x, y] of [[-4, -8], [4, -9], [0, 0], [-3, 7], [4, 6]]) dot(g, x, y, 2.200, 2.200, '#fff3d6'); g.restore(); line(g, 'M5 41 L14 36 L20 44 L27 37 L34 44 L43 38', '#ffd968', 3.400); });
  ic('doll', g => { line(g, 'M24 20 L24 46 M6 25 L42 25', INK, 6.5); line(g, 'M24 20 L24 46 M6 25 L42 25', '#a8743f', 3.4); form(g, 'M14 21 L34 21 L37 39 L11 39Z', '#e2b95c', '#a8782f', 5); line(g, 'M15 39 L14 44 M20 39 L20 45 M29 39 L29 45 M34 39 L35 44', '#e2b95c', 2.6); line(g, 'M12 31 L36 31', '#a3342e', 3); form(g, ell(24, 14, 8, 7.5), '#f3dfb0', '#c29a5c', 3); form(g, 'M8 11 L24 1 L40 11Z', '#d9a94e', '#8f6428', 4); dot(g, 21, 15, 1.3, 1.7, INK); dot(g, 27, 15, 1.3, 1.7, INK); });
  ic('ledger', g => { form(g, 'M9 5 L39 5 L39 43 L9 43Z', '#4a3a70', '#261a45', 5); form(g, 'M19 10 L33 10 L33 33 L19 33Z', '#f3e6c4', '#c9ac7a', 3, 1.8); line(g, 'M23 15 L29 15 M26 13 L26 29 M22 21 L30 21 M23 28 L29 26', '#a3342e', 2.2); line(g, 'M13 6 L13 42', '#f0c04f', 2); line(g, 'M10 14 L16 14 M10 24 L16 24 M10 34 L16 34', '#f0c04f', 2); });
  ic('orb', g => { form(g, 'M24 3 Q31 9 38 11 Q46 22 41 33 Q34 45 24 45 Q14 45 7 33 Q2 22 10 11 Q17 9 24 3Z', '#8f6be0', '#4b2f96', 5); form(g, ell(24, 27, 12, 12), '#ffd3ec', '#e06aa8', 5); dot(g, 20, 22, 3.4, 2.6, '#fff'); });
  ic('club', g => { form(g, 'M8 45 L3 40 L20 21 Q22 8 34 3 Q45 3 45 14 Q40 26 27 28Z', '#ffd968', '#c08a35', 5); for (const [x, y] of [[30, 11], [38, 10], [36, 18], [28, 19]]) dot(g, x, y, 2.3, 2.3, '#8f5a1f'); line(g, 'M9 34 L14 39', '#a3342e', 3.4); });
  ic('kid', g => put(g, S.kid, 24, 24, .86));
  ic('totem', g => { put(g, S.totem, 13, 24, .47); put(g, S.totem2, 35, 24, .47); });
  ic('stars', g => { put(g, S.glowB, 24, 24, .7); const P = [[5, 11], [14, 8], [22, 14], [28, 23], [27, 37], [40, 41], [43, 27]]; line(g, 'M' + P.map(p => p.join(' ')).join(' L') + ' L28 23', '#a9cbff', 2.400); for (const [x, y] of P) put(g, S.star, x, y, .52); });
  S.deung = mk(40, 50, g => { put(g, S.glow, 20, 24, .8); line(g, 'M20 2 L20 9 M14 43 L13 49 M20 44 L20 50 M26 43 L27 49', '#ffd968', 2); form(g, 'M8 14 Q20 5 32 14 Q39 27 31 40 Q20 46 9 40 Q1 27 8 14Z', '#ff8a5c', '#c8324a', 6, 2.4); line(g, 'M14 11 Q8 26 14 42 M20 9 L20 44 M26 11 Q32 26 26 42', '#ffd9a0', 1.6); form(g, 'M11 12 Q20 7 29 12 L27 16 Q20 13 13 16Z', '#3f9b6c', '#1d5a48', 2, 1.8); dot(g, 20, 27, 5, 7, '#fff3c0'); });
  ic('deung', g => { put(g, S.deung, 24, 25, .94); for (const [x, y, r] of [[7, 10, 2.4], [41, 9, 2.8], [43, 34, 2]]) dot(g, x, y, r, r, '#ffe28a'); });
  ic('sun', g => { put(g, S.glow, 24, 24, .9); line(g, 'M32 16 L47 1', INK, 9); line(g, 'M32 16 L47 1', '#fff0a8', 5); form(g, ell(21, 27, 16, 16), '#e0a94a', '#8f5a2c', 5); form(g, ell(21, 27, 11, 11), '#fff6cf', '#ffc857', 5, 1.8); line(g, 'M15 24 Q18 19 23 20', '#fff', 2.6); });
  ic('kite', g => { line(g, 'M27 32 Q20 40 6 46', '#fffaf0', 2); put(g, S.kite, 27, 21, .66, .3); });
  ic('jar', g => { put(g, S.jar, 24, 27, .88); for (const [x, y, r] of [[13, 9, 4], [25, 5, 4.600], [36, 10, 3.600]]) form(g, ell(x, y, r, r), '#c9fff0', '#5fc9b4', 2, 1.600); });
  ic('top', g => put(g, S.top, 24, 24, 1.15));
  ic('net', g => { form(g, 'M24 4 Q40 14 44 36 Q24 47 4 36 Q8 14 24 4Z', '#efe0ba', '#b39a6c', 4); line(g, 'M24 6 Q15 20 14 40 M24 6 Q33 20 34 40 M24 6 L24 43 M13 15 Q24 20 35 15 M8 25 Q24 31 40 25 M5 34 Q24 41 43 34', '#6b5233', 1.8); for (const [x, y] of [[5, 37], [14, 42], [24, 43], [34, 42], [43, 37]]) dot(g, x, y, 3, 3, INK); });
  ic('gale', g => { for (const [d, w] of [['M6 9 Q24 17 42 9', 7], ['M10 19 Q25 26 38 18', 6.5], ['M15 28 Q26 34 34 27', 6], ['M20 36 Q26 41 30 35', 5.5], ['M24 43 L26 45', 5]]) { line(g, d, INK, w + 4); line(g, d, '#a9d4f0', w); line(g, d, '#eefaff', w * .35); } });
  ic('tonic', g => { form(g, ell(24, 26, 18, 17), '#ffd968', '#c08a35', 6); line(g, 'M24 15 L24 37 M14 24 L34 24 M17 32 L31 32', '#a3342e', 3); dot(g, 16, 17, 4, 2.6, '#fff6d8'); });
  ic('pearl', g => { put(g, S.glowB, 24, 24, .85); line(g, 'M5 34 Q0 14 20 7 Q42 3 43 22 Q43 40 25 43', INK, 8); line(g, 'M5 34 Q0 14 20 7 Q42 3 43 22 Q43 40 25 43', '#3f9fe0', 4.6); form(g, ell(23, 25, 11, 11), '#fff1b0', '#ffae3a', 4); dot(g, 19, 21, 3.2, 2.4, '#fff'); });
  ic('moon', g => { put(g, S.glow, 24, 24, .8); g.drawImage(S.moonfall.c, 3, 3, 42, 42); });
  for (const k of ['cake', 'bomb', 'ice', 'lode', 'ward', 'zeal', 'dew', 'doll', 'ledger', 'orb', 'club', 'gale', 'tonic', 'pearl', 'moon']) { const im = new Image(); im.src = ICON[k]; S['i_' + k] = { c: im, f: im, w: 34, h: 34 }; }
}
