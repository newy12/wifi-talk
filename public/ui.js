// 메뉴, 조작, 게임 루프
const $ = q => document.querySelector(q), ov = $('#ov');
const mmss = s => `${String(s / 60 | 0).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const num = n => Math.round(n).toLocaleString('ko-KR');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const img = k => `<img src="${ICON[k]}" alt="">`;
let shownAt = 0, back = null;
function show(html, dim = true, ad = false) { strip(ad); ov.innerHTML = html; ov.className = dim ? 'dim' : ''; ov.scrollTop = 0; shownAt = performance.now(); }
const on = (q, f) => ov.querySelectorAll(q).forEach((b, i) => b.addEventListener('click', e => { Snd.init(); Snd.play('tick'); f(b, i, e); }));
toast = (a, b, bad) => { const t = $('#toast'); t.className = ''; t.innerHTML = `<b>${a}</b><span>${b}</span>`; void t.offsetWidth; t.className = 'on' + (bad ? ' bad' : ''); };

// ---------- 웹 배너 ----------
// 첫 화면과 결과 화면 맨 아래에만 보인다. 화면을 다시 그려도 광고를 또 부르지 않도록 #ov 바깥에 한 번만 만든다
const adTest = new URLSearchParams(location.search).has('ad'), adBar = { on: !IN_APP && !!(AD.unit || adTest), want: false, ok: false, tries: 0, wait: 0 };
const adShow = () => document.body.classList.toggle('ad', adBar.on && adBar.want && innerHeight >= 600);
function strip(want) {
  adBar.want = want; if (want && !adBar.ok && adBar.tries && adBar.tries < 3 && !adBar.dead) adBar.on = true;    // 부르는 사이에 판을 시작해 못 받았으면 다음 화면에서 다시 부른다
  adShow(); if (!document.body.classList.contains('ad') || adBar.ok || adBar.wait) return;
  const box = $('#strip'); if (adTest) { adBar.ok = true; box.innerHTML = `<i>광고 자리 ${AD.w} x ${AD.h}</i>`; return; }
  const hide = dead => { clearTimeout(adBar.wait); adBar.wait = 0; adBar.on = false; adBar.dead = dead; adShow(); placeTitle(); };
  window.adFail = () => hide(true); window.adLoad = () => { clearTimeout(adBar.wait); adBar.wait = 0; adBar.ok = adBar.on = true; adShow(); placeTitle(); };
  adBar.tries++; adBar.wait = setTimeout(() => hide(false), 5000);      // 답이 없으면 빈 띠를 거둔다
  box.innerHTML = `<ins class="kakao_ad_area" style="display:none" data-ad-unit="${AD.unit}" data-ad-width="${AD.w}" data-ad-height="${AD.h}" data-ad-onload="adLoad" data-ad-onfail="adFail"></ins>`;
  box.append(Object.assign(document.createElement('script'), { src: 'https://t1.kakaocdn.net/kas/static/ba.min.js', async: true, onerror: window.adFail }));
}

// ---------- 개발자에게 커피 한 잔 ----------
const cup = '<svg class="cup" viewBox="0 0 48 48" aria-hidden="true"><path d="M17 5q-4 4 0 8M26 4q-4 5 0 9" fill="none" stroke="#a88a62" stroke-width="3" stroke-linecap="round"/><path d="M35 22h4a6 6 0 0 1 0 13h-5" fill="none" stroke="#2a1c2b" stroke-width="4"/><path d="M7 18h29l-3 21q-1 4-5 4H15q-4 0-5-4Z" fill="#c4362b" stroke="#2a1c2b" stroke-width="3" stroke-linejoin="round"/><path d="M9 24h25l-1 7H10Z" fill="#ffd968"/></svg>';
const coffee = line => IN_APP ? '' : `<aside class="coffee">${cup}<div><b>${line}</b><span class="acct">${DONATE.bank} ${DONATE.number} ${DONATE.holder}</span></div><button type="button" class="btn" id="b-copy">계좌 복사</button></aside>`;
const bindCoffee = () => on('#b-copy', async b => {
  try { await navigator.clipboard.writeText(`${DONATE.bank} ${DONATE.number} ${DONATE.holder}`); b.textContent = '복사했어요'; setTimeout(() => b.textContent = '계좌 복사', 2000); }
  catch { getSelection().selectAllChildren(ov.querySelector('.acct')); b.textContent = '길게 눌러 복사'; }
});
function tavern() {
  show(`<section class="sheet" style="max-width:520px"><h2>주막</h2><p>첫닭은 ${AD.unit ? '' : '광고 없이 '}혼자 만들고 운영해요.<br>즐겁게 밤을 새우셨다면 커피 한 잔 부탁드려요.</p>${coffee('개발자에게 커피 한 잔')}<div class="row foot"><button class="btn" id="b-back">돌아가기</button></div></section>`);
  bindCoffee(); on('#b-back', () => home());
}

// ---------- 첫 화면 ----------
let stats = null;
const owned = k => !CHARS[k].cost || save.chars.includes(k);
// 첫 화면 맨 아래 숫자. 들어올 때 0부터 차오르고, 캐릭터만 바꿀 때는 하던 데서 잇는다
let statAt = 0;
function statLine(fresh) {
  const e = $('.stat'); if (!e || !stats) return;
  if (fresh) statAt = performance.now();
  e.innerHTML = `오늘 <b>${num(stats.today_players)}</b>명 플레이 · 누적 <b>${num(stats.total_players)}</b>명이 <b>${num(stats.total_plays)}</b>판`;
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const l = [...e.querySelectorAll('b')], to = [+stats.today_players, +stats.total_players, +stats.total_plays];
  l.map(b => b.getBoundingClientRect().width).forEach((w, i) => { l[i].style.minWidth = w + 'px'; });   // 자리를 미리 잡아 글이 흔들리지 않게 한다
  const step = () => {
    if (!e.isConnected) return;
    const p = Math.min(1, (performance.now() - statAt) / 1400), k = 1 - (1 - p) ** 4;
    l.forEach((b, i) => { b.textContent = num(Math.round(to[i] * k)); if (p === 1) b.style.minWidth = ''; });
    if (p < 1) requestAnimationFrame(step);
  };
  step();
}
const purse = () => `<img src="${ICON.coin}" alt=""><b>${num(save.coins)}</b>`;      // 가진 엽전
function home(err = '') {
  G.state = 'title'; $('#hud').hidden = true; $('#toast').className = '';
  const c = CHARS[save.sel];
  const sx = ov.querySelector('.chars')?.scrollLeft;   // 카드를 골라도 넘겨 둔 자리를 지킨다
  show(`<section class="home"><header><h1>첫닭</h1><p>첫닭이 울 때까지 12분, 귀신의 밤에서 살아남아라</p></header><button type="button" class="purse" id="b-purse" aria-label="가진 엽전 ${num(save.coins)}개, 저승 계약 보기">${purse()}</button>
  <form class="menu" autocomplete="off">
    <p class="cdesc"><b>${c.n} · ${c.job}</b><br>${c.d}<br>기술 · ${SKILLS[save.sel].n}: ${SKILLS[save.sel].d}</p>
    <div class="row chars">${Object.entries(CHARS).map(([k, c]) => { const own = owned(k); return `<button type="button" class="btn char ${k === save.sel ? 'on' : ''} ${own ? '' : 'lock'}" data-c="${k}" aria-label="${c.n}, ${c.job}${own ? '' : `, 엽전 ${c.cost}`}"><canvas width="114" height="138"></canvas>${own ? '' : `<img class="lk" src="${ICON.lock}" alt="">`}<span>${own ? c.n : num(c.cost)}</span></button>`; }).join('')}</div>
    <div class="name"><label for="nick">이름</label><input id="nick" maxlength="10" placeholder="순위표에 올릴 이름" value="${esc(save.name || '')}" enterkeyhint="go"></div>
    <p class="err" role="alert" ${err ? '' : 'hidden'}>${err}</p>
    <button class="btn go">밤을 맞이한다</button>
    <div class="row"><button type="button" class="btn" id="b-rank">순위표</button><button type="button" class="btn" id="b-book">조합표</button><button type="button" class="btn" id="b-shop">계약</button><button type="button" class="btn" id="b-set">설정</button>${IN_APP ? '' : '<button type="button" class="btn" id="b-cup" aria-label="개발자에게 커피 한 잔">커피</button>'}</div>
    <p class="stat"></p></form></section>`, false, true);
  ov.querySelectorAll('.char').forEach(b => { b.querySelector('canvas').getContext('2d').drawImage(heroFrame(b.dataset.c, 'idle').c, 27, 0, 318, 384, 0, 0, 114, 138); });
  { const r = ov.querySelector('.chars'), b = r.querySelector('.on'), x = b.offsetLeft - r.offsetLeft; r.scrollLeft = clamp(sx ?? 0, x + b.offsetWidth + 40 - r.clientWidth, x - 40); }
  statLine(sx === undefined); placeTitle();
  const keep = () => { save.name = $('#nick').value; store(); };
  $('#nick').addEventListener('input', keep);
  on('.char', b => {
    keep(); const k = b.dataset.c; if (!owned(k)) return unlock(k);
    save.sel = k; store(); home();
  });
  on('#b-rank', () => rank('all')); on('#b-book', () => book(home)); on('#b-shop', () => pacts()); on('#b-purse', () => pacts()); on('#b-set', () => settings(home)); on('#b-cup', tavern);
  ov.querySelector('form').addEventListener('submit', e => { e.preventDefault(); maps(); }); nudge();
}
// 새 버전 안내: 첫 화면에서만, 한 버전에 한 번. 이름을 적는 중이거나 다른 창이 떠 있으면 다음에 첫 화면으로 올 때 띄운다
function nudge() {
  if (!storeVer || save.skipVer === storeVer || G.state !== 'title' || !ov.querySelector('.home') || ov.querySelector('.pop') || document.activeElement?.id === 'nick') return;
  save.skipVer = storeVer; store();
  popup('새 버전 안내', `<h2>새 버전이 나왔어요</h2><p>앱스토어에서 업데이트할 수 있어요.<br>엽전과 캐릭터는 그대로 남아요.</p>${answer(true, '업데이트')}`,
    () => { delete save.skipVer; store(); storeVer = ''; $('#b-back').click(); location.href = `https://apps.apple.com/kr/app/id${STORE_ID}`; });      // 누르고도 올리지 않았으면 다음에 켤 때 다시 알린다
}
// 지금 화면 위에 묻는 창을 띄운다. 창이 떠 있는 동안 뒤로 가기(#b-back)는 창을 닫는다
function popup(label, html, yes) {
  const base = ov.firstElementChild, under = base.querySelector('#b-back'), from = document.activeElement, at = performance.now(), early = () => performance.now() - at < 260;
  const pop = document.createElement('div'); pop.className = 'pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-modal', 'true'); pop.setAttribute('aria-label', label); pop.innerHTML = `<section class="sheet">${html}</section>`;
  const close = () => { pop.remove(); base.inert = false; if (under) under.id = 'b-back'; from?.focus?.({ preventScroll: true }); };
  base.inert = true; under?.removeAttribute('id'); ov.append(pop); pop.addEventListener('click', e => { if (e.target === pop && !early()) close(); });
  $('#b-back').addEventListener('click', close); $('#b-open')?.addEventListener('click', () => { if (!early()) yes(); });
  if (!matchMedia('(pointer:coarse)').matches) pop.querySelector('.go').focus({ preventScroll: true });
  return pop;
}
const short = c => `<div class="gauge"><i style="width:${save.coins / c * 100}%"></i></div><p>지금 ${num(save.coins)}개 / ${num(c)}개<br>밤을 버틸수록 엽전이 쌓여요</p>`;
const answer = (ok, yes) => `<div class="row">${ok ? `<button type="button" class="btn" id="b-back">다음에</button><button type="button" class="btn go" id="b-open">${yes}</button>` : '<button type="button" class="btn go" id="b-back">알겠어요</button>'}</div>`;
// 잠긴 캐릭터: 엽전이 되면 열지 묻고, 모자라면 얼마나 모자란지 알린다. 첫 화면 위에 띄운다
function unlock(k) {
  const c = CHARS[k], ok = save.coins >= c.cost;
  const pop = popup(`${c.n} 열기`, `<canvas width="159" height="192"></canvas><h2>${c.n}</h2><p><b class="new">${c.job}</b><br>${c.d}<br>기술 · ${SKILLS[k].n}: ${SKILLS[k].d}</p>
    ${ok ? `<p class="ask">엽전 ${num(c.cost)}개로 열까요?</p><p>열고 나면 ${num(save.coins - c.cost)}개가 남아요</p>` : `<p class="ask">엽전이 ${num(c.cost - save.coins)}개 모자라서 아직 열 수 없어요</p>${short(c.cost)}`}${answer(ok, '연다')}`,
    () => { if (owned(k) || save.coins < c.cost) return; save.coins -= c.cost; save.chars.push(k); save.sel = k; store(); Snd.play('chest'); home(); });
  pop.querySelector('canvas').getContext('2d').drawImage(heroFrame(k, 'idle').c, 27, 0, 318, 384, 0, 0, 159, 192);
}
// 첫 화면의 주인공이 메뉴 바로 위에 서게 한다. 설명 글이 그림을 가리지 않는다
function placeTitle() {
  const m = ov.querySelector('.home .menu'); if (!m) return;
  titleTop = [...ov.querySelectorAll('.home header > *')].reduce((a, e) => Math.max(a, e.getBoundingClientRect().bottom), 0) + ov.scrollTop;
  const hz = Math.max(H * .22, m.getBoundingClientRect().top + ov.scrollTop - 46); if (Math.abs(hz - titleHz) > 1) { titleHz = hz; scene = null; }
}
const nick = () => tidyName(save.name);
const badName = () => { const e = nameError(save.name); if (!e) return false; home(e); $('#nick').focus(); return true; };
// 맵 고르기
function maps() {
  if (badName()) return; const cur = MAPS[save.map] && mapOpen(save.map) ? save.map : 'field';
  show(`<section class="cards"><h2>어디서 밤을 새울까</h2><div class="maps">${Object.entries(MAPS).map(([k, m]) => !mapOpen(k) ? `<button class="map shut" data-m="${k}" aria-disabled="true"><canvas width="440" height="190"></canvas><img class="lk" src="${ICON.lock}" alt="잠김"><span class="mt"><strong>${m.n}</strong><em>${LEVELS[m.lv]}</em></span><p>${MAPS[m.need].n}에서 12분을 버티면 열려요</p><small>엽전 ${m.gold}배${save.mb?.[m.need] ? ` · ${MAPS[m.need].s} 내 기록 ${mmss(save.mb[m.need])}` : ''}</small></button>` : `<button class="map ${k === cur ? 'on' : ''}" data-m="${k}"><canvas width="440" height="190"></canvas><span class="mt"><strong>${m.n}</strong><em>${LEVELS[m.lv]}</em></span><p>${m.d}</p><small>${m.gold > 1 ? `엽전 ${m.gold}배 · ` : ''}${save.mb?.[k] ? `내 기록 ${mmss(save.mb[k])}` : '첫 도전'}</small></button>`).join('')}</div><div class="tools"><button class="btn" id="b-back">돌아가기</button></div></section>`);
  ov.querySelectorAll('.map').forEach(b => mapThumb(b.querySelector('canvas'), b.dataset.m));
  on('.map', b => { if (performance.now() - shownAt < 260) return; if (!mapOpen(b.dataset.m)) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); return; } ready(b.dataset.m); }); on('#b-back', () => home());
  if (!matchMedia('(pointer:coarse)').matches) ov.querySelector('.map.on').focus({ preventScroll: true });
}
// 고른 맵으로 시작할지 한 번 더 묻는다
function ready(k) {
  const m = MAPS[k], c = CHARS[save.sel], off = fitPacts(); if (off.length) store();      // 지난 판에 고른 계약을 이어서 보여 준다
  show(`<section class="sheet ready"><h2>${m.n}</h2><canvas width="440" height="190"></canvas><p><b class="new">${LEVELS[m.lv]}</b>${m.gold > 1 ? ` · 엽전 ${m.gold}배` : ''} · ${save.mb?.[k] ? `내 기록 ${mmss(save.mb[k])}` : '첫 도전'}<br>${m.d}</p><p>캐릭터 · ${c.n}(${c.job})<br>${save.signed.length ? `계약 · ${save.signed.map(x => PACTS[x].n).join(', ')}<br><b class="new">시작할 때 엽전 ${num(pactCost())}개</b> (가진 엽전 ${num(save.coins)}개)` : '계약 없이 간다'}${off.length ? `<br>엽전이 모자라 ${off.map(x => PACTS[x].n).join(', ')} 계약은 내려놓았다` : ''}</p><button class="btn" id="b-pact" style="width:100%">계약 ${save.signed.length ? '바꾸기' : '고르기'}</button><div class="row"><button class="btn" id="b-back">다른 맵</button><button class="btn go" id="b-start">시작한다</button></div></section>`);
  mapThumb(ov.querySelector('.ready canvas'), k); on('#b-back', () => maps()); on('#b-pact', () => pacts(() => ready(k))); on('#b-start', () => { if (performance.now() - shownAt < 260) return; save.map = k; begin(); });
  if (!matchMedia('(pointer:coarse)').matches) $('#b-start').focus({ preventScroll: true });
}
function begin() {
  if (!CHARS[save.sel] || !owned(save.sel)) save.sel = 'mudang';
  if (badName()) return; const name = nick(); if (!MAPS[save.map] || !mapOpen(save.map)) save.map = 'field';
  save.name = name; delete save.pend; const paid = payPacts(); store(); document.activeElement?.blur(); Snd.init(); Snd.step = 0;
  const run = Net.start(name, save.sel, save.map); const mine = G.runNo = (G.runNo || 0) + 1;
  run.then(d => { if (G.runNo !== mine) return; if (!d?.name) return; G.name = d.name; if (d.name !== name && G.state === 'play') toast(esc(d.name), '같은 이름이 있어 번호를 붙였어요'); }, () => {});
  run.catch(e => { if (/BANNED_NAME|BAD_NAME/.test(e.message) && G.runNo === mine && G.t < 15) { save.coins += paid; store(); home('쓸 수 없는 이름이에요. 다른 이름을 적어 주세요'); } });
  newRun(); G.name = name;  gearKey = ''; $('#skill img').src = ICON['sk_' + save.sel]; $('#hud').hidden = false; show('', false); for (const k in keys) keys[k] = 0;
  if (!save.seen) { save.seen = 1; store(); setTimeout(() => { if (G.state === 'play' && G.t < 8) toast('움직여라', matchMedia('(pointer:coarse)').matches ? '화면을 끌면 걷고, 오른쪽 아래 단추로 기술을 쓴다' : 'WASD나 방향키로 걷고, 스페이스로 기술을 쓴다'); }, 2800); }
}

// ---------- 순위표 ----------
let rankNo = 0;
async function rank(scope, map = '') {
  const no = ++rankNo, tabs = { all: '전체', today: '오늘', mine: '내 기록' };
  show(`<section class="sheet"><h2>순위표</h2><p class="sum">기록을 불러오는 중이에요</p><div class="row">${Object.entries(tabs).map(([k, n]) => `<button class="btn ${k === scope ? 'on' : ''}" data-s="${k}">${n}</button>`).join('')}</div><div class="row chips">${[['', '모든 맵'], ...Object.entries(MAPS).map(([k, m]) => [k, m.s])].map(([k, n]) => `<button class="btn ${k === map ? 'on' : ''}" data-map="${k}">${n}</button>`).join('')}</div><ol class="rank" style="margin-top:10px"></ol><div class="more" hidden></div><div class="row foot"><button class="btn" id="b-back">돌아가기</button></div></section>`);
  on('[data-s]', b => rank(b.dataset.s, map)); on('[data-map]', b => rank(scope, b.dataset.map)); on('#b-back', () => { rankNo++; back ? back() : home(); });
  try {
    const d = await Net.board(scope, map || null); if (no !== rankNo) return; stats = d.stats;
    ov.querySelector('.sum').innerHTML = `오늘 ${num(stats.today_players)}명이 ${num(stats.today_plays)}판<br>누적 ${num(stats.total_players)}명이 ${num(stats.total_plays)}판 플레이${d.me ? ` · 내 순위 ${num(d.me)}위` : ''}`;
    const row = (r, i) => `<li class="${r.me && scope !== 'mine' ? 'me' : ''}"><span class="n ${scope !== 'mine' && i < 3 ? 'top' : ''}">${i + 1}</span><div>${scope !== 'mine' && save.hide?.includes(r.name) ? '가린 이름' : esc(r.name)}${scope === 'mine' || r.me ? '' : save.hide?.includes(r.name) ? `<button class="rep" data-r="${i}" data-undo="1">다시 보기</button>` : `<button class="rep" data-r="${i}" aria-label="${esc(r.name)} 이름 신고">신고</button>`}<small>${!map && MAPS[r.map] ? MAPS[r.map].s + ' · ' : ''}${CHARS[r.ch]?.job || ''} · 레벨 ${+r.level}${(r.weapons || []).map(w => ICON[w] ? img(w) : '').join('')}</small></div><div class="t">${mmss(+r.seconds)}<small>${scope === 'mine' ? esc(new Date(r.at).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' })) + ' · ' : ''}${num(+r.kills)}마리</small></div></li>`;
    ov.querySelector('.rank').innerHTML = d.rows.map(row).join('') || `<li class="none">${scope === 'mine' ? '아직 남긴 기록이 없어요' : '아직 기록이 없어요. 첫 번째로 이름을 올려 보세요'}</li>`;
    // 10위까지만 보여 준다. 그 밖에 몇 명이 있는지와 내 자리만 알린다
    const rest = scope === 'mine' ? 0 : (d.total || 0) - d.rows.length, more = ov.querySelector('.more'); more.hidden = rest <= 0;
    if (rest > 0) more.innerHTML = `<p>${d.mine && rest === 1 ? '11위는 나예요' : `이 밖에 ${num(rest)}명이 더 도전했어요`}</p>${d.mine ? `<ol class="rank">${row(d.mine, d.me - 1)}</ol>` : ''}`;
    // 두 번 눌러야 신고된다. 신고한 이름은 이 기기에서 바로 가린다
    on('.rep', b => {
      if (b.dataset.undo) { const name = d.rows[b.dataset.r].name; save.hide = save.hide.filter(n => n !== name); store(); Net.unreport(name).catch(() => {}); rank(scope, map); return; }
      if (!b.classList.contains('ask')) { b.classList.add('ask'); b.textContent = '이름을 신고할까요?'; return; }
      const name = d.rows[b.dataset.r].name; b.disabled = true;
      Net.report(name).then(() => { save.hide = [...(save.hide || []), name].slice(-200); store(); if (no === rankNo) rank(scope, map); }, () => { b.disabled = false; b.classList.remove('ask'); b.textContent = '신고하지 못했어요'; });
    });
  } catch { if (no === rankNo) { ov.querySelector('.sum').textContent = '순위표를 불러오지 못했어요'; ov.querySelector('.rank').innerHTML = '<li class="none">인터넷 연결을 확인하고 다시 눌러 주세요</li>'; } }
}

// ---------- 저승 계약, 설정 ----------
const pactRow = k => `<b>${PACTS[k].n}</b><span class="g">${PACTS[k].g}</span><span class="p">${PACTS[k].p}</span>`;
// 저승 계약: 눌러서 들거나 내려놓는다. 엽전은 판을 시작할 때 낸다. ret: 돌아갈 화면
function pacts(ret = home) {
  fitPacts(); const y = ov.querySelector('.pacts') ? ov.scrollTop : 0, n = save.signed.length, left = save.coins - pactCost();
  show(`<section class="sheet pacts"><h2>저승 계약</h2><p><span class="purse" role="img" aria-label="가진 엽전 ${num(save.coins)}개">${purse()}</span><br>한 판에 <b>${PACT_N}장</b>까지 든다. 그 판이 끝나면 사라진다</p><div class="deals">${Object.entries(PACTS).map(([k, c]) => { const hot = save.signed.includes(k); return `<button data-p="${k}" class="${hot ? 'on' : left < c.c ? 'poor' : ''}" aria-pressed="${hot}">${img(c.i)}<span class="t">${pactRow(k)}</span><span class="m">${hot ? '<i>약</i>' : ''}<span><img src="${ICON.coin}" alt="엽전">${num(c.c)}</span></span></button>`; }).join('')}</div><p class="cnt" role="status">${n ? `${n}장, 시작할 때 엽전 ${num(pactCost())}개를 낸다` : '아무 계약도 들지 않았다'}</p><div class="row foot"><button class="btn" id="b-back">${n ? '이대로 한다' : '돌아가기'}</button></div></section>`);
  ov.scrollTop = y;
  on('[data-p]', b => {
    const k = b.dataset.p, no = m => { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); $('.cnt').textContent = m; };
    if (save.signed.includes(k)) save.signed = save.signed.filter(x => x !== k);
    else if (save.signed.length >= PACT_N) return no(`${PACT_N}장까지만 들 수 있다. 하나를 내려놓아라`);
    else if (left < PACTS[k].c) return no(`엽전이 ${num(PACTS[k].c - left)}개 모자라다`);
    else { save.signed = [...save.signed, k]; Snd.play('tick'); }
    store(); pacts(ret); if (!matchMedia('(pointer:coarse)').matches) ov.querySelector(`[data-p="${k}"]`).focus({ preventScroll: true });
  });
  on('#b-back', () => ret());
}
// 조합표: 무기와 짝 장신구, 각성. 판 도중에는 가진 것을 위로 올리고 무엇이 모자란지 알린다
function book(ret, play) {
  const row = k => {
    const w = WEAPONS[k], h = play && G.wep.find(x => x.id === k), ok = play && G.pas[w.p], p = PASSIVES[w.p].n;
    const st = !h ? '' : h.evo ? '각성했어요' : canEvo(h) ? '보물함을 열면 각성해요' : [maxed(h) ? '' : `${LV - h.lv}단계 더 키우기`, ok ? '' : `${p} 구하기`].filter(Boolean).join(', ');
    return `<li class="${h ? 'have' : ''}"><div class="mix"><span class="${h ? 'ok' : ''}">${img(k)}<b>${w.n}</b>${h ? `<small>${h.lv}단계</small>` : ''}</span><i>+</i><span class="${ok ? 'ok' : ''}">${img(w.p)}<b>${p}</b>${ok ? '<small>있음</small>' : ''}</span></div><p><strong>${w.evo}</strong>${w.ed}${st ? `<em>${st}</em>` : ''}</p></li>`;
  };
  const have = k => play && G.wep.some(x => x.id === k) ? 0 : 1, l = Object.keys(WEAPONS).sort((a, b) => have(a) - have(b));
  show(`<section class="sheet book"><h2>조합표</h2><p>무기를 ${LV}단계까지 키우고<br>짝 장신구를 지닌 채 보물함을 열면 각성해요</p><ul>${l.map(row).join('')}</ul><h3>도구</h3><p>장독을 부수거나 요괴를 잡으면 가끔 나와요.<br>주우면 바로 써요</p><ul class="tool">${Object.entries(ITEMS).map(([k, [n, d]]) => `<li>${img(k)}<p><strong>${n}</strong>${d}</p></li>`).join('')}</ul><div class="row foot"><button class="btn" id="b-back">돌아가기</button></div></section>`);
  on('#b-back', () => ret());
}
function settings(ret) {
  const o = save.opt, b = (k, n) => `<button class="btn ${o[k] ? 'on' : ''}" data-o="${k}" aria-pressed="${o[k]}">${n} ${o[k] ? '켬' : '끔'}</button>`;
  show(`<section class="sheet"><h2>설정</h2><div class="row" style="margin:14px 0;display:grid;grid-template-columns:repeat(3,1fr)">${b('snd', '소리')}${b('mus', '음악')}${b('shake', '흔들림')}${b('map', '미니맵')}${IN_APP ? b('vib', '진동') : ''}</div>
  <dl class="how"><dt>이동</dt><dd>${IN_APP ? '화면을 누른 채 끌기' : 'WASD, 방향키, 또는 화면을 끌기'}</dd><dt>공격</dt><dd>저절로 나간다. 구슬을 모아 레벨을 올린다</dd><dt>기술</dt><dd>${IN_APP ? '' : '스페이스 키나 '}오른쪽 아래 단추. 캐릭터마다 다르다</dd><dt>각성</dt><dd>무기를 ${LV}단계까지 올리고 짝이 되는 장신구를 지닌 채 보물함을 연다</dd><dt>계약</dt><dd>엽전을 내고 한 판에 ${PACT_N}장까지 든다. 힘을 얻는 만큼 대가를 치르고, 판이 끝나면 사라진다</dd><dt>맵</dt><dd>12분을 버티면 다음 맵이 열린다</dd><dt>장독</dt><dd>부수면 ${Object.values(ITEMS).map(i => i[0]).join(', ')} 등이 나온다</dd><dt>서낭당</dt><dd>이따금 멀리 나타났다 사라진다. 찾아가면 무언가를 바치고 소원을 빈다</dd><dt>혼령</dt><dd>울고 있는 아이 혼령을 서낭당까지 데려다주면 곁을 지켜 준다. 가는 길에 요괴에게 세 번 닿으면 달아난다</dd><dt>미니맵</dt><dd>밤은 끝없이 이어진다. 네모 테두리가 지금 보이는 화면이고, 초록 마름모는 서낭당, 흰 고리는 혼령, 금색은 보물함, 하늘색은 도구, 갈색은 장독, 큰 붉은 점은 두목이다</dd><dt>기록</dt><dd>도중에 닫아도 그때까지의 기록이 남는다. 이름(겹치면 번호가 붙는다), 버틴 시간, 처치 수, 레벨, 무기가 순위표에 공개된다</dd></dl>
  <div class="row foot"><button class="btn" id="b-back">돌아가기</button></div><p class="fine"><a href="${SITE}/privacy.html" target="_blank" rel="noopener">개인정보처리방침</a><a href="mailto:${CONTACT}">문의 ${CONTACT}</a><button id="b-forget">순위표에서 내 기록 지우기</button><span>버전 ${esc(String(APP_VERSION).slice(0, 7))}</span></p></section>`);
  on('#b-forget', b => {
    if (!b.classList.contains('ask')) { b.classList.add('ask'); b.textContent = '되돌릴 수 없어요. 한 번 더 누르면 지워요'; return; }
    b.disabled = true; Net.forget().then(() => { stats = null; b.textContent = '내 기록을 지웠어요. 엽전과 강화는 그대로예요'; }, () => { b.disabled = false; b.classList.remove('ask'); b.textContent = '지우지 못했어요. 다시 눌러 주세요'; });
  });
  on('[data-o]', x => { o[x.dataset.o] = !o[x.dataset.o]; store(); Snd.set(o.snd, o.mus); settings(ret); }); on('#b-back', () => ret());
}

// ---------- 판 중간 화면 ----------
function diff(id, l) {                // 다음 단계에서 달라지는 수치
  const a = WEAPONS[id].st(l, 0), b = WEAPONS[id].st(l + 1, 0), n = { dmg: '피해', n: '개수', r: '범위', cd: '대기', pierce: '관통', hop: '튕김', share: '나눔 %', need: '필요한 혼' }, f = v => +(+v).toFixed(2);
  return Object.keys(n).filter(k => k in a && f(a[k]) !== f(b[k])).map(k => `<span>${n[k]} ${f(a[k])} → ${f(b[k])}</span>`).join(' ');
}
function card(c) {
  if (c.k === 'x') return `${img(c.id)}<strong>${c.id === 'cake' ? '떡' : '엽전 꾸러미'}</strong><p>${c.id === 'cake' ? '체력 40 회복' : '엽전 25개'}</p>`;
  if (c.k === 'e') { const w = WEAPONS[c.id]; return `${img(c.id)}<em>${w.n} 각성</em><strong>${w.evo}</strong><p>${w.ed}</p>`; }
  if (c.k === 'b') { const b = BOONS[c.id]; return `${img(b.i)}<em>${c.up ? `${c.up}번 받음` : '새 강화'}</em><strong>${b.n}</strong><p>${b.d}</p>`; }
  if (c.k === 'f') { const w = WEAPONS[c.id], v = n => `+${Math.round(n * FORGE * 100)}%`; return `${img(c.id)}<em>벼리기</em><strong>${c.evo ? w.evo : w.n}</strong><p>이 무기의 피해 ${c.up ? `${v(c.up)} → ` : ''}${v(c.up + 1)}</p>`; }
  const w = c.k === 'w', d = w ? WEAPONS[c.id] : PASSIVES[c.id];
  let pair = '';
  if (w) { const ok = G.pas[d.p]; pair = `<span class="pair ${ok ? 'ok' : ''}">${img(d.p)}${ok ? `${PASSIVES[d.p].n} 있음` : `${PASSIVES[d.p].n}${josa(PASSIVES[d.p].n)} 짝`}</span>`; }
  else if (d.ch) pair = `<span class="pair ok">${CHARS[d.ch].job} 전용 보물</span>`;
  else { const all = Object.keys(WEAPONS).filter(k => WEAPONS[k].p === c.id), own = all.filter(k => G.wep.some(x => x.id === k)), m = own.length ? own : all; if (m.length) pair = `<span class="pair ${own.length ? 'ok' : ''}">${m.map(img).join('')}${m.map(k => WEAPONS[k].n).join(', ')}의 짝</span>`; }
  return `${img(c.id)}<em>${c.up ? `${c.up} → ${c.up + 1}단계` : w ? '새 무기' : d.ch ? '새 보물' : '새 장신구'}</em><strong>${d.n}</strong><p>${w && c.up ? diff(c.id, c.up) : d.d}</p>${pair}`;
}
const josa = s => { const c = s.charCodeAt(s.length - 1) - 44032; return c >= 0 && c % 28 ? '과' : '와'; };
function levelUp(list = choices()) {
  G.state = 'level'; Snd.play('level');
  show(`<section class="cards"><h2>레벨 ${G.lv - G.pend + 1}</h2><div class="pick">${list.map(c => `<button class="card">${card(c)}</button>`).join('')}</div><div class="tools"><button class="btn" id="b-re" ${G.rerolls && list.some(c => c.k === 'w' || c.k === 'p') ? '' : 'disabled'}>다시 뽑기 (${G.rerolls})</button><button class="btn" id="b-book">조합표</button></div></section>`);
  on('.card', (b, i) => { if (performance.now() - shownAt < 260) return; take(list[i]); G.pend--; resume(); });
  on('#b-book', () => book(() => levelUp(list), true)); on('#b-re', () => { G.rerolls--; levelUp(); }); if (!matchMedia('(pointer:coarse)').matches) ov.querySelector('.card').focus({ preventScroll: true });
}
function forge() {                    // 끝없는 밤의 두목 상자: 무기 하나를 골라 벼린다
  const list = G.wep.map(w => ({ k: 'f', id: w.id, evo: w.evo, up: w.pow || 0 })); G.state = 'level'; Snd.play('evo');
  show(`<section class="cards"><h2>어떤 무기를 벼릴까</h2><div class="pick">${list.map(c => `<button class="card">${card(c)}</button>`).join('')}</div></section>`);
  on('.card', (b, i) => { if (performance.now() - shownAt < 260) return; take(list[i]); G.forge--; resume(); });
  if (!matchMedia('(pointer:coarse)').matches) ov.querySelector('.card').focus({ preventScroll: true });
}
function wish() {                     // 서낭당: 바치고 얻는다. 그냥 지나가도 된다
  const list = G.wish, met = G.kidNew; G.wish = null; G.kidNew = false; G.state = 'level'; Snd.play('bell');
  show(`<section class="cards"><h2>서낭당</h2>${met ? '<p class="met">혼령이 고마워하며 곁을 지키기로 했다</p>' : ''}<div class="pick">${list.map(k => { const w = WISHES[k]; return `<button class="card">${img(w.i)}<em>${w.c}</em><strong>${w.n}</strong><p>${w.d}</p></button>`; }).join('')}</div><div class="tools"><button class="btn" id="b-back">그냥 지나간다</button></div></section>`);
  on('.card', (b, i) => { if (performance.now() - shownAt < 350) return; const w = WISH[list[i]].go(); resume(); Snd.play(list[i] === 'pray' ? 'item' : 'evo'); if (w) toast(w.evo ? WEAPONS[w.id].evo : WEAPONS[w.id].n, w.evo ? '짝 없이 각성했다' : `${w.lv}단계가 되었다`); });
  on('#b-back', resume); if (!matchMedia('(pointer:coarse)').matches) ov.querySelector('.card').focus({ preventScroll: true });
}
function chest() {
  const got = openChest(G.chests.shift()), evo = got.some(c => c.k === 'e'); G.state = 'chest'; Snd.play(evo ? 'evo' : 'chest');
  show(`<section class="cards"><h2>${evo ? '각성' : '보물함'}</h2><div class="pick" ${got.length === 1 ? 'style="max-width:300px;margin:auto"' : ''}>${got.map(c => `<div class="card ${c.k === 'e' ? 'evo' : ''}">${card(c)}</div>`).join('')}</div><div class="tools"><button class="btn go" id="b-ok">받는다</button></div></section>`);
  on('#b-ok', () => { if (performance.now() - shownAt > 350) resume(); }); $('#b-ok').focus({ preventScroll: true });
}
function resume() { show('', false); G.state = 'play'; for (const k in keys) keys[k] = 0; stick.on = false; stick.dx = stick.dy = 0; G.p.inv = Math.max(G.p.inv, .35); }
function pause() {
  if (G.state !== 'play' && G.state !== 'pause') return; G.state = 'pause';
  show(`<section class="sheet" style="max-width:440px"><h2>숨을 고른다</h2><p>${mmss(G.t)} · 레벨 ${G.lv} · ${num(G.kills)}마리</p>${bars()}<div style="display:grid;gap:9px"><button class="btn go" id="b-go">계속한다</button><button class="btn" id="b-book">조합표</button><button class="btn" id="b-set">설정</button><button class="btn" id="b-quit">여기서 끝낸다</button></div></section>`);
  on('#b-go', resume); on('#b-book', () => book(pause, true)); on('#b-set', () => settings(pause)); on('#b-quit', () => finish(false));
}
const bars = () => { const a = Object.entries(G.by).filter(x => WEAPONS[x[0]] || ITEMS[x[0]] || ['skill', 'mirror', 'treasure', 'kid'].includes(x[0])).sort((a, b) => b[1] - a[1]).slice(0, 6), m = a[0]?.[1] || 1; return `<div class="bars">${a.map(([k, v]) => { const w = G.wep.find(w => w.id === k); return `<div>${img(k === 'skill' ? 'sk_' + G.ch : k === 'treasure' ? 't_' + G.ch : k)}<span>${ITEMS[k] ? ITEMS[k][0] : k === 'skill' ? SKILLS[G.ch].n : k === 'kid' ? '혼령' : k === 'mirror' ? '구리거울' : k === 'treasure' ? PASSIVES['t_' + G.ch].n : w?.evo ? WEAPONS[k].evo : WEAPONS[k].n}</span><span><i style="width:${Math.max(2, v / m * 100)}%"></i></span><b>${v > 99999 ? num(v / 10000) + '만' : num(v)}</b></div>`; }).join('')}</div>`; };

const result = () => ({ sec: Math.floor(G.t), kills: G.kills, lv: G.lv, weps: G.wep.map(w => w.id) });
const earn = win => Math.round(G.coins + G.t / 10 + G.kills / 40) + (win ? 150 : 0);
// 판 도중의 엽전과 기록을 기기에도 적어 둔다. 앱이 꺼지면 다음에 켤 때 챙긴다
const live = () => ['play', 'pause', 'level', 'chest', 'dying', 'dawn', 'choose'].includes(G.state);
function stash() { save.pend = { coins: earn(false), map: G.map, run: Net.run, r: result() }; store(); }
function claim() {
  const p = save.pend; if (!p) return 0; delete save.pend;
  save.coins += p.coins; (save.mb ??= {})[p.map] = Math.max(save.mb[p.map] || 0, p.r.sec); save.best = Math.max(save.best, p.r.sec); save.kills += p.r.kills;
  if (p.run && p.r.sec >= 5) Net.queue(p.run, p.r, true); store(); return p.coins;
}
setInterval(() => { if (live()) stash(); }, 10000);
// 판 도중에 창을 닫거나 다른 앱으로 넘어가면 그때까지의 기록을 남긴다
const keep = () => { if (live()) { Net.progress(result()); stash(); } };
addEventListener('pagehide', keep);
// 쓰러졌을 때: 앱에서 광고가 준비돼 있으면 한 판에 한 번 다시 일어설 수 있다
const dayKey = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
function fallen() {      // 한 판에 한 번, 광고를 보거나(앱) 친구에게 알리면(하루 한 번) 다시 일어선다
  const ad = Ads.ready('revive'), share = Share.can() && save.shareDay !== dayKey();
  if (G.adRise || !ad && !share) return finish(false);
  G.adRise = true; G.down = true; G.state = 'choose'; keep(); let busy = false; const run = G.runNo;
  show(`<section class="sheet" style="max-width:440px"><h2>여기서 끝인가</h2><p>${mmss(G.t)} · 레벨 ${G.lv} · ${num(G.kills)}마리<br>이 자리에서 다시 일어날 수 있어요.<br>한 판에 한 번만 쓸 수 있어요.</p><div style="display:grid;gap:9px">${ad ? '<button class="btn go" id="b-rise">광고 보고 일어선다</button>' : ''}${share ? `<button class="btn ${ad ? '' : 'go'}" id="b-share">친구에게 공유하고 일어선다</button>` : ''}<button class="btn" id="b-back">그만둔다</button></div>${share ? '<p class="cnt" role="status">공유는 하루에 한 번 쓸 수 있어요</p>' : ''}</section>`);
  const early = () => busy || performance.now() - shownAt < 500;      // 끌던 손가락에 잘못 눌리지 않게 한다
  const again = () => { G.down = false; resume(); rise(); }, here = () => G.state === 'choose' && G.down && G.runNo === run;
  on('#b-back', () => { if (!early()) finish(false); });
  if (ad) on('#b-rise', async () => { if (early()) return; busy = true; if (!await Ads.show('revive')) return finish(false); again(); });
  if (share) on('#b-share', async () => {      // 공유 창이 답하지 않아도 갇히지 않게 그만두기는 늘 눌린다
    if (early()) return; const ok = await Share.send(`첫닭에서 ${mmss(G.t)}를 버티고 요괴 ${num(G.kills)}마리를 잡았어! 너는 얼마나 버틸 수 있어?`);
    if (!here() || busy) return; if (!ok) { $('.cnt').textContent = '공유하지 않아서 아직 일어날 수 없어요'; return; }
    save.shareDay = dayKey(); store(); again();
  });
}
const opens = sec => sec >= NIGHT && Object.keys(MAPS).find(k => MAPS[k].need === G.map && !mapOpen(k));      // 이번 판으로 새로 열리는 맵
function finish(win) {                // 판이 끝났을 때
  const r = result(), coins = earn(win), best = r.sec > (save.mb?.[G.map] || 0), next = opens(r.sec);
  delete save.pend; save.coins += coins; (save.mb ??= {})[G.map] = Math.max(save.mb[G.map] || 0, r.sec); save.best = Math.max(save.best, r.sec); save.kills += r.kills; if (G.won) save.wins++; store(); G.state = 'end'; $('#hud').hidden = true;
  let msg = '기록을 남기는 중이에요', no = 0, twice = false;
  const offer = () => { const b = $('#b-twice'); if (b) b.hidden = twice || coins < 1 || !Ads.ready('double'); };
  const draw = () => {
    back = draw; show(`<section class="sheet"><h2>${G.won ? '날이 밝았다' : '밤에 스러지다'}</h2><p>${esc(G.name || '')} · ${M().n}${best ? ' · 내 최고 기록' : ''}</p>
    <div class="nums"><div><b>${mmss(r.sec)}</b><span>버틴 시간</span></div><div><b>${num(r.kills)}</b><span>처치</span></div><div><b>${r.lv}</b><span>레벨</span></div><div><b>+${num(twice ? coins * 2 : coins)}</b><span>엽전</span></div></div><button class="btn go" id="b-twice" style="width:100%;margin-bottom:12px" hidden>광고 보고 엽전 ${num(coins)}개 더 받기</button>${next ? `<div class="opened"><canvas width="440" height="190"></canvas><div><b>새 맵이 열렸다!</b><span>${MAPS[next].n} · ${LEVELS[MAPS[next].lv]}</span></div><button class="btn go" id="b-next">가 본다</button></div>` : ''}${bars()}
    <p id="saved" role="status">${msg}</p><button class="btn go" id="b-again" style="width:100%">다시 도전한다</button><div class="row" style="margin-top:9px"><button class="btn" id="b-maps">다른 맵</button><button class="btn" id="b-rank">순위표</button><button class="btn" id="b-home">처음으로</button></div>${coffee(G.won ? '함께 새벽을 맞은 개발자에게 커피 한 잔' : '다음 밤도 만들 수 있게, 개발자에게 커피 한 잔')}</section>`, true, true); bindCoffee(); Ads.change = offer; offer();
    on('#b-twice', async b => { if (b.disabled) return; b.disabled = true; if (await Ads.show('double') && !twice) { twice = true; save.coins += coins; store(); Snd.play('chest'); draw(); } else b.disabled = false; });
    if (next) { mapThumb($('.opened canvas'), next); on('#b-next', () => { back = null; save.map = next; save.signed.length ? ready(next) : begin(); }); } on('#b-again', () => { back = null; save.signed.length ? ready(G.map) : begin(); });      // 계약을 들고 있으면 값을 다시 보여 주고 시작한다
    on('#b-maps', () => { back = null; maps(); }); on('#b-rank', () => rank('all', G.map)); on('#b-home', () => { back = null; home(); });
  };
  const put = m => { msg = m; const e = $('#saved'); if (e && G.state === 'end') e.textContent = m; };
  const starting = Net.starting; let run = null;
  const send = () => starting.then(d => { run = d.run; Net.queue(run, r); return Net.finish(run, r); })
    .then(d => { Net.unqueue(run); put(`${M().n} 오늘 ${num(d.today)}위, 전체 ${num(d.all)}위에 올랐어요`); })
    .catch(e => {
      if (run && e.refused) { Net.unqueue(run); put('이번 기록은 순위표에 올리지 못했어요'); }
      else if (run && ++no < 3) setTimeout(send, 2500 * no);
      else put(run ? '인터넷이 이어지면 기록을 자동으로 올릴게요' : '인터넷 없이 시작한 판이라 순위표에는 오르지 않아요');
    });
  draw(); send();
}
function dawn() {
  G.state = 'choose'; const next = opens(G.t);
  show(`<section class="sheet" style="max-width:460px"><h2>꼬끼오!</h2><p>첫닭이 울고 요괴가 스러졌다.<br>${num(G.kills)}마리를 물리치고 12분을 버텼다.${next ? `<br><b class="new">새 맵 ‘${MAPS[next].n}’이 열렸다!</b>` : ''}</p><div style="display:grid;gap:9px"><button class="btn go" id="b-end">아침을 맞이한다</button><button class="btn" id="b-more">끝없는 밤으로 간다</button></div></section>`);
  on('#b-end', () => finish(true)); on('#b-more', () => { G.endless = true; G.bossT = 20; G.coins += 150; resume(); toast('끝없는 밤', '어디까지 버틸 수 있을까', 1); });
}

// ---------- 화면 위 정보 ----------
let gearKey = '';
function hud() {
  const T = mmss(G.t), t = $('#time'); if (t.textContent !== T) { t.textContent = T; $('#stage').textContent = G.horde > 0 ? `요괴 잔치 ${Math.ceil(G.horde)}초` : G.endless ? '끝없는 밤' : STAGES[Math.max(0, G.stage)][1]; }
  $('#xp i').style.width = clamp(G.xp / G.need, 0, 1) * 100 + '%'; $('#lv').textContent = '레벨 ' + G.lv; $('#kills').textContent = num(G.kills) + '마리'; $('#coins').textContent = '엽전 ' + num(G.coins);
  const sk = Math.max(0, G.p.sk), sb = $('#skill'); sb.className = sk ? 'wait' : ''; sb.style.setProperty('--c', sk ? sk / G.p.skT * 100 + '%' : '0%'); sb.lastElementChild.textContent = sk ? Math.ceil(sk) : '';
  const k = JSON.stringify([G.wep.map(w => [w.id, w.lv, w.evo, w.pow]), G.pas]); if (k !== gearKey) { gearKey = k; $('#gear').innerHTML = G.wep.map(w => `<span class="${w.evo ? 'e' : ''}">${img(w.id)}<b>${w.pow ? '+' + w.pow : w.evo ? '' : w.lv}</b></span>`).join('') + Object.entries(G.pas).map(([k, l]) => `<span class="p">${img(k)}<b>${l}</b></span>`).join(''); }
  const b = G.en.filter(e => e.b.boss && !e.dead).sort((a, b) => b.max - a.max)[0]; $('#boss').hidden = !b; if (b) { $('#boss span').textContent = b.b.n; $('#boss i').style.width = b.hp / b.max * 100 + '%'; }
}

// ---------- 조작 ----------
const keys = {}, MOVE = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  const c = e.code;
  if (G.state === 'play') { if (MOVE[c]) { keys[c] = 1; e.preventDefault(); } else if (c === 'Space') { e.preventDefault(); if (!e.repeat) skill(); } else if (c === 'Escape' || c === 'KeyP') pause(); return; }
  if (c === 'Escape') { if (G.state === 'pause') $('#b-go') ? resume() : pause(); else $('#b-back')?.click(); return; }
  if (G.state === 'level' && ov.querySelector('.card')) { const b = [...ov.querySelectorAll('.card')]; if (/^(Digit|Numpad)[1-6]$/.test(c)) b[+c.slice(-1) - 1]?.click(); else if (c === 'KeyR') $('#b-re')?.click(); else if (MOVE[c]) { const i = b.indexOf(document.activeElement), [x, y] = MOVE[c]; b[(i + (x || y) + b.length) % b.length].focus(); e.preventDefault(); } }
});
addEventListener('keyup', e => { keys[e.code] = 0; });
cv.addEventListener('pointerdown', e => { document.activeElement?.blur?.(); if (G.state !== 'play') return; Object.assign(stick, { on: true, id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }); cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => { if (!stick.on || e.pointerId !== stick.id) return; let x = e.clientX - stick.x, y = e.clientY - stick.y; const m = Math.hypot(x, y); if (m > 52) { x *= 52 / m; y *= 52 / m; } stick.dx = x; stick.dy = y; });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (e.pointerId === stick.id) { stick.on = false; stick.dx = stick.dy = 0; } });
cv.addEventListener('contextmenu', e => e.preventDefault());
$('#pause').addEventListener('click', pause);
$('#skill').addEventListener('pointerdown', e => { e.preventDefault(); skill(); });
addEventListener('click', () => { if (Snd.ctx?.state !== 'running') Snd.init(); }, true);      // 브라우저는 한 번 누른 뒤에야 소리를 낼 수 있다. 어디를 눌러도 음악이 시작된다
document.addEventListener('visibilitychange', () => { if (document.hidden) { keep(); if (G.state === 'play') pause(); Snd.ctx?.suspend(); } else Snd.ctx?.resume(); });
addEventListener('blur', () => { if (G.state === 'play') pause(); });
addEventListener('resize', () => { resize(); if (adBar.want && !adBar.tries) strip(true); else adShow(); placeTitle(); });      // 키보드가 내려가면 배너를 되돌린다
// 폰을 눕히면 안내(#turn)가 화면을 덮으므로 게임도 멈춘다. 조건은 style.css 의 #turn 과 같다
const lying = matchMedia('(orientation:landscape) and (pointer:coarse) and (max-height:500px) and (min-width:560px)');
lying.addEventListener('change', () => { if (lying.matches && G.state === 'play') pause(); });

// ---------- 루프: 규칙은 1초에 60번 고정 ----------
const STEP = 1 / 60; let last = 0, acc = 0, slow = 0, avg = .016, trial = null, fixedQ = false;
// 느린 기기는 해상도를 낮춘다. 낮춰도 빨라지지 않으면(저전력 모드의 30fps 제한 등) 되돌리고 그만둔다
function tuneQuality() {
  if (fixedQ) return;
  if (trial) { if (G.time > trial.t) { if (avg > trial.avg * .87) { quality = trial.q; fixedQ = true; resize(); } trial = null; slow = 0; } }
  else if (slow > .6 && quality > .55) { trial = { q: quality, avg, t: G.time + 2.5 }; quality -= .2; slow = 0; resize(); }
}
function after() {
  if (G.state === 'play') { if (G.chests.length) chest(); else if (G.forge > 0) forge(); else if (G.wish) wish(); else if (G.pend > 0) levelUp(); }
  else if (G.state === 'over') fallen(); else if (G.state === 'win') dawn();
}
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000 || 0); last = now;
  const run = ['play', 'dying', 'dawn'].includes(G.state);
  if (run) {
    let x = stick.dx / 40, y = stick.dy / 40; for (const k in MOVE) if (keys[k]) { x += MOVE[k][0]; y += MOVE[k][1]; } input.x = x; input.y = y;
    acc += dt; for (let i = 0; acc >= STEP && i < 4; i++) { acc -= STEP; update(STEP); after(); if (!['play', 'dying', 'dawn'].includes(G.state)) { acc = 0; break; } } if (acc > STEP * 2) acc = 0;
slow = slow * .98 + (dt > .024 ? .02 : 0); avg = avg * .97 + dt * .03; tuneQuality();
  } else G.time += G.state === 'title' ? dt : 0;
  if (G.state === 'end' || G.state === 'choose') { ctx.setTransform(1, 0, 0, 1, 0, 0); }
  render(dt); if (G.state !== 'title' && !$('#hud').hidden) { hud(); minimap(dt); }
}
makeArt(); resize(); Snd.set(save.opt.snd, save.opt.mus); home(); requestAnimationFrame(frame);
if (refund) { store(); popup('저승 계약 안내', `<h2>${shrineGone ? '성황당이 사라졌어요' : '계약이 바뀌었어요'}</h2><p>${shrineGone ? '그 자리에 <b class="new">저승 계약</b>이 생겼어요.' : '이제 계약은 <b class="new">한 판에 한 번</b> 쓰고 사라져요.<br>대신 값이 훨씬 싸졌어요.'}<br>쓰신 엽전 <b class="new">${num(refund)}개</b>를 모두 돌려드렸어요.</p>${answer(true, '계약 보기')}`, () => pacts()); }
{ const n = claim(); if (n && $('#b-purse')) $('#b-purse').innerHTML = purse(); if (n) toast(`엽전 ${num(n)}개`, '지난 판에서 번 것을 챙겼어요'); }
Net.flush(); addEventListener('online', () => Net.flush());
document.fonts?.load('400 72px "East Sea Dokdo"', '첫닭').catch(() => {});
Net.stats().then(d => { stats = d; statLine(true); }).catch(() => {});
