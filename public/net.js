// 기록 서버(Supabase RPC). 연결이 안 돼도 게임은 그대로 할 수 있다.
const Net = {
  run: null, starting: null,
  id() {
    if (!save.pid) { save.pid = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); store(); }
    return save.pid;
  },
  async rpc(fn, body) {
    const r = await fetch(`${SUPABASE.url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: SUPABASE.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout?.(9000) });
    const d = await r.json().catch(() => null); if (!r.ok) throw new Error(d?.message || 'HTTP ' + r.status); return d;
  },
  start(name, ch, map) { this.starting = this.rpc('game_join', { p_player: this.id(), p_name: name, p_char: ch, p_map: map }).then(d => { this.run = d.run; return d; }); this.starting.catch(() => {}); return this.starting; },
  async finish(r) {
    const { run } = await this.starting;     // 시작 등록이 안 됐으면 여기서 실패한다
    return this.rpc('game_finish', { p_run: run, p_player: this.id(), p_seconds: r.sec, p_kills: r.kills, p_level: r.lv, p_weapons: r.weps });
  },
  board(scope, map = null) { return this.rpc('game_board', { p_scope: scope, p_player: this.id(), p_map: map }); }
};
