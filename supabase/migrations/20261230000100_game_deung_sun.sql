-- 첫닭: 새 무기 둘(연등, 해거울)을 허용한다. 나머지는 그대로다
-- 기록 검증과 저장. 끝난 판은 바꿀 수 없고, 도중에 저장한 판만 더 긴 기록으로 바꿀 수 있다
create or replace function private.game_apply(p_run uuid, p_player text, p_seconds int, p_kills int, p_level int, p_weapons text[], p_partial boolean)
returns private.game_runs language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_player text; r private.game_runs; w text[] := coalesce(p_weapons, '{}');
begin
  if p_player is null or p_player !~ '^[0-9a-f]{32}$' then raise exception 'BAD_PLAYER'; end if;
  v_player := private.game_hash('game', p_player);
  select * into r from private.game_runs where id = p_run and player_hash = v_player for update;
  if not found then raise exception 'NO_RUN'; end if;
  if r.finished_at is not null and not r.partial then return r; end if;
  if p_seconds is null or p_kills is null or p_level is null
     or p_seconds < 0 or p_seconds > extract(epoch from now() - r.started_at) + 5
     or p_kills < 0 or p_kills > p_seconds * 60 + 100
     or p_level < 1 or p_level > 5 + p_seconds / 2
     or cardinality(w) > 6
     or not w <@ array['talis','bell','bean','bolt','blade','drum','fire','fan','tiger','hen','salt','bow','net','top','totem','stars','kite','jar','deung','sun'] then
    raise exception 'BAD_RESULT';
  end if;
  if r.partial and p_seconds < r.seconds then return r; end if;
  update private.game_runs set finished_at = now(), seconds = p_seconds, kills = p_kills, level = p_level, weapons = w, partial = p_partial where id = p_run returning * into r;
  insert into private.game_scores as s
  select a.scope, b.board, v_player, r.name, r.ch, r.seconds, r.kills, r.level, r.weapons, r.map, r.finished_at
  from (values (r.day), (date '0001-01-01')) a(scope), (values (r.map), ('*')) b(board)
  on conflict (scope, board, player_hash) do update
    set name = excluded.name, ch = excluded.ch, seconds = excluded.seconds, kills = excluded.kills, level = excluded.level, weapons = excluded.weapons, map = excluded.map, at = excluded.at
    where (excluded.seconds, excluded.kills) > (s.seconds, s.kills);
  return r;
end;
$$;
revoke all on function private.game_apply(uuid, text, int, int, int, text[], boolean) from public;
