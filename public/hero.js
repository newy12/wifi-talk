// 주인공. 자세(걷기·숨쉬기·공격)마다 벡터로 다시 그려 프레임으로 구워 둔다. 크기 100x120, 발끝 y=114, 오른쪽을 본다.
let SKIN = ['#fbe0c6', '#e0a98f'];
// 넓은 소매: 어깨에서 손까지, 아래로 drop 만큼 늘어진다
function sleeve(g, x, y, hx, hy, drop, col, trim, bands) {
  const a = Math.atan2(hy - y, hx - x), nx = -Math.sin(a), ny = Math.cos(a), f = nx * 0 + 1;
  const p = new Path2D(`M${x} ${y - 6} Q${(x + hx) / 2 + nx * -5} ${(y + hy) / 2 - 7} ${hx} ${hy - 5} L${hx - Math.cos(a) * 2} ${hy + drop} Q${(x + hx) / 2} ${(y + hy) / 2 + drop * 1.05} ${x - 1} ${y + 9 * f}Z`);
  form(g, p, col[0], col[1], 4, 0);
  g.save(); g.clip(p);
  const cut = (t, w, c) => { const cx = x + (hx - x) * t, cy = y + (hy - y) * t; g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.beginPath(); g.moveTo(cx - nx * 14, cy - ny * 14); g.lineTo(cx + nx * 26, cy + ny * 26); g.stroke(); };
  if (bands) bands.forEach((c, i) => cut(.3 + i * .125, 4, c));
  cut(.97, 6, trim); g.globalAlpha = .22; g.fillStyle = '#2a1640'; g.fillRect(Math.min(x, hx) - 4, Math.max(y, hy) + drop * .55, 60, 30); g.restore(); g.lineCap = 'round';
  g.strokeStyle = INK; g.lineWidth = 2.4; g.stroke(p);
}
const hand = (g, x, y) => form(g, ell(x, y, 4.6, 4.3), SKIN[0], SKIN[1], 1.5, 2);
// 바람에 날리는 띠
function ribbon(g, x, y, len, sway, col, w = 5) {
  const d = `M${x} ${y} C${x - len * .35} ${y - 3 + sway * 4} ${x - len * .6} ${y + 10 - sway * 5} ${x - len} ${y + 6 + sway * 7}`;
  line(g, d, INK, w + 4); line(g, d, col[1], w); g.save(); g.translate(0, -1); line(g, d, col[0], w * .55); g.restore();
}
function leg(g, x, sw, lift, pants, shoe) {
  const fx = x + sw * 10, fy = 109 - lift * 7, d = `M${x} 88 Q${x + sw * 7 + 2} ${98 - lift * 3} ${fx} ${fy - 3}`;
  line(g, d, INK, 13.500); line(g, d, pants[1], 9.500); g.save(); g.translate(-1.500, 0); line(g, d, pants[0], 6); g.restore();
  line(g, `M${fx - 4} ${fy - 6} L${fx + 4} ${fy - 6}`, INK, 1.600);
  form(g, `M${fx - 6} ${fy - 3} Q${fx - 7} ${fy + 5} ${fx - 3} ${fy + 5} L${fx + 9} ${fy + 5} Q${fx + 13} ${fy + 3} ${fx + 11} ${fy - 1} Q${fx + 5} ${fy + 1} ${fx + 3} ${fy - 3}Z`, shoe[0], shoe[1], 2, 2);
}
function face(g, o) {
  form(g, ell(33.500, 45, 4, 5), SKIN[0], SKIN[1], 1.500, 2);
  form(g, 'M32 38 Q31 22 51 22 Q71 23 71 40 Q71 53 58 60 Q53 62 47 59 Q33 54 32 38Z', SKIN[0], SKIN[1], 4, 2.400);
  g.globalAlpha = .55; dot(g, 41.500, 51, 4.600, 2.600, '#ef8f7d'); dot(g, 66.500, 51, 3, 2.400, '#ef8f7d'); g.globalAlpha = 1;
  for (const [x, w] of [[47, 1], [62.500, .88]]) {
    if (o.blink) { line(g, `M${x - 4 * w} 45 Q${x} 48 ${x + 4 * w} 45`, INK, 2.200); continue; }
    dot(g, x, 44, 4.300 * w, 5.400, '#fffdf6'); dot(g, x + .8, 44.500, 3.500 * w, 5, INK); dot(g, x + .9, 47, 2.500 * w, 2.300, o.iris); dot(g, x - .4, 42.300, 1.500 * w, 1.900, '#fff'); dot(g, x + 2, 46.700, .8, .9, '#fff');
    line(g, `M${x - 4.800 * w} 42 Q${x - 1} 37.300 ${x + 4.600 * w} 40.500`, INK, 2.300); if (o.lash) line(g, `M${x - 4.800 * w} 42 L${x - 6.500 * w} 40.500`, INK, 1.600);
  }
  if (o.stern) { line(g, 'M41 36.500 L51 38.500', INK, 2.600); line(g, 'M67.500 36 L59.500 38.500', INK, 2.600); } else { line(g, 'M42 35.500 Q46 33.500 50.500 35', '#4a3345', 1.700); line(g, 'M59 35 Q63 33.500 66.500 35.500', '#4a3345', 1.700); }
  line(g, 'M57 49.500 L58 50.500', '#c98672', 1.500);
  if (o.cast) form(g, ell(55, 55, 2.600, 2.200), '#a33a45', '#7d2236', 1, 1.300); else line(g, o.stern ? 'M52 55 L58.500 54.500' : 'M51.500 53.500 Q55.500 57 59.500 53.300', o.lash ? '#c4362b' : '#7d3a3e', 1.900);
}

const HERO = {
  // 무당 연화: 색동 소매, 남색 쾌자, 전립, 칠성방울
  mudang(g, p) {
    line(g, `M36 46 C28 58 ${27 - p.sway * 3} 72 ${26 - p.sway * 6} 86`, INK, 11); line(g, `M36 46 C28 58 ${27 - p.sway * 3} 72 ${26 - p.sway * 6} 86`, '#3a2c48', 7);
    for (const t of [56, 64, 72, 80]) line(g, `M${31 - (t - 50) * .13 - p.sway * (t - 50) * .13} ${t} l5 3`, '#17111f', 1.600);
    form(g, `M${22 - p.sway * 6} 85 l9 1 l2 13 l-6 -3 l-7 4Z`, '#e5483a', '#99223a', 2, 2);
    leg(g, 44, p.s, p.l1, ['#fffaf0', '#c9bccd'], ['#e5483a', '#99223a']); leg(g, 58, -p.s, p.l2, ['#fffaf0', '#c9bccd'], ['#e5483a', '#99223a']);
    const q = p.sway * 3;
    form(g, `M38 74 Q50 70 64 74 L${77 - q} 100 Q${64 - q} 107 50 105 Q${36 - q} 107 ${25 - q} 100Z`, '#e8503c', '#9a2438', 8, 2.600);
    for (const [a, b] of [[43, 35], [50, 48], [57, 62]]) line(g, `M${a} 80 Q${(a + b) / 2} 92 ${b - q} 102`, '#8a1f35', 1.700);
    line(g, `M${27 - q} 98.500 Q${38 - q} 104 50 102.300 Q${64 - q} 104 ${75 - q} 98.500`, '#ffd968', 2.600);
    form(g, `M37 60 Q50 55 65 60 L66 76 Q51 80 36 76Z`, '#fffaf0', '#cfbfca', 5, 2.400);
    // 쾌자 앞자락
    form(g, `M37 60 L46 58 L47 78 L${43 - q * 1.300} 98 L${29 - q * 1.300} 94 L36 76Z`, '#35508c', '#1f2c5a', 5, 2.400); form(g, `M65 60 L57 58 L57 78 L${62 - q * 1.300} 98 L${74 - q * 1.300} 93 L66 76Z`, '#2c4379', '#1f2c5a', 4, 2.400);
    line(g, `M46 59 L47 78 L${43 - q * 1.300} 96.500`, '#ffd968', 1.700); line(g, `M57 59 L57 78 L${62 - q * 1.300} 96.500`, '#ffd968', 1.700);
    line(g, 'M46 58 L52 66 L58 58', '#e5483a', 2.600);
    form(g, 'M35 74 Q51 80 67 74 L67 80 Q51 86 35 80Z', '#e5483a', '#99223a', 2, 2.200); form(g, `M49 79 L55 79 L${58 - q} 95 L${51 - q} 94Z`, '#e5483a', '#99223a', 2, 2); form(g, ell(52, 79.500, 4, 3.600), '#ffd968', '#c78a35', 1.500, 1.800);
    const SD = ['#ffd968', '#3f9c7d', '#e5483a', '#4d7fc4', '#f7a7a0'];
    if (p.cast) sleeve(g, 38, 66, 22, 52, 15, ['#fffaf0', '#cfbfca'], '#e5483a', SD); else sleeve(g, 38, 66, 25 - p.s * 5, 80, 13, ['#fffaf0', '#cfbfca'], '#e5483a', SD); hand(g, p.cast ? 19 : 24 - p.s * 5, p.cast ? 50 : 83);
    g.save(); g.translate(0, p.head); face(g, { ...p, iris: '#a8513a', lash: 1 });
    form(g, 'M31 42 Q27 21 50 20 Q75 20 72 41 Q69 31 61 28 Q55 35 41 35 Q36 37 35 47 Q32 47 31 42Z', '#4a3858', '#241a30', 3, 2.200); line(g, 'M39 29 Q46 24 54 25', '#7c648f', 2);
    line(g, 'M70 38 Q73 47 70 55', INK, 4.400); line(g, 'M70 38 Q73 47 70 55', '#3a2c48', 2);
    // 전립
    form(g, 'M21 27 Q50 12 80 26 Q77 34 50 30 Q25 35 21 27Z', '#3c3050', '#1c1428', 4, 2.500); line(g, 'M25 28.300 Q50 22 76 27.800', '#e5483a', 2);
    form(g, 'M33 23 Q34 5 50 5 Q66 5 68 23 Q50 28 33 23Z', '#544269', '#2a1f3a', 6, 2.500); line(g, 'M33.500 21 Q50 26 67.500 21', '#e5483a', 4); line(g, 'M33.500 19 Q50 24 67.500 19', '#ffd968', 1.400);
    line(g, `M52 6 Q${36 - p.sway * 3} -3 ${24 - p.sway * 5} 8`, INK, 6.500); line(g, `M52 6 Q${36 - p.sway * 3} -3 ${24 - p.sway * 5} 8`, '#3f9c7d', 3.600); form(g, ell(24 - p.sway * 5, 9, 5, 6.500, .5), '#4fb393', '#25695f', 2, 1.900); dot(g, 24 - p.sway * 5, 9.500, 2.200, 3, '#35508c');
    form(g, ell(51, 5, 4, 3.600), '#ffe9a0', '#d99a3c', 1.500, 1.800);
    for (const [x, y] of [[62, 19], [66.500, 23], [60, 24.500]]) form(g, ell(x, y, 3.600, 3.300), '#ff8f86', '#d14a5c', 1.200, 1.200); dot(g, 63, 22, 1.700, 1.700, '#ffe59a');
    for (let i = 0; i < 5; i++) dot(g, 74 - i * .5 + p.sway * -.4 * i, 31 + i * 4.300, 1.700, 1.700, ['#ffd968', '#e5483a'][i % 2]);
    g.restore();
    const hx = p.cast ? 82 : 76 + p.s * 3, hy = p.cast ? 50 : 76; sleeve(g, 63, 66, hx, hy, 14, ['#fffaf0', '#cfbfca'], '#e5483a', SD);
    // 방울
    g.save(); g.translate(hx + 2, hy); g.rotate(p.cast ? .35 : .15 + p.sway * .1); line(g, 'M0 6 L0 -14', INK, 6); line(g, 'M0 6 L0 -14', '#d99a3c', 3); line(g, `M0 7 q-5 8 -2 15 M0 7 q4 8 3 16`, '#e5483a', 2.400); for (const [x, y] of [[-6, -13], [6, -13], [-4, -20], [4, -20], [0, -26]]) { form(g, ell(x, y, 4, 4), '#ffe07a', '#c98a35', 1.500, 1.700); line(g, `M${x - 1.500} ${y + 1.500} l3 0`, INK, 1.200); } g.restore(); hand(g, hx + 2, hy);
  },
  // 선비 유생: 흰 도포, 비치는 갓, 구슬 갓끈, 산수화 부채
  seonbi(g, p) {
    const q = p.sway * 3.500, W = ['#fdfdf4', '#b9c6d6'], BL = ['#4d86c6', '#2a4b85'];
    form(g, `M35 64 L${22 - q * 2} 99 Q${34 - q} 106 48 102Z`, '#dfe8ee', '#97a9c2', 5, 2.400);
    leg(g, 44, p.s, p.l1, ['#eef2f4', '#a9b6c8'], ['#3c3549', '#1c1726']); leg(g, 58, -p.s, p.l2, ['#eef2f4', '#a9b6c8'], ['#3c3549', '#1c1726']);
    form(g, `M36 60 Q50 55 66 60 L${76 - q} 101 Q${62 - q} 107 50 105 Q${36 - q} 107 ${26 - q} 101Z`, W[0], W[1], 8, 2.600);
    line(g, `M55 78 Q57 92 ${55 - q} 104`, '#8d9db8', 1.900); line(g, `M42 82 Q38 92 ${37 - q} 102 M64 82 Q68 92 ${68 - q} 101`, '#b1bfd0', 1.600); line(g, `M${28 - q} 99.500 Q${40 - q} 105 50 103 Q${62 - q} 105 ${74 - q} 99.500`, BL[0], 2.200);
    line(g, 'M45 58 L55 73 L60 58', BL[1], 5); line(g, 'M45 58 L55 73 L60 58', '#fff', 2.200);
    form(g, 'M35 75 Q51 80 68 75 L68 79.500 Q51 85 35 79.500Z', BL[0], BL[1], 2, 2);
    for (const d of [0, 6]) { line(g, `M${48 + d} 80 Q${48 + d - q} 88 ${47 + d - q * 1.200} 93`, INK, 4); line(g, `M${48 + d} 80 Q${48 + d - q} 88 ${47 + d - q * 1.200} 93`, BL[0], 2); form(g, `M${44.500 + d - q * 1.200} 92 l5 0 l1 9 l-7 0Z`, BL[0], BL[1], 1.500, 1.600); }
    const bx = p.cast ? 21 : 25 - p.s * 4, by = p.cast ? 60 : 78; sleeve(g, 38, 66, bx, by, 21, W, BL[0]); hand(g, bx - 1, by + 1);
    g.save(); g.translate(0, p.head); face(g, { ...p, iris: '#3f77b8' });
    form(g, 'M31 41 Q29 24 50 23 Q74 24 72 40 Q70 33 66 30 Q50 33 37 30 Q35 38 35 46 Q31 46 31 41Z', '#43344f', '#211830', 3, 2); 
    form(g, 'M34 27 Q51 33 69 27 L69 31.500 Q51 37 34 31.500Z', '#2e2539', '#15101c', 1.500, 1.500); form(g, ell(52, 31.500, 2.600, 2.400), '#8fd6bd', '#3b8a78', 1, 1.300);
    // 갓: 양태는 살짝 비친다
    g.globalAlpha = .9; form(g, 'M8 25 Q50 9 93 25 Q88 33.500 50 30 Q13 33.500 8 25Z', '#3b3249', '#17111f', 4, 2.500); g.globalAlpha = 1; line(g, 'M15 25.500 Q50 14.500 86 25.500', '#6f6285', 1.500);
    form(g, 'M36 21 L39 1.500 Q51 -2 63 1.500 L66 21 Q51 26.500 36 21Z', '#4a3f5b', '#211a2d', 6, 2.500); line(g, 'M42 4 L40 20', '#7d7095', 1.800); line(g, 'M36.500 19 Q51 24.500 65.500 19', BL[0], 2.800);
    for (let i = 0; i < 8; i++) { const t = i / 7, x = 35 + t * 15, y = 34 + Math.sin(t * 1.570) * 29; dot(g, x - p.sway * t, y, 2, 2, INK); dot(g, x - p.sway * t, y, 1.300, 1.300, i % 2 ? '#ffd968' : '#4d86c6'); }
    g.restore();
    const hx = p.cast ? 84 : 76 + p.s * 3, hy = p.cast ? 54 : 74; sleeve(g, 64, 66, hx, hy, 20, W, BL[0]);
    g.save(); g.translate(hx + 1, hy); g.rotate(p.cast ? .5 : -.05 + p.sway * .06); form(g, 'M0 3 L-19 -15 Q0 -35 19 -15Z', '#fdf6e0', '#d4b8a5', 4, 2.300); g.save(); g.clip(new Path2D('M0 3 L-19 -15 Q0 -35 19 -15Z')); g.fillStyle = '#5b9ac0'; g.fill(new Path2D('M-20 -14 L-9 -23 L-2 -16 L7 -25 L20 -14 L10 -8 Q0 -14 -10 -8Z')); dot(g, 9, -26, 2.500, 2.500, '#e5483a'); g.restore(); line(g, 'M0 2 L-10 -21 M0 2 L0 -25 M0 2 L10 -21', '#8a6a5c', 1.200); g.restore(); hand(g, hx + 1, hy);
  },
  // 검객 무진: 붉은 머리띠, 묶은 머리, 어깨 갑옷, 환도
  geomgaek(g, p) {
    const q = p.sway * 3, N = ['#46558f', '#242c58'], R = ['#e5483a', '#99223a'];
    ribbon(g, 40, 62, 34, p.sway, R, 8);
    line(g, `M36 28 C20 26 ${17 - p.sway * 3} 40 ${15 - p.sway * 6} 58`, INK, 14); line(g, `M36 28 C20 26 ${17 - p.sway * 3} 40 ${15 - p.sway * 6} 58`, '#32263f', 10); line(g, `M34 26 C20 25 ${15 - p.sway * 3} 38 ${13 - p.sway * 6} 52`, '#5b476e', 2.500);
    leg(g, 43, p.s, p.l1, ['#3b3552', '#211c33'], ['#8a5a3c', '#4f2f2b']); leg(g, 59, -p.s, p.l2, ['#3b3552', '#211c33'], ['#8a5a3c', '#4f2f2b']);
    form(g, `M37 74 Q51 70 65 74 L${75 - q} 97 L${66 - q} 103 L${58 - q} 97 L50 104 L${42 - q} 97 L${33 - q} 102 L${27 - q} 96Z`, N[0], N[1], 7, 2.600); line(g, `M50 82 L50 101 M42 82 L${40 - q} 95 M59 82 L${62 - q} 95`, '#1b2145', 1.800);
    form(g, 'M36 60 Q50 55 66 60 L66 78 Q51 82 36 78Z', N[0], N[1], 6, 2.500); line(g, 'M44 58 L55 74 L61 58', INK, 5.500); line(g, 'M44 58 L55 74 L61 58', '#f3ead8', 3);
    form(g, 'M35 73 Q51 78 67 73 L67 81.500 Q51 87 35 81.500Z', '#a86b43', '#5d3330', 3, 2.300); form(g, 'M47 75.500 L56 75.500 L56 84.500 L47 84.500Z', '#ffd968', '#c08033', 2, 1.900); form(g, 'M50 78.500 L53 78.500 L53 81.500 L50 81.500Z', '#a86b43', '#5d3330', 0, 1.200);
    const bx = p.cast ? 24 : 28 - p.s * 5, by = p.cast ? 74 : 82; sleeve(g, 38, 67, bx, by, 8, N, '#8a5a3c'); hand(g, bx - 1, by + 2);
    form(g, 'M27 66 Q29 56 42 58 L44 68 Q36 74 27 72Z', '#c5503c', '#7a2435', 3, 2.300); line(g, 'M29 68 Q36 70 43 65', '#ffd968', 1.700); dot(g, 35, 63, 1.600, 1.600, '#ffd968');
    // 목도리
    form(g, 'M36 57 Q51 66 67 57 Q70 64 62 67 Q50 71 39 67 Q33 63 36 57Z', R[0], R[1], 4, 2.300);
    g.save(); g.translate(0, p.head); face(g, { ...p, iris: '#c9852f', stern: 1 }); line(g, 'M65 47.500 L69 53.500', '#c4685c', 1.700);
    form(g, 'M31 43 Q26 19 50 17 Q76 17 73 41 Q71 35 68 32 L66 38 L61 31 L57 38 L51 31 L44 38 L42 32 Q36 37 35 47 Q32 47 31 43Z', '#4b3a5b', '#231a30', 4, 2.300); line(g, 'M40 24 Q48 20 57 21.500', '#7c668f', 2.200);
    ribbon(g, 33, 30, 25, p.sway, R, 4); ribbon(g, 33, 32, 19, -p.sway, R, 3.500);
    form(g, 'M31.500 28 Q51 21 72 28.500 L72.500 34 Q51 27 31.500 34Z', R[0], R[1], 2, 2.200); form(g, ell(55, 28, 3.400, 3), '#ffd968', '#c08033', 1.200, 1.500);
    form(g, 'M34 25 Q28 15 37 12 Q46 12 45 20Z', '#4b3a5b', '#231a30', 3, 2.200); line(g, 'M35 24 L44 20.500', '#e5483a', 3.200); g.restore();
    const hx = p.cast ? 83 : 75 + p.s * 3, hy = p.cast ? 58 : 78;
    g.save(); g.translate(hx + 1, hy); g.rotate(p.cast ? 1.150 : .42 + p.sway * .05); form(g, 'M-3 -7 Q-5 -30 5 -47 Q8 -28 3.500 -7Z', '#f4f8fa', '#8ba3bf', 3, 2.200); line(g, 'M0 -10 Q-.5 -28 4 -40', '#c6d6e2', 1.400); form(g, ell(0, -6, 7.500, 3), '#ffd968', '#c08033', 1.500, 1.900); line(g, 'M0 -3 L0 10', INK, 7); line(g, 'M0 -3 L0 10', '#99223a', 4); line(g, 'M-1.500 0 l3 2 M-1.500 4 l3 2', '#ffd968', 1.200); line(g, `M0 10 q${-5 - p.sway * 2} 4 -5 11`, '#e5483a', 2.400); g.restore();
    sleeve(g, 64, 67, hx, hy, 8, N, '#8a5a3c'); hand(g, hx + 1, hy);
  }
  ,
  // 사냥꾼 산이: 털모자, 털조끼, 등에 멘 화살통, 각궁
  hunter(g, p) {
    const q = p.sway * 3, B = ['#a8693f', '#643631'], F = ['#f2dfc0', '#bd9c8c'];
    g.save(); g.translate(31, 70); g.rotate(-.42); for (const x of [-5, 0, 5]) { line(g, `M${x} -20 L${x} -34`, INK, 4); line(g, `M${x} -20 L${x} -34`, '#d9b27c', 1.800); form(g, `M${x - 3.500} -36 L${x} -42 L${x + 3.500} -36 L${x + 2.500} -28 L${x - 2.500} -28Z`, x ? '#e5483a' : '#fff3d6', x ? '#99223a' : '#cdb5a8', 1, 1.500); } form(g, 'M-9 -23 L9 -23 L7 18 L-7 18Z', '#8a5138', '#4d2a2e', 4, 2.300); line(g, 'M-8 -14 L8 -14', '#ffd968', 2.400); g.restore();
    leg(g, 43, p.s, p.l1, ['#7a7f63', '#474c48'], ['#8a5a3c', '#4f2f2b']); leg(g, 59, -p.s, p.l2, ['#7a7f63', '#474c48'], ['#8a5a3c', '#4f2f2b']);
    form(g, `M37 74 Q51 70 65 74 L${74 - q} 97 Q${62 - q} 103 50 101 Q${38 - q} 103 ${28 - q} 97Z`, '#5f8068', '#33504f', 7, 2.600); line(g, `M50 80 L${49 - q * .5} 100`, '#33504f', 1.900);
    form(g, 'M36 60 Q50 55 66 60 L67 80 Q51 85 35 80Z', '#6f9276', '#3b5a55', 6, 2.500); line(g, 'M45 58 L53 69 L60 58', '#fff3d6', 3);
    form(g, 'M36 60 L46 58 L45 90 Q36 91 32 86Z', B[0], B[1], 4, 2.300); form(g, 'M66 60 L58 58 L59 90 Q67 91 71 86Z', B[0], B[1], 3, 2.300);
    for (const d of ['M46 59 Q43 74 45 90', 'M58 59 Q61 74 59 90']) { line(g, d, INK, 7.500); line(g, d, F[1], 5); line(g, d, F[0], 3); }
    line(g, 'M34 78 Q51 84 69 78', INK, 7); line(g, 'M34 78 Q51 84 69 78', '#d9a052', 3.800);
    const bx = p.cast ? 34 : 28 - p.s * 5, by = p.cast ? 64 : 82; sleeve(g, 38, 67, bx, by, 8, ['#6f9276', '#3b5a55'], '#a8693f'); hand(g, bx - 1, by + 2);
    g.save(); g.translate(0, p.head); face(g, { ...p, iris: '#5d8a4a' }); for (const [x, y] of [[40, 49], [43, 51.500], [65, 49.500]]) dot(g, x, y, .9, .9, '#c98672');
    form(g, 'M31 42 Q28 26 50 24 Q74 24 72 41 Q68 33 62 33 L57 38 L51 32 L45 38 L41 34 Q36 38 35 47 Q32 47 31 42Z', '#8a5a3c', '#50302f', 3, 2.200);
    form(g, `M30 28 Q22 38 ${25 - p.sway * 2} 52 Q31 55 35 49 Q34 38 37 30Z`, B[0], B[1], 3, 2.300); form(g, 'M28 27 Q30 5 51 5 Q73 5 74 27 Q51 20 28 27Z', B[0], B[1], 7, 2.600);
    const Z = 'M27 29 Q51 19 76 29'; line(g, Z, INK, 13); line(g, Z, F[1], 9); g.save(); g.translate(0, -1.500); line(g, Z, F[0], 5.500); g.restore(); for (let i = 0; i < 7; i++) line(g, `M${31 + i * 7} ${28 - Math.sin((i + .5) / 7 * 3.140) * 5} l-1.500 4`, F[1], 1.500); form(g, ell(51, 5, 6, 5.500), F[0], F[1], 2, 2.200); g.restore();
    const hx = p.cast ? 82 : 76 + p.s * 3, hy = p.cast ? 62 : 76; g.save(); g.translate(hx + 1, hy); g.rotate(p.cast ? 0 : .25 + p.sway * .05);
    const bow = 'M-7 -29 Q-1 -30 2 -20 Q11 -10 5 0 Q11 10 2 20 Q-1 30 -7 29'; line(g, p.cast ? 'M-7 -28 L-36 2 L-7 28' : 'M-7 -28 L-7 28', '#fff3d6', 1.500); line(g, bow, INK, 7.500); line(g, bow, '#c0703c', 4.200); line(g, 'M5 -4 L5 4', '#e5483a', 5); if (p.cast) { line(g, 'M-36 2 L14 1', INK, 4); line(g, 'M-36 2 L14 1', '#d9b27c', 2); form(g, 'M12 -3.500 L21 1 L12 5.500Z', '#eef4f8', '#8fa6bd', 1, 1.500); } g.restore();
    sleeve(g, 64, 67, hx, hy, 8, ['#6f9276', '#3b5a55'], '#a8693f'); hand(g, hx + 1, hy);
  },
  // 약초꾼 달래: 머릿수건, 연두 저고리, 약초 바구니, 쑥 다발
  herb(g, p) {
    const q = p.sway * 3, Y = ['#d9ec9a', '#8fae6a'], K = ['#b0567a', '#6b2c56'];
    g.save(); g.translate(29, 68); g.rotate(-.12 + p.sway * .03); for (const [x, y, r] of [[-9, -20, -.5], [-2, -25, -.1], [6, -23, .3], [11, -18, .7]]) { g.save(); g.translate(x, y); g.rotate(r); form(g, 'M0 8 Q-7 -2 0 -13 Q7 -2 0 8Z', '#7cc06a', '#3d7f58', 2, 1.700); line(g, 'M0 6 L0 -8', '#3d7f58', 1.200); g.restore(); } dot(g, -5, -22, 3, 3, '#ffe27a'); dot(g, 8, -25, 2.800, 2.800, '#f7a7c0'); form(g, 'M-17 -15 L15 -15 L11 20 Q-2 25 -13 20Z', '#d9a860', '#8e5a3c', 5, 2.500); for (const y of [-7, 2, 11]) line(g, `M${-15 + (y + 7) * .15} ${y} Q-1 ${y + 4} ${13 - (y + 7) * .15} ${y}`, '#8e5a3c', 1.700); g.restore();
    leg(g, 44, p.s, p.l1, ['#fffaf0', '#cdbdc9'], ['#e9d3a0', '#a07a5a']); leg(g, 58, -p.s, p.l2, ['#fffaf0', '#cdbdc9'], ['#e9d3a0', '#a07a5a']);
    form(g, `M38 70 Q51 66 64 70 L${77 - q} 99 Q${64 - q} 106 50 104 Q${36 - q} 106 ${25 - q} 99Z`, K[0], K[1], 8, 2.600); for (const [a, b] of [[43, 35], [50, 49], [57, 63]]) line(g, `M${a} 77 Q${(a + b) / 2} 90 ${b - q} 101`, K[1], 1.700);
    form(g, `M42 74 Q51 77 60 74 L${64 - q} 95 Q${51 - q} 100 ${38 - q} 95Z`, '#fff6e2', '#d6bfc0', 5, 2.200); dot(g, 51 - q * .7, 88, 3, 3, '#7cc06a');
    form(g, 'M37 60 Q51 55 65 60 L66 74 Q51 79 36 74Z', Y[0], Y[1], 5, 2.500); line(g, 'M45 58 L53 68 L60 58', '#fff', 3.400); line(g, 'M53 67 L51 73', INK, 6); line(g, `M53 68 Q48 76 ${46 - q} 86 M53 68 Q57 75 ${55 - q} 83`, INK, 6); line(g, `M53 68 Q48 76 ${46 - q} 86 M53 68 Q57 75 ${55 - q} 83`, '#e5486a', 3.200);
    const bx = p.cast ? 23 : 26 - p.s * 5, by = p.cast ? 56 : 80; sleeve(g, 38, 66, bx, by, 11, Y, '#e5486a'); hand(g, bx - 1, by + 1);
    g.save(); g.translate(0, p.head); line(g, `M35 48 Q28 58 ${30 - p.sway * 3} 70`, INK, 10.500); line(g, `M35 48 Q28 58 ${30 - p.sway * 3} 70`, '#6b4638', 6.500); dot(g, 30 - p.sway * 3, 70, 4, 3.400, '#e5486a');
    face(g, { ...p, iris: '#7a9a3c', lash: 1 }); form(g, 'M31 43 Q27 22 50 21 Q75 21 72 42 Q70 34 63 31 Q53 38 40 36 Q36 39 35 48 Q32 48 31 43Z', '#83563f', '#4d2e2e', 3, 2.200);
    form(g, 'M27 32 Q30 8 52 8 Q74 9 75 31 Q64 22 50 23 Q35 24 27 32Z', '#fff8e6', '#d3bfc4', 6, 2.500); line(g, 'M30 28 Q42 18 53 18 Q66 18 73 27', '#e5486a', 2); form(g, `M30 28 Q18 28 ${15 - p.sway * 2} 38 Q23 41 29 35Z`, '#fff8e6', '#d3bfc4', 2, 2.200); form(g, `M30 30 Q22 36 ${22 - p.sway * 2} 47 Q30 46 33 36Z`, '#fff8e6', '#d3bfc4', 2, 2.200);
    for (let i = 0; i < 5; i++) dot(g, 63 + Math.cos(i * 1.257) * 3.700, 17 + Math.sin(i * 1.257) * 3.700, 2.700, 2.700, '#ffb3c8'); dot(g, 63, 17, 2.200, 2.200, '#ffd968'); g.restore();
    const hx = p.cast ? 81 : 75 + p.s * 3, hy = p.cast ? 48 : 76; g.save(); g.translate(hx + 1, hy); g.rotate(p.cast ? .3 : .2 + p.sway * .06); for (const r of [-.5, -.17, .17, .5]) { g.save(); g.rotate(r); line(g, 'M0 4 L0 -16', '#3d7f58', 2); form(g, 'M0 -10 Q-7 -16 -3 -21 Q-5 -27 0 -31 Q5 -27 3 -21 Q7 -16 0 -10Z', '#8fd07a', '#3d7f58', 2, 1.700); g.restore(); } form(g, 'M-4 -5 L4 -5 L3 0 L-3 0Z', '#e5486a', '#8a2450', 1, 1.500); g.restore(); sleeve(g, 64, 66, hx, hy, 11, Y, '#e5486a'); hand(g, hx + 1, hy);
  },
  // 꼬마 도깨비 두리: 외뿔, 삐친 머리, 호피 옷, 가시 방망이
  duri(g, p) {
    const old = SKIN, q = p.sway * 3, T = ['#f7b04c', '#b8623a']; SKIN = ['#86cfd6', '#437f9e'];
    leg(g, 43, p.s, p.l1, SKIN, ['#d9a860', '#8e5a3c']); leg(g, 59, -p.s, p.l2, SKIN, ['#d9a860', '#8e5a3c']);
    form(g, 'M37 61 Q50 56 65 61 L67 80 Q51 86 35 80Z', SKIN[0], SKIN[1], 6, 2.500);
    form(g, `M36 60 L46 59 Q56 70 67 74 L${74 - q} 97 L${66 - q} 93 L${59 - q} 100 L${51 - q} 94 L${43 - q} 100 L${36 - q} 93 L${28 - q} 97 L35 76Z`, T[0], T[1], 7, 2.600); for (const d of ['M39 66 l6 3', 'M37 76 l7 1', `M${35 - q * .5} 86 l7 -2`, `M${50 - q * .5} 88 l2 -7`, `M${65 - q * .5} 87 l-6 -3`, 'M61 78 l-5 1']) line(g, d, INK, 3); line(g, 'M34 78 Q51 84 69 78', INK, 7); line(g, 'M34 78 Q51 84 69 78', '#8a5138', 3.600);
    for (let i = 0; i < 5; i++) form(g, ell(41 + i * 5.500, 62 + Math.sin((i + .5) / 5 * 3.140) * 5, 3, 3), '#fff3d6', '#c9ab9a', 1, 1.500);
    const arm = (x, y, hx, hy) => { const d = `M${x} ${y} Q${(x + hx) / 2 - 2} ${(y + hy) / 2 + 3} ${hx} ${hy}`; line(g, d, INK, 13); line(g, d, SKIN[1], 9); g.save(); g.translate(-1, -1.500); line(g, d, SKIN[0], 5.500); g.restore(); form(g, ell(hx, hy, 5.500, 5.200), SKIN[0], SKIN[1], 2, 2.200); };
    const hx = p.cast ? 78 : 75 + p.s * 3, hy = p.cast ? 80 : 74; arm(38, 66, p.cast ? 28 : 27 - p.s * 5, p.cast ? 60 : 81);
    g.save(); g.translate(0, p.head); form(g, 'M31 38 Q19 36 17 44 Q24 51 33 48Z', SKIN[0], SKIN[1], 2, 2.200); face(g, { ...p, iris: '#d9782c' }); form(g, 'M55 55.500 L57.500 60 L60 55Z', '#fff', '#dcd0d8', 0, 1.300);
    form(g, `M31 45 Q25 36 ${20 - p.sway * 2} 34 Q26 30 28 27 Q22 22 ${19 - p.sway * 2} 17 Q29 18 34 15 Q35 8 ${33 - p.sway} 3 Q43 7 48 11 Q55 5 63 4 Q62 11 66 15 Q74 15 80 19 Q74 24 74 30 Q76 36 73 43 Q70 36 66 33 L62 39 L56 32 L50 39 L44 33 L40 40 Q36 39 35 48 Q32 49 31 45Z`, '#f0603c', '#9a2438', 5, 2.500); line(g, 'M38 20 Q46 15 54 18', '#ffa27a', 2.300);
    form(g, 'M50 20 Q51 8 58 -4 Q65 8 64 20 Q57 24 50 20Z', '#fff0c4', '#c99a6c', 4, 2.400); line(g, 'M52 15 Q57 18 63 14 M54 8 Q58 10 62 7', '#c99a6c', 1.700); g.restore();
    g.save(); g.translate(hx + 1, hy); g.rotate(p.cast ? 1.500 : .35 + p.sway * .06); line(g, 'M0 9 L0 -10', INK, 8); line(g, 'M0 9 L0 -10', '#8a5138', 4.500); form(g, 'M-5 -8 L-10 -38 Q0 -47 10 -38 L5 -8Z', '#a87345', '#643631', 5, 2.500); for (const [x, y] of [[-6, -34], [4, -37], [-1, -27], [6, -25], [-4, -17], [3, -15]]) form(g, ell(x, y, 2.700, 2.600), '#fff3d6', '#b99b90', 1, 1.400); line(g, 'M-5 -9 L5 -9', '#ffd968', 3); g.restore(); arm(64, 66, hx, hy);
    SKIN = old;
  },
  // 광대 탈이: 이마에 걸친 붉은 탈, 삼색 띠, 길게 늘어진 흰 한삼
  gwangdae(g, p) {
    const q = p.sway * 3.500, W = ['#fffaf0', '#cdbfca'], R = ['#e5483a', '#99223a'], Y = ['#ffd968', '#c78a35'], B = ['#4d86c6', '#2a4b85'];
    ribbon(g, 38, 78, 30, p.sway, B, 6); ribbon(g, 38, 80, 24, -p.sway, Y, 5);
    leg(g, 43, p.s, p.l1, W, ['#3c3549', '#1c1726']); leg(g, 59, -p.s, p.l2, W, ['#3c3549', '#1c1726']);
    form(g, `M37 74 Q51 70 65 74 L${75 - q} 95 Q${63 - q} 102 51 98 Q${39 - q} 102 ${27 - q} 95Z`, W[0], W[1], 7, 2.600); line(g, `M50 80 L${50 - q * .5} 97`, '#b9a9bb', 1.800);
    form(g, 'M36 60 Q50 55 66 60 L67 79 Q51 84 35 79Z', W[0], W[1], 6, 2.500);
    form(g, 'M36 60 L45 58 L44 84 Q37 85 33 82Z', B[0], B[1], 4, 2.200); form(g, 'M66 60 L58 58 L60 84 Q67 85 70 82Z', B[0], B[1], 3, 2.200);
    line(g, 'M41 59 L62 80', INK, 7.500); line(g, 'M41 59 L62 80', R[0], 4.500); line(g, 'M62 59 L41 80', INK, 7.500); line(g, 'M62 59 L41 80', Y[0], 4.500);
    form(g, 'M34 76 Q51 82 68 76 L68 82 Q51 88 34 82Z', R[0], R[1], 2, 2.200); form(g, ell(51.500, 70, 4, 3.800), Y[0], Y[1], 1.500, 1.800);
    const bx = p.cast ? 17 : 24 - p.s * 5, by = p.cast ? 42 : 79; sleeve(g, 38, 66, bx, by, p.cast ? 24 : 19, W, R[0], [B[0], Y[0], R[0]]);
    g.save(); g.translate(0, p.head); face(g, { ...p, iris: '#8a5fb8' }); dot(g, 41.500, 50.500, 3.600, 3.400, '#e5604c'); dot(g, 66.500, 50.500, 2.600, 3.200, '#e5604c');
    form(g, 'M31 43 Q26 21 50 20 Q76 20 72 42 Q70 33 64 32 L59 37 L52 32 L46 37 L41 33 Q36 38 35 48 Q32 48 31 43Z', '#4a3858', '#241a30', 3, 2.200);
    form(g, 'M29 29 Q50 18 74 29 L74 35 Q51 26 30 35Z', '#fffaf0', '#cdbfca', 2, 2.200); ribbon(g, 31, 32, 20, p.sway, W, 4);
    // 비스듬히 걸친 탈
    g.save(); g.translate(44, 14); g.rotate(-.3 + p.sway * .03); g.drawImage(S.tal.c, -20, -21, 38, 45.600); g.restore();
    for (const [x, y, c] of [[64, 17, Y[0]], [69, 21, R[0]], [61, 22, B[0]]]) form(g, ell(x, y, 3.800, 3.500), c, '#5d3330', 1, 1.500); g.restore();
    const hx = p.cast ? 88 : 77 + p.s * 4, hy = p.cast ? 38 : 77; sleeve(g, 64, 66, hx, hy, p.cast ? 25 : 20, W, R[0], [B[0], Y[0], R[0]]);
  },
  // 어부 바우: 볕에 탄 얼굴, 삿갓, 짚 도롱이, 허리에 찬 물고기, 작살
  eobu(g, p) {
    const old = SKIN, q = p.sway * 3, T = ['#e2bd74', '#9a6a3c'], N = ['#3f7f98', '#244c68']; SKIN = ['#efbf92', '#bd7a58'];
    form(g, `M36 60 L${20 - q} 88 L${27 - q} 87 L${27 - q} 95 L${35 - q} 90 L46 92 L48 60Z`, T[0], T[1], 5, 2.400);
    for (const [x, s, l] of [[43, p.s, p.l1], [59, -p.s, p.l2]]) { leg(g, x, s, l, SKIN, ['#e9d3a0', '#a07a5a']); }
    form(g, `M37 74 Q51 70 65 74 L${73 - q} 93 Q${66 - q} 97 ${55 - q * .6} 95 L51 86 L${47 - q * .6} 95 Q${36 - q} 97 ${29 - q} 93Z`, N[0], N[1], 6, 2.500);
    form(g, 'M36 60 Q50 55 66 60 L67 79 Q51 84 35 79Z', '#f3ead8', '#c0ab9f', 6, 2.500); line(g, 'M45 58 L53 70 L60 58', N[0], 4); 
    // 도롱이: 어깨를 덮은 짚
    form(g, `M50 56 Q34 56 29 68 L${27 - q * .3} 79 L33 75 L36 81 L40 74 L45 79 L47 66Z`, T[0], T[1], 4, 2.300); form(g, `M53 56 Q68 56 73 67 L${75 - q * .3} 78 L69 75 L66 80 L62 74 L58 78 L55 66Z`, T[0], T[1], 4, 2.300);
    line(g, 'M40 60 L35 73 M46 60 L42 72 M59 60 L62 72 M65 61 L69 72', T[1], 1.600);
    line(g, 'M34 79 Q51 85 69 79', INK, 7); line(g, 'M34 79 Q51 85 69 79', '#c0703c', 3.800);
    g.save(); g.translate(40 - q * .4, 82); g.rotate(.15 + p.sway * .12); line(g, 'M0 0 L0 5', '#f3e6c4', 1.800); form(g, 'M0 3 Q8 9 3 19 L7 25 L-6 25 L-2 19 Q-8 9 0 3Z', '#8fd0e6', '#4a7fa8', 3, 2); dot(g, -.5, 8.500, 1.300, 1.500, INK); g.restore();
    const bx = p.cast ? 25 : 27 - p.s * 5, by = p.cast ? 58 : 82; sleeve(g, 38, 68, bx, by, 7, ['#f3ead8', '#c0ab9f'], N[0]); hand(g, bx - 1, by + 2);
    g.save(); g.translate(0, p.head); face(g, { ...p, iris: '#2f8a94', stern: 1 }); for (const [x, y] of [[48, 58], [52, 59.500], [56, 59], [60, 57]]) line(g, `M${x} ${y} l.6 1.600`, '#6b4638', 1.500);
    form(g, 'M31 43 Q27 24 50 22 Q75 22 72 41 Q70 34 65 32 L60 36 L54 31 L47 36 L41 33 Q36 38 35 48 Q32 48 31 43Z', '#5d4038', '#33232c', 3, 2.200); line(g, 'M34 34 Q35 52 45 60', '#c0703c', 1.900);
    // 삿갓
    form(g, 'M11 32 Q30 20 47 1 Q51 -3 55 1 Q72 20 91 31 Q72 39 50 36 Q28 39 11 32Z', '#eccb84', '#a87a44', 7, 2.600);
    for (const d of ['M50 1 Q38 20 24 33', 'M51 1 Q48 20 42 35', 'M52 1 Q58 20 62 35', 'M53 1 Q66 18 78 32']) line(g, d, '#a87a44', 1.600); line(g, 'M33 21 Q51 27 70 21', '#c79a58', 1.600); form(g, ell(51, 1, 4, 3), '#e5483a', '#99223a', 1, 1.700); g.restore();
    const hx = p.cast ? 77 : 76 + p.s * 3, hy = p.cast ? 58 : 76; g.save(); g.translate(hx + 1, hy); g.rotate(p.cast ? .62 : .12 + p.sway * .05);
    line(g, 'M0 26 L0 -34', INK, 6.500); line(g, 'M0 26 L0 -34', '#a8693f', 3.400); for (const d of ['M-7 -30 L-7 -44', 'M0 -32 L0 -49', 'M7 -30 L7 -44', 'M-7 -31 Q0 -26 7 -31']) { line(g, d, INK, 6); line(g, d, '#dfe9f0', 2.800); } line(g, 'M-2 -20 l4 2 M-2 -16 l4 2', '#e5483a', 2.200); g.restore();
    sleeve(g, 64, 68, hx, hy, 7, ['#f3ead8', '#c0ab9f'], N[0]); hand(g, hx + 1, hy); SKIN = old;
  },
  // 도사 우치: 상투와 망건, 구름무늬 청록 도포, 허리의 호리병, 구불구불한 지팡이
  dosa(g, p) {
    const q = p.sway * 3.500, C = ['#3fa79c', '#1f5a6b'], L = ['#fdf6e0', '#cdb9a8'], Y = ['#ffd968', '#c78a35'];
    ribbon(g, 38, 74, 32, p.sway, Y, 6); form(g, `M35 64 L${19 - q * 2} 97 Q${33 - q} 106 48 102Z`, '#2f8488', '#194a5a', 5, 2.400);
    leg(g, 44, p.s, p.l1, L, ['#6a4a78', '#3a2648']); leg(g, 58, -p.s, p.l2, L, ['#6a4a78', '#3a2648']);
    form(g, `M36 60 Q50 55 66 60 L${77 - q} 100 Q${66 - q} 105 ${57 - q * .5} 101 L52 82 L${46 - q * .8} 103 Q${34 - q} 105 ${25 - q} 100Z`, C[0], C[1], 8, 2.600); line(g, `M${27 - q} 98 Q${36 - q} 103 ${45 - q * .8} 100.500 M${59 - q * .5} 99 Q${67 - q} 102.500 ${75 - q} 98`, Y[0], 2.400);
    for (const [x, y] of [[36, 92], [67, 91]]) line(g, `M${x - 5 - q * .8} ${y} q0 -5 4 -4 q2 -4 5 0 q4 0 2 4Z`, '#c9f2e4', 1.600);
    line(g, 'M45 58 L53 74 L60 58', L[1], 6); line(g, 'M45 58 L53 74 L60 58', L[0], 3.400); form(g, 'M35 75 Q51 81 68 75 L68 80.500 Q51 86 35 80.500Z', Y[0], Y[1], 2, 2.200);
    g.save(); g.translate(63 - q * .4, 84); g.rotate(-.1 - p.sway * .12); line(g, 'M0 -3 V3', '#e5483a', 2.400); form(g, 'M0 2 Q6 3 4.500 8 Q10 12 7 18 Q0 23 -7 18 Q-10 12 -4.500 8 Q-6 3 0 2Z', '#d98a4a', '#8a4a34', 3, 2.200); line(g, 'M-4 9 H4', '#e5483a', 2); g.restore();
    const bx = p.cast ? 24 : 25 - p.s * 4, by = p.cast ? 48 : 78; sleeve(g, 38, 66, bx, by, 18, C, Y[0]);
    if (p.cast) { hand(g, bx - 1, by - 1); line(g, `M${bx - 1} ${by - 4} V${by - 13}`, INK, 5); line(g, `M${bx - 1} ${by - 4} V${by - 13}`, SKIN[0], 2.600); } else hand(g, bx - 1, by + 1);
    g.save(); g.translate(0, p.head); face(g, { ...p, iris: '#2f8f8a' });
    form(g, 'M31 43 Q27 22 50 20 Q75 21 72 41 Q71 36 69 33 L32 33 Q35 40 35 48 Q31 48 31 43Z', '#43344f', '#1f1830', 4, 2.300); line(g, 'M39 26 Q47 21 56 22.500', '#75628a', 2.200); line(g, `M34 40 Q31 52 ${33 - p.sway} 62`, INK, 4.200); line(g, `M34 40 Q31 52 ${33 - p.sway} 62`, '#43344f', 2);
    form(g, 'M31 29 Q51 25 72 29 L72.500 35.500 Q51 31 31 35.500Z', '#5a3f7a', '#2f2148', 2, 2.200); form(g, ell(54, 30.500, 3.600, 3.300), Y[0], Y[1], 1.200, 1.500);
    form(g, 'M43 19 Q38 8 47 5 Q44 -3 52 -5 Q61 -3 57 5 Q66 8 60 19Z', '#43344f', '#1f1830', 4, 2.300); form(g, 'M43 14 Q51 18 60 14 L60 19 Q51 23 43 19Z', '#e5483a', '#99223a', 1, 1.900); line(g, 'M36 10 L68 5', INK, 5); line(g, 'M36 10 L68 5', Y[0], 2.600); dot(g, 68, 5, 2.800, 2.800, '#7be3dc'); g.restore();
    const hx = p.cast ? 82 : 76 + p.s * 3, hy = p.cast ? 58 : 76; g.save(); g.translate(hx + 1, hy); g.rotate(p.cast ? .3 : .05 + p.sway * .05); const st = 'M0 32 Q-3 12 1 -4 Q5 -20 -1 -30 Q-8 -42 3 -47 Q13 -48 12 -39 Q10 -33 4 -36'; line(g, st, INK, 8); line(g, st, '#9a6040', 4.600); line(g, 'M1 -4 Q4 -18 0 -27', '#d09a68', 1.600); g.restore();
    sleeve(g, 64, 66, hx, hy, 18, C, Y[0]); hand(g, hx + 1, hy);
  },
  // 산신령 백운: 긴 흰 수염과 눈썹, 금관, 흰 도포에 붉은 띠, 깃털 부채와 영지 지팡이
  sansin(g, p) {
    const q = p.sway * 3.5, W = ['#fdfaf2', '#b9bfd8'], Y = ['#ffd968', '#c78a35'], R = ['#e5483a', '#99223a'], H = ['#ffffff', '#c3cbe2'];
    ribbon(g, 38, 72, 34, p.sway, R, 6); form(g, `M35 62 L${16 - q * 2} 96 Q${32 - q} 107 48 102Z`, '#4f9a86', '#22564f', 5, 2.4);
    leg(g, 44, p.s, p.l1, ['#e8e4f2', '#a9abc8'], ['#7a5240', '#432b2a']); leg(g, 58, -p.s, p.l2, ['#e8e4f2', '#a9abc8'], ['#7a5240', '#432b2a']);
    form(g, `M36 60 Q50 55 66 60 L${79 - q} 101 Q${64 - q} 108 50 105 Q${36 - q} 108 ${23 - q} 101Z`, W[0], W[1], 8, 2.6); line(g, `M${26 - q} 99 Q${36 - q} 105 50 102.5 Q${64 - q} 105 ${76 - q} 99`, Y[0], 2.8);
    for (const x of [36, 64]) line(g, `M${x - 7 - q * .8} 94 L${x - 2 - q * .8} 87 L${x + 1 - q * .8} 91 L${x + 4 - q * .8} 85 L${x + 9 - q * .8} 94`, '#6fa9b8', 1.8);
    form(g, 'M35 75 Q51 81 68 75 L68 81 Q51 86.5 35 81Z', R[0], R[1], 2, 2.2); form(g, `M60 80 L66 79 L${70 - q} 97 L${63 - q} 98Z`, R[0], R[1], 2, 2);
    const bx = p.cast ? 22 : 25 - p.s * 4, by = p.cast ? 50 : 77; g.save(); g.translate(bx - 1, by); g.rotate(p.cast ? -.5 : -1.1 + p.sway * .08);
    for (let i = -2; i <= 2; i++) { g.save(); g.rotate(i * .34); form(g, 'M-3.4 -5 Q-6 -18 0 -27 Q6 -18 3.4 -5Z', '#ffffff', '#b4c3de', 2, 1.8); line(g, 'M0 -21 V-26', '#4a5a86', 2.2); g.restore(); } form(g, ell(0, -4, 4.4, 3.8), Y[0], Y[1], 1, 1.7); g.restore();
    sleeve(g, 38, 66, bx, by, 21, W, Y[0]); hand(g, bx - 1, by + 1);
    g.save(); g.translate(0, p.head); line(g, `M34 38 Q26 54 ${27 - p.sway * 3} 74`, INK, 12); line(g, `M34 38 Q26 54 ${27 - p.sway * 3} 74`, H[1], 8); line(g, `M33 38 Q25 54 ${26 - p.sway * 3} 72`, H[0], 4.5);
    face(g, { ...p, iris: '#c98a2a' });
    form(g, `M43 52 Q50 49.5 56 52 Q63 49.5 69 51 Q72 62 ${66 - p.sway} 72 Q${62 - p.sway * 2} 84 ${55 - p.sway * 3} 91 Q${46 - p.sway * 2} 82 ${43 - p.sway} 72 Q38 62 43 52Z`, H[0], H[1], 5, 2.3); line(g, `M49 60 Q${49 - p.sway} 72 ${53 - p.sway * 2} 82 M57 60 Q${58 - p.sway} 72 ${56 - p.sway * 2} 84 M64 59 Q${64 - p.sway} 68 ${61 - p.sway} 75`, '#aab4d2', 1.6);
    if (p.cast) form(g, ell(56, 56, 3.2, 2.6), '#a33a45', '#7d2236', 1, 1.3); else line(g, 'M52.5 55.5 Q56 58 59.5 55.3', '#7d3a3e', 1.9);
    for (const [a, w] of [['M40 38 Q46 32 52 36 Q46 36 38 43Z', 0], ['M59 36 Q64 32 69 37 Q73 41 72 45 Q68 38 59 36Z', 0]]) form(g, a, H[0], H[1], 1, 1.7);
    form(g, 'M31 44 Q27 22 50 20 Q75 21 72 40 Q70 32 62 30 Q50 34 38 31 Q36 38 35 49 Q31 49 31 44Z', H[0], H[1], 4, 2.3);
    form(g, ell(51, 10, 7.5, 7), H[0], H[1], 3, 2.2); form(g, 'M34 27 L32 11 L41 18 L45 6 L51 15 L58 6 L61 18 L70 11 L69 27 Q51 21 34 27Z', Y[0], Y[1], 3, 2.4); form(g, ell(51.5, 19, 3.4, 3.6), '#7be3dc', '#2f8f8a', 1, 1.6); dot(g, 41, 22, 1.7, 1.7, R[0]); dot(g, 62, 22, 1.7, 1.7, R[0]); g.restore();
    const hx = p.cast ? 83 : 76 + p.s * 3, hy = p.cast ? 56 : 76; g.save(); g.translate(hx + 1, hy); g.rotate(p.cast ? .28 : .05 + p.sway * .05); const st = 'M0 32 Q-4 14 1 -2 Q5 -20 0 -34'; line(g, st, INK, 8.5); line(g, st, '#8a5a3c', 5); line(g, 'M1 -2 Q4 -18 0 -32', '#c98f5a', 1.7);
    form(g, 'M-15 -33 Q-13 -47 1 -47 Q16 -47 17 -33 Q8 -28 1 -31 Q-7 -28 -15 -33Z', R[0], R[1], 3, 2.3); line(g, 'M-9 -36 Q1 -44 11 -36', Y[0], 2); form(g, 'M2 -14 Q10 -21 14 -15 Q11 -9 3 -10Z', '#ffb14a', '#c4622c', 1, 1.7); g.restore();
    sleeve(g, 64, 66, hx, hy, 20, W, Y[0]); hand(g, hx + 1, hy);
  },
  // 저승차사 강림: 넓은 검은 갓, 검은 도포에 붉은 안감, 창백한 얼굴, 붉은 명부, 쇠사슬
  chasa(g, p) {
    const old = SKIN, q = p.sway * 3.500, K = ['#443a5c', '#1c1529'], R = ['#d8432e', '#841e36']; SKIN = ['#eee6f2', '#aea0c4'];
    form(g, `M35 62 L${15 - q * 2} 96 L${23 - q * 2} 95 L${26 - q} 104 Q${38 - q} 106 48 102Z`, R[0], R[1], 5, 2.400);
    leg(g, 44, p.s, p.l1, ['#33294a', '#191226'], ['#2a2238', '#120d1a']); leg(g, 58, -p.s, p.l2, ['#33294a', '#191226'], ['#2a2238', '#120d1a']);
    form(g, `M36 60 Q50 55 66 60 L${78 - q} 101 Q${64 - q} 108 50 105 Q${36 - q} 108 ${24 - q} 101Z`, K[0], K[1], 8, 2.600); form(g, `M48 80 L57 80 L${62 - q} 104 Q${54 - q} 106 ${45 - q} 105Z`, R[0], R[1], 3, 2); line(g, `M${26 - q} 99 Q${35 - q} 104 ${44 - q} 103 M${64 - q} 103 Q${70 - q} 102 ${76 - q} 99`, '#8f7fc0', 2);
    line(g, 'M45 58 L54 74 L60 58', INK, 6.500); line(g, 'M45 58 L54 74 L60 58', R[0], 3.800); form(g, 'M35 75 Q51 81 68 75 L68 81 Q51 86.500 35 81Z', '#6d5f8c', '#352b4c', 2, 2.200);
    for (let i = 0; i < 6; i++) { const x = 37 + i * 5.600, y = 84 + Math.sin((i + .5) / 6 * 3.140) * 6; g.strokeStyle = INK; g.lineWidth = 4; g.stroke(ell(x, y, 2.700, 2)); g.strokeStyle = '#c9d3e4'; g.lineWidth = 1.700; g.stroke(ell(x, y, 2.700, 2)); }
    const bx = p.cast ? 26 : 26 - p.s * 4, by = p.cast ? 62 : 78; sleeve(g, 38, 66, bx, by, 21, K, R[0]);
    g.save(); g.translate(bx - 2, by); g.rotate(-.2 + p.sway * .04); form(g, 'M-9 -11 L8 -13 L10 8 L-7 10Z', '#c4362b', '#74182c', 3, 2.300); form(g, 'M-4 -8 L3 -9 L4 2 L-3 3Z', '#fdf1d0', '#d0b48c', 1, 1.500); line(g, 'M0 -6 V0', '#2a1a28', 1.700); g.restore(); hand(g, bx - 1, by + 5);
    g.save(); g.translate(0, p.head); face(g, { ...p, iris: '#8a4fe0', stern: 1 }); line(g, 'M43 50 V56', '#9a7fc0', 1.500);
    form(g, 'M31 42 Q28 23 50 22 Q75 22 72 41 Q70 34 66 31 L58 36 L52 31 L44 35 L39 32 Q35 39 35 52 Q31 52 31 42Z', '#2c2340', '#120d1c', 3, 2.200); line(g, `M34 38 Q30 54 ${32 - p.sway * 2} 68`, INK, 5); line(g, `M34 38 Q30 54 ${32 - p.sway * 2} 68`, '#2c2340', 2.600);
    form(g, 'M2 27 Q50 7 98 27 Q92 36.500 50 32 Q8 36.500 2 27Z', '#3a3050', '#120d1a', 5, 2.600); line(g, 'M10 27.500 Q50 13 91 27.500', '#7565a0', 1.700);
    form(g, 'M35 22 L38 -3 Q51 -7 64 -3 L67 22 Q51 28 35 22Z', '#453a60', '#1a1328', 6, 2.600); line(g, 'M42 1 L39.500 19', '#7565a0', 2); line(g, 'M35.500 19 Q51 25.500 66.500 19', R[0], 3.600); form(g, ell(53, 21.500, 3.300, 3), '#d9b8ff', '#7a4fc0', 1, 1.500);
    for (let i = 0; i < 7; i++) { const t = i / 6; dot(g, 71 - p.sway * t, 34 + t * 28, 2.200, 2.200, INK); dot(g, 71 - p.sway * t, 34 + t * 28, 1.400, 1.400, i % 2 ? '#d9b8ff' : '#e5483a'); } g.restore();
    const hx = p.cast ? 84 : 76 + p.s * 3, hy = p.cast ? 54 : 75, N = 7; for (const [w, c] of [[4.400, INK], [2, '#d5deec']]) for (let i = 0; i < N; i++) { const t = i / (N - 1), x = p.cast ? hx + 2 + t * 13 : hx + 2 - p.sway * t * 5, y = p.cast ? hy - t * 26 + Math.sin(t * 9) * 3 : hy + 4 + t * 26; g.strokeStyle = c; g.lineWidth = w; g.stroke(ell(x, y, i % 2 ? 1.800 : 3.200, 3.200)); }
    sleeve(g, 64, 66, hx, hy, 20, K, R[0]); hand(g, hx + 1, hy); SKIN = old;
  }
};
// 자세 하나를 구워 돌려준다. kind: walk 0~11, idle 0~7, blink, cast
const heroCache = {};
function heroFrame(ch, kind, i = 0) {
  return heroCache[ch + kind + i] ||= mk(130, 128, g => {
    const a = i / (kind === 'walk' ? 12 : 8) * TAU, w = kind === 'walk', s = w ? Math.sin(a) : 0, bob = w ? Math.abs(Math.cos(a)) * 3 : Math.sin(a) * .8;
    g.translate(15, 10);
    HERO[ch](g, { s, l1: w ? Math.max(0, Math.cos(a)) : 0, l2: w ? Math.max(0, -Math.cos(a)) : 0, sway: w ? .75 + Math.sin(a * 2 - .9) * .55 : Math.sin(a) * .35, head: w ? -bob * .55 : bob, blink: kind === 'blink', cast: kind === 'cast' });
  }, 3);
}
function heroSprite(ch, o) {
  if (o.cast > 0) return heroFrame(ch, 'cast');
  if (o.mv) return heroFrame(ch, 'walk', Math.floor((((o.walk || 0) / TAU) % 1) * 12));
  if (G.time % 3.400 < .13) return heroFrame(ch, 'blink');
  return heroFrame(ch, 'idle', Math.floor((G.time * .55 % 1) * 8));
}
