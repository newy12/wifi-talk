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

  // ---------- 두목 ----------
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
  S.seg = mk(70, 70, g => {
    form(g, 'M22 12 L35 1 L48 12Z', '#d8432e', '#8f2230', 3); form(g, ell(35, 37, 29, 28), '#3fa08a', '#1c5264', 8, 2.8);
    form(g, 'M14 50 Q35 40 56 50 Q48 65 35 65 Q22 65 14 50Z', '#e8d9a4', '#a38a68', 4, 1.6);
    line(g, 'M20 28 q6 7 12 0 M36 28 q6 7 12 0 M28 38 q6 7 12 0', '#1c5264', 2.4);
  });

  // ---------- 물건 ----------
  S.pot = mk(44, 46, g => {
    form(g, 'M9 15 Q2 28 11 42 Q22 46 33 42 Q42 28 35 15Z', '#9a5a3a', '#54283a', 6); form(g, 'M7 14 Q22 4 37 14 Q30 19 22 19 Q14 19 7 14Z', '#b8734a', '#73394a', 3);
    line(g, 'M10 27 Q22 32 35 27', '#5e3140', 1.8); line(g, 'M12 21 Q9 28 12 35', '#d99c6c', 2.4);
  });
  S.chest = mk(60, 50, g => {
    form(g, 'M6 22 L54 22 L52 46 L8 46Z', '#a3342e', '#651f33', 6); form(g, 'M5 22 Q8 6 30 6 Q52 6 55 22Z', '#c9443b', '#7f2636', 5);
    line(g, 'M16 9 L16 45 M44 9 L44 45', '#f0c04f', 4); form(g, ell(30, 25, 7, 7), '#ffd968', '#c08a35', 2); line(g, 'M30 24 L30 28', INK, 2.4);
  });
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
  S.tiger = mk(124, 76, g => {
    line(g, 'M20 38 Q2 34 6 14', INK, 11); line(g, 'M20 38 Q2 34 6 14', '#f2a24a', 6.500); line(g, 'M9 28 L4 27 M7 19 L3 20', INK, 3);
    for (const d of ['M26 46 Q14 58 8 66 L20 68 Q32 60 38 52Z', 'M78 48 Q96 58 106 68 L94 72 Q78 64 68 54Z']) form(g, d, '#d8813a', '#9a4a34', 4, 2.400);
    form(g, 'M16 38 Q22 22 46 24 Q70 18 90 26 Q98 40 86 52 Q60 60 34 56 Q14 54 16 38Z', '#f7ab50', '#bf5f38', 8, 2.600); form(g, 'M34 53 Q58 59 82 52 Q62 47 34 53Z', '#fff3da', '#dcbfae', 2, 0);
    for (const d of ['M34 24 Q38 34 33 42', 'M47 23 Q52 34 46 45', 'M61 21 Q66 32 60 44', 'M24 33 Q28 40 24 47']) line(g, d, INK, 4);
    for (const d of ['M34 50 Q26 64 26 72 L38 72 Q44 62 48 54Z', 'M72 50 Q86 60 88 72 L76 73 Q66 64 62 55Z']) form(g, d, '#f7ab50', '#bf5f38', 4, 2.400);
    form(g, ell(82, 13, 6, 6), '#f7ab50', '#bf5f38', 2, 2.200); form(g, ell(105, 12, 6, 6), '#f7ab50', '#bf5f38', 2, 2.200); form(g, 'M74 28 Q74 10 95 10 Q115 11 115 28 Q115 46 96 48 Q75 47 74 28Z', '#f9b45c', '#c8693c', 5, 2.600);
    form(g, 'M86 34 Q98 27 114 33 Q114 47 98 48 Q86 46 86 34Z', '#fff6e2', '#dcc2b0', 3, 1.600); line(g, 'M89 13 L103 13 M91 17.500 L101 17.500 M96 11 L96 21', INK, 2.600);
    line(g, 'M83 22 L92 25.500 M110 22 L103 25.500', INK, 3); dot(g, 89, 28, 3, 3.400, '#ffe36e'); dot(g, 106, 28, 3, 3.400, '#ffe36e'); dot(g, 90, 28, 1.400, 2.800, INK); dot(g, 107, 28, 1.400, 2.800, INK); form(g, ell(101, 33.500, 4, 2.600), '#e5647a', '#99223a', 1, 1.500);
    form(g, 'M90 38 Q101 43 112 37 Q109 47 100 47 Q92 46 90 38Z', '#7d2236', '#7d2236', 0, 1.700); g.fillStyle = '#fff'; g.fill(new Path2D('M92.500 39 l2.500 5 l2.500 -4Z M105 40 l2 4 l3 -5.500Z'));
  });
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
  S.cairn = mk(70, 70, g => { for (const [x, y, a, b] of [[35, 60, 32, 10], [34, 46, 25, 9], [37, 34, 19, 8], [34, 23, 13, 7], [36, 13, 8, 6]]) form(g, ell(x, y, a, b), '#9490a8', '#514c68', 5, 2); }, 2);
  S.reed = mk(60, 50, g => { for (let i = 0; i < 9; i++) { const x = 8 + i * 5.500, t = (i * 37 % 13) - 6; line(g, `M${x} 48 Q${x + t * .4} 28 ${x + t} ${12 + i * 7 % 11}`, i % 2 ? '#4f8272' : '#35605f', 2.4); if (i % 3 === 1) dot(g, x + t, 12 + i * 7 % 11, 2.4, 5, '#d7b98c'); } }, 2);

  // 땅: 이어 붙는 512 타일
  S.ground = mk(512, 512, g => {
    g.fillStyle = '#34504f'; g.fillRect(0, 0, 512, 512);
    let sd = 7; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    const wrap = f => { for (const x of [-512, 0, 512]) for (const y of [-512, 0, 512]) { g.save(); g.translate(x, y); f(); g.restore(); } };
    for (let i = 0; i < 30; i++) { const x = r() * 512, y = r() * 512, a = 30 + r() * 80, b = a * (.35 + r() * .3), c = ['#2f4a4c', '#3a5953', '#2b4347', '#41615a'][i % 4]; wrap(() => { g.globalAlpha = .5; g.fillStyle = c; g.fill(ell(x, y, a, b)); }); }
    for (let i = 0; i < 10; i++) { const x = r() * 512, y = r() * 512, a = 20 + r() * 36; wrap(() => { g.globalAlpha = .35; g.fillStyle = '#6a625f'; g.fill(ell(x, y, a, a * .4)); }); }
    g.globalAlpha = 1;
    for (let i = 0; i < 150; i++) { const x = r() * 512, y = r() * 512, c = r() > .5 ? '#5a8272' : '#243c42', h = 5 + r() * 6; wrap(() => line(g, `M${x} ${y} l-3 ${-h} M${x + 2} ${y} l1 ${-h - 2} M${x + 4} ${y} l4 ${-h + 1}`, c, 1.4)); }
    for (let i = 0; i < 36; i++) { const x = r() * 512, y = r() * 512, c = ['#e9d8b0', '#e08a7a', '#a9a4bd'][i % 3]; wrap(() => dot(g, x, y, 1.8, 1.4, c)); }
  }, 1);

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
  for (const k of ['cake', 'bomb', 'ice', 'lode', 'ward', 'zeal', 'dew']) { const im = new Image(); im.src = ICON[k]; S['i_' + k] = { c: im, f: im, w: 34, h: 34 }; }
}
