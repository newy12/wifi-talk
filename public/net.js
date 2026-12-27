// 기록 서버(Supabase RPC). 연결이 안 돼도 게임은 그대로 할 수 있다.
const Net = {
  run: null, starting: null, sent: -1, cache: {},
  id() {
    if (!save.pid) { save.pid = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); store(); }
    return save.pid;
  },
  async rpc(fn, body) {
    const r = await fetch(`${SUPABASE.url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: SUPABASE.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout?.(9000) });
    const d = await r.json().catch(() => null); if (!r.ok) throw Object.assign(new Error(d?.message || 'HTTP ' + r.status), { refused: r.status < 500 }); return d;
  },
  start(name, ch, map) { this.run = null; this.sent = -1; this.starting = this.rpc('game_join', { p_player: this.id(), p_name: name, p_char: ch, p_map: map }).then(d => { this.run = d.run; return d; }); this.starting.catch(() => {}); return this.starting; },
  finish(run, r) { this.cache = {}; return this.rpc('game_finish', { p_run: run, p_player: this.id(), p_seconds: r.sec, p_kills: r.kills, p_level: r.lv, p_weapons: r.weps }); },
  // 보내지 못한 기록은 기기에 두었다가 인터넷이 이어지면 다시 보낸다. part: 도중에 꺼진 판
  queue(run, r, part) { save.queue = [...(save.queue || []).filter(q => q.run !== run), { run, r, part }].slice(-20); store(); },
  unqueue(run) { if (save.queue) { save.queue = save.queue.filter(q => q.run !== run); store(); } },
  async flush() {
    for (const { run, r, part } of [...(save.queue || [])]) {
      try { await (part ? this.rpc('game_progress', { p_run: run, p_player: this.id(), p_seconds: r.sec, p_kills: r.kills, p_level: r.lv, p_weapons: r.weps.join(',') }) : this.finish(run, r)); this.cache = {}; }
      catch (e) { if (!e.refused) return; }     // 아직 연결이 안 된다. 서버가 거절한 기록은 버린다
      this.unqueue(run);
    }
  },
  // 창을 닫는 순간에도 나가도록 sendBeacon 을 쓴다. 돌아와서 이어 하면 마지막 기록으로 덮어쓴다
  progress(r) {
    if (!this.run || r.sec < 5 || r.sec === this.sent) return; this.sent = r.sec;
    const body = new URLSearchParams({ p_run: this.run, p_player: this.id(), p_seconds: r.sec, p_kills: r.kills, p_level: r.lv, p_weapons: r.weps.join(',') });
    try { navigator.sendBeacon(`${SUPABASE.url}/rest/v1/rpc/game_progress?apikey=${SUPABASE.key}`, body); } catch {}
  },
  report(name) { return this.rpc('game_report', { p_player: this.id(), p_name: name }); },
  unreport(name) { return this.rpc('game_unreport', { p_player: this.id(), p_name: name }); },
  async forget() { save.queue = []; store(); await this.rpc('game_forget', { p_player: this.id() }); this.cache = {}; this.run = null; },
  stats() { return this.rpc('game_stats', {}); },
  async board(scope, map = null) {       // 같은 순위표를 20초 안에 다시 열면 받아 둔 것을 쓴다
    const k = scope + map, c = this.cache[k]; if (c && Date.now() - c.at < 20000) return c.d;
    const d = await this.rpc('game_board', { p_scope: scope, p_player: this.id(), p_map: map }); this.cache[k] = { at: Date.now(), d }; return d;
  }
};
