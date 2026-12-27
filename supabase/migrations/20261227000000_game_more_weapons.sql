-- 첫닭: 새 무기 4종(호랑이, 수탉, 소금, 각궁)을 기록에 허용한다. 나머지 검증은 그대로다.
create or replace function public.game_finish(p_run uuid, p_player text, p_seconds int, p_kills int, p_level int, p_weapons text[])
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_player text; r private.game_runs;
begin
  if p_player is null or p_player !~ '^[0-9a-f]{32}$' then raise exception 'BAD_PLAYER'; end if;
  v_player := private.game_hash('game', p_player);
  select * into r from private.game_runs where id = p_run and player_hash = v_player for update;
  if not found then raise exception 'NO_RUN'; end if;
  if r.finished_at is null then
    if p_seconds is null or p_kills is null or p_level is null
       or p_seconds < 0 or p_seconds > extract(epoch from now() - r.started_at) + 5
       or p_kills < 0 or p_kills > p_seconds * 30 + 100
       or p_level < 1 or p_level > 5 + p_seconds / 2
       or coalesce(cardinality(p_weapons), 0) > 5
       or not coalesce(p_weapons, '{}') <@ array['talis','bell','bean','bolt','blade','drum','fire','fan','tiger','hen','salt','bow'] then
      raise exception 'BAD_RESULT';
    end if;
    update private.game_runs set finished_at = now(), seconds = p_seconds, kills = p_kills, level = p_level, weapons = coalesce(p_weapons, '{}') where id = p_run;
  end if;
  return jsonb_build_object(
    'today', (select b.rank from private.game_best(r.day) b where b.player_hash = v_player),
    'all',   (select b.rank from private.game_best(null) b where b.player_hash = v_player));
end;
$$;
