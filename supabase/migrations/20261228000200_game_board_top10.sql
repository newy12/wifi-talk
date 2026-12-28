-- 첫닭: 순위표는 10위까지만 내려 준다. total 은 순위에 오른 사람 수, mine 은 10위 밖에 있는 내 기록이다.
create or replace function public.game_board(p_scope text, p_player text, p_map text default null)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  v_scope date := case when p_scope = 'today' then private.kst_today() else date '0001-01-01' end;
  v_board text := coalesce(p_map, '*'); v_player text; v_rows jsonb; v_me bigint; v_total bigint; v_mine jsonb;
begin
  if p_player ~ '^[0-9a-f]{32}$' then v_player := private.game_hash('game', p_player); end if;
  if p_scope = 'mine' then
    select coalesce(jsonb_agg(to_jsonb(x)), '[]') into v_rows from (
      select name, ch, seconds, kills, level, weapons, map, finished_at as at, true as me from private.game_runs
      where player_hash = v_player and finished_at is not null and (p_map is null or map = p_map) order by finished_at desc limit 50) x;
  else
    select coalesce(jsonb_agg(to_jsonb(x) - 'player_hash'), '[]') into v_rows from (
      select s.*, s.player_hash is not distinct from v_player as me from private.game_scores s
      where s.scope = v_scope and s.board = v_board order by s.seconds desc, s.kills desc, s.at limit 10) x;
    select count(*) into v_total from private.game_scores s where s.scope = v_scope and s.board = v_board;
    v_me := private.game_rank(v_scope, v_board, v_player);
    if v_me > 10 then
      select to_jsonb(s) - 'player_hash' || '{"me": true}' into v_mine from private.game_scores s
        where s.scope = v_scope and s.board = v_board and s.player_hash = v_player;
    end if;
  end if;
  return jsonb_build_object('rows', v_rows, 'me', v_me, 'total', v_total, 'mine', v_mine, 'stats', public.game_stats());
end;
$$;
notify pgrst, 'reload schema';
