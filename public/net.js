// 기록 서버(Supabase RPC). 연결이 안 돼도 게임은 그대로 할 수 있다.
const Net = {
  run: null, starting: null, sent: -1, cache: {},
  id() {
    if (!save.pid) { save.pid = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); store(); }
    return save.pid;
  },
  async rpc(fn, body) {
    const r = await fetch(`${SUPABASE.url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: SUPABASE.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout?.(9000) });
    const d = await r.json().catch(() => null); if (!r.ok) throw new Error(d?.message || 'HTTP ' + r.status); return d;
  },
  start(name, ch, map) { this.run = null; this.sent = -1; this.starting = this.rpc('game_join', { p_player: this.id(), p_name: name, p_char: ch, p_map: map }).then(d => { this.run = d.run; return d; }); this.starting.catch(() => {}); return this.starting; },
  async finish(r) {
    this.cache = {}; const { run } = await this.starting;     // 시작 등록이 안 됐으면 여기서 실패한다
    return this.rpc('game_finish', { p_run: run, p_player: this.id(), p_seconds: r.sec, p_kills: r.kills, p_level: r.lv, p_weapons: r.weps });
  },
  // 창을 닫는 순간에도 나가도록 sendBeacon 을 쓴다. 돌아와서 이어 하면 마지막 기록으로 덮어쓴다
  progress(r) {
    if (!this.run || r.sec < 5 || r.sec === this.sent) return; this.sent = r.sec;
    const body = new URLSearchParams({ p_run: this.run, p_player: this.id(), p_seconds: r.sec, p_kills: r.kills, p_level: r.lv, p_weapons: r.weps.join(',') });
    try { navigator.sendBeacon(`${SUPABASE.url}/rest/v1/rpc/game_progress?apikey=${SUPABASE.key}`, body); } catch {}
  },
  report(name) { return this.rpc('game_report', { p_player: this.id(), p_name: name }); },
  async forget() { await this.rpc('game_forget', { p_player: this.id() }); this.cache = {}; this.run = null; },
  stats() { return this.rpc('game_stats', {}); },
  async board(scope, map = null) {       // 같은 순위표를 20초 안에 다시 열면 받아 둔 것을 쓴다
    const k = scope + map, c = this.cache[k]; if (c && Date.now() - c.at < 20000) return c.d;
    const d = await this.rpc('game_board', { p_scope: scope, p_player: this.id(), p_map: map }); this.cache[k] = { at: Date.now(), d }; return d;
  }
};
