-- 첫닭: 맵(field, bamboo, snow, hell)별 기록과 순위. 이미 있는 기록은 모두 달빛 들판(field)이다.
alter table private.game_runs add column if not exists map text not null default 'field';

drop function if exists private.game_best(date);
create or replace function private.game_best(p_day date, p_map text)
returns table (player_hash text, name text, ch text, seconds int, kills int, level int, weapons text[], map text, at timestamptz, rank bigint)
language sql stable security definer set search_path = ''
as $$
  select b.*, row_number() over (order by b.seconds desc, b.kills desc, b.finished_at)
  from (
    select distinct on (r.player_hash) r.player_hash, r.name, r.ch, r.seconds, r.kills, r.level, r.weapons, r.map, r.finished_at
    from private.game_runs r
    where r.finished_at is not null and (p_day is null or r.day = p_day) and (p_map is null or r.map = p_map)
    order by r.player_hash, r.seconds desc, r.kills desc, r.finished_at
  ) b
$$;
revoke all on function private.game_best(date, text) from public;

-- 맵을 보내지 않는 예전 화면은 field 로 기록된다
drop function if exists public.game_join(text, text, text);
create or replace function public.game_join(p_player text, p_name text, p_char text, p_map text default 'field')
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_name text := btrim(regexp_replace(normalize(coalesce(p_name, ''), NFC), '\s+', ' ', 'g'));
  squashed text := regexp_replace(lower(v_name), '[^0-9a-z가-힣ㄱ-ㅎㅏ-ㅣ]', '', 'g');
  v_player text; v_net text; v_id uuid;
begin
  if p_player is null or p_player !~ '^[0-9a-f]{32}$' then raise exception 'BAD_PLAYER'; end if;
  if p_char is null or p_char not in ('mudang', 'seonbi', 'geomgaek') then raise exception 'BAD_CHAR'; end if;
  if p_map is null or p_map not in ('field', 'bamboo', 'snow', 'hell') then raise exception 'BAD_MAP'; end if;
  if char_length(v_name) not between 2 and 10 or squashed = '' or v_name ~ '[[:cntrl:]]' then raise exception 'BAD_NAME'; end if;
  if squashed ~ '^0\d{8,10}$' or exists (select 1 from public.banned_words where position(word in squashed) > 0) then
    raise exception 'BANNED_NAME';
  end if;
  v_player := private.game_hash('game', p_player);
  if private.client_network() is not null then v_net := private.game_hash('game-net', private.client_network()); end if;
  if (select count(*) from private.game_runs where player_hash = v_player and started_at > now() - interval '10 minutes') >= 30
     or (v_net is not null and (select count(*) from private.game_runs where net_hash = v_net and started_at > now() - interval '1 hour') >= 400) then
    raise exception 'RATE_LIMIT';
  end if;
  v_name := private.game_assign_name(v_player, v_name);
  insert into private.game_runs (player_hash, net_hash, name, ch, map) values (v_player, v_net, v_name, p_char, p_map) returning id into v_id;
  return jsonb_build_object('run', v_id, 'name', v_name);
end;
$$;
revoke all on function public.game_join(text, text, text, text) from public;
grant execute on function public.game_join(text, text, text, text) to anon, authenticated;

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
  return jsonb_build_object(            -- 같은 맵 안에서의 순위
    'today', (select b.rank from private.game_best(r.day, r.map) b where b.player_hash = v_player),
    'all',   (select b.rank from private.game_best(null, r.map) b where b.player_hash = v_player));
end;
$$;

drop function if exists public.game_board(text, text);
create or replace function public.game_board(p_scope text, p_player text, p_map text default null)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  today date := private.kst_today(); v_player text; v_rows jsonb; v_me bigint;
begin
  if p_player ~ '^[0-9a-f]{32}$' then v_player := private.game_hash('game', p_player); end if;
  if p_scope = 'mine' then
    select coalesce(jsonb_agg(to_jsonb(x)), '[]') into v_rows from (
      select name, ch, seconds, kills, level, weapons, map, finished_at as at, true as me from private.game_runs
      where player_hash = v_player and finished_at is not null and (p_map is null or map = p_map) order by finished_at desc limit 50) x;
  else
    select coalesce(jsonb_agg(jsonb_build_object('name', b.name, 'ch', b.ch, 'seconds', b.seconds, 'kills', b.kills, 'level', b.level, 'weapons', b.weapons, 'map', b.map, 'at', b.at,
             'me', b.player_hash is not distinct from v_player) order by b.rank) filter (where b.rank <= 50), '[]'),
           max(b.rank) filter (where b.player_hash = v_player)
      into v_rows, v_me from private.game_best(case when p_scope = 'today' then today end, p_map) b;
  end if;
  return jsonb_build_object('rows', v_rows, 'me', v_me, 'stats', (
    select jsonb_build_object(
      'today_players', count(distinct player_hash) filter (where day = today), 'today_plays', count(*) filter (where day = today),
      'total_players', count(distinct player_hash), 'total_plays', count(*)) from private.game_runs));
end;
$$;
revoke all on function public.game_board(text, text, text) from public;
grant execute on function public.game_board(text, text, text) to anon, authenticated;
notify pgrst, 'reload schema';
