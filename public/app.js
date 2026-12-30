// 앱(Capacitor) 안에서만 하는 일: 저장 데이터 이중 보관과 진동. 웹에서는 아무것도 하지 않는다
// 보상형 광고. 아이폰 앱에서만 켜진다. ready 가 false 면 화면에 광고 단추를 내지 않는다
const Ads = { ready: () => false, show: async () => false, change() {} };      // change: 광고가 준비되거나 사라지면 부른다. ui.js 가 채운다
// 친구에게 보내기. 기기의 공유 창을 띄우고, 정말 보냈을 때만 true 를 돌려준다. 카카오 전용 기능은 게임 앱에 막혀 있어 쓰지 않는다
const Share = {
  native: IN_APP && Capacitor.getPlatform() === 'ios',
  can() { return this.native || (!IN_APP && !!navigator.share && matchMedia('(pointer:coarse)').matches); },
  async send(text) {
    text += '\n' + (this.native ? `https://apps.apple.com/kr/app/id${STORE_ID}` : SITE);
    try {
      if (!this.native) { await navigator.share({ text }); return true; }
      const r = await Capacitor.nativePromise('Share', 'share', { text });
      return !/CopyToPasteboard|Print|ReadingList|SaveTo|reminders|mobilenotes/i.test(r?.activityType || '');      // 복사나 저장은 보낸 것이 아니다
    } catch { return false; }
  }
};
let storeVer = '';       // 앱스토어에 나와 있는 버전이 이 앱보다 새것이면 그 버전. ui.js 의 nudge 가 첫 화면에서 알린다
const newer = (a, b) => { const p = v => String(v).split('.').map(Number), x = p(a), y = p(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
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
  if (Capacitor.getPlatform() === 'ios') {
    // 인터넷이 없거나 답이 이상하면 조용히 넘어간다
    fetch(`https://itunes.apple.com/lookup?id=${STORE_ID}&country=kr&t=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout?.(9000) }).then(r => r.json())
      .then(d => { const v = d.results?.[0]?.version; if (/^\d+(\.\d+)*$/.test(v) && newer(v, APP_VERSION)) { storeVer = v; nudge(); } }).catch(() => {});
    const ad = (fn, o = {}) => Capacitor.nativePromise('AdMob', fn, o), TEST = 'ca-app-pub-3940256099942544/1712485313', OLD = 50 * 60e3;      // 받아 둔 광고는 한 시간이 지나면 못 쓴다
    const slot = {}; let busy = false, closed = null;
    // 두 자리가 같은 광고 단위(시험용)를 쓰면 받아 둔 광고도 하나다
    const unit = k => ADMOB[k] || TEST, of = k => slot[unit(k)] ??= { at: 0, no: 0, wait: false };
    const load = k => {
      const s = of(k); if (s.wait) return; s.wait = true; s.at = 0;
      ad('prepareRewardVideoAd', { adId: unit(k), npa: true }).then(() => { s.wait = false; s.no = 0; s.at = Date.now(); Ads.change(); },
        () => { setTimeout(() => { s.wait = false; load(k); }, Math.min(300, 15 * 2 ** s.no++) * 1000); });      // 인터넷이 없거나 광고가 없으면 천천히 다시 부른다
    };
    Ads.ready = k => { const s = of(k); if (s.at && Date.now() - s.at > OLD) load(k); return !busy && !!s.at; };
    // 끝까지 보았으면 true. 보상은 광고가 떠 있을 때 먼저 오므로, 광고가 닫힌 뒤에 돌려준다
    Ads.show = async k => {
      if (!Ads.ready(k)) return false; busy = true; let won = false; Snd.ctx?.suspend();
      const gone = new Promise(r => closed = r);
      try { await ad('showRewardVideoAd', { adId: unit(k) }); won = true; await gone; } catch {}
      busy = false; closed = null; of(k).at = 0; load(k); Snd.ctx?.resume(); Ads.change(); return won;
    };
    // 맞춤 광고를 쓰지 않으므로(npa) 추적 허용 창을 띄우지 않는다
    ad('initialize', { maxAdContentRating: 'ParentalGuidance' }).then(() => {
      Capacitor.addListener?.('AdMob', 'onRewardedVideoAdDismissed', () => closed?.());
      load('revive'); load('double');
    }).catch(() => {});
  }
}
