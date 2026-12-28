// 앱(Capacitor) 안에서만 하는 일: 저장 데이터 이중 보관과 진동. 웹에서는 아무것도 하지 않는다
if (IN_APP) {
  const KEY = 'firstrooster.v1', call = (plugin, fn, o) => Capacitor.nativePromise(plugin, fn, o).catch(() => {});
  // iOS 는 공간이 모자라면 웹 저장소를 비울 수 있다. 앱 저장소에도 적어 두고, 비었으면 되살린다
  const mirror = json => call('Preferences', 'set', { key: KEY, value: json });
  const had = localStorage.getItem(KEY);
  if (had) { onStore = mirror; mirror(had); }
  else Capacitor.nativePromise('Preferences', 'get', { key: KEY }).then(r => {
    if (r?.value) { localStorage.setItem(KEY, r.value); if (localStorage.getItem(KEY)) return location.reload(); }
    onStore = mirror; store();
  }, () => { onStore = mirror; });
  // 소리가 나는 순간에 맞춰 떤다. 소리를 꺼도 진동은 따로 켜고 끈다
  const FEEL = { tick: 'LIGHT', hurt: 'MEDIUM', level: 'LIGHT', boss: 'HEAVY', boom: 'HEAVY', chest: 'MEDIUM', evo: 'SUCCESS', dead: 'ERROR', crow: 'SUCCESS' };
  const play = Snd.play; let last = 0;
  Snd.play = function (n) {
    const f = FEEL[n], now = performance.now();
    if (f && save.opt.vib !== false && now - last > 90) { last = now; /^(SUCCESS|ERROR)$/.test(f) ? call('Haptics', 'notification', { type: f }) : call('Haptics', 'impact', { style: f }); }
    return play.call(this, n);
  };
  // 아이폰이 무음 모드여도 소리를 낸다. 게임에서 소리를 끄면 다른 앱의 음악을 끊지 않게 되돌린다 (iOS 16.4 부터)
  const session = on => { try { if (navigator.audioSession) navigator.audioSession.type = on ? 'playback' : 'ambient'; } catch {} };
  const set = Snd.set; Snd.set = function (on, music) { session(on); return set.call(this, on, music); };
  session(save.opt.snd);
  // 앱에서는 누르지 않아도 첫 화면부터 음악을 튼다. 전화 등으로 소리가 끊기면 다음에 누를 때 되살린다
  addEventListener('load', () => Snd.init());
  addEventListener('pointerdown', () => { if (Snd.ctx?.state !== 'running') Snd.init(); }, true);
  // 안드로이드의 뒤로 가기 단추. 첫 화면에서만 false 를 돌려주어 앱을 나간다 (MainActivity.java 가 부른다)
  window.onBack = () => {
    if (G.state === 'play') pause();
    else if (G.state === 'pause') $('#b-go') ? resume() : pause();
    else if (live()) $('#b-back')?.click();
    else { const b = $('#b-back') || (G.state === 'end' && $('#b-home')); if (!b) return false; b.click(); }
    return true;
  };
}
