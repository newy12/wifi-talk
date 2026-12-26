-- =====================================================================
-- 첫닭: 플레이 기록, 순위표, 오늘·누적 플레이 수
--
-- - 로그인 없음. 기기마다 무작위 ID 를 두고 서버에는 HMAC 해시만 저장한다
-- - 테이블은 private 스키마에 있어 직접 읽고 쓸 수 없고, 아래 함수로만 다룬다
-- - 판을 시작할 때 서버가 시각을 적어 두고, 끝날 때 그보다 긴 기록은 거부한다
-- - 기록은 지우지 않는다 (누적 플레이 집계용)
-- =====================================================================
create table if not exists private.game_runs (
  id          uuid primary key default gen_random_uuid(),
  player_hash text not null,
  net_hash    text,
  name        text not null,
  ch          text not null,
  day         date not null default private.kst_today(),
  started_at  timestamptz not null default now(),
  finished_at timestamptz,
  seconds     int,
  kills       int,
  level       int,
  weapons     text[]
);
create index if not exists game_runs_day_idx on private.game_runs (day, player_hash);
create index if not exists game_runs_player_idx on private.game_runs (player_hash, seconds desc, kills desc);
create index if not exists game_runs_net_idx on private.game_runs (net_hash, started_at);
revoke all on private.game_runs from public, anon, authenticated;

create or replace function private.game_hash(p_kind text, p_value text)
returns text language sql stable security definer set search_path = ''
as $$
  select left(encode(extensions.hmac(p_kind || '|' || p_value, value, 'sha256'), 'hex'), 32)
  from private.secrets where name = 'network_hmac'
$$;
revoke all on function private.game_hash(text, text) from public;

create or replace function public.game_start(p_player text, p_name text, p_char text)
returns uuid language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_name text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  squashed text := regexp_replace(lower(coalesce(p_name, '')), '[^0-9a-z가-힣ㄱ-ㅎㅏ-ㅣ]', '', 'g');
  v_player text; v_net text; v_id uuid;
begin
  if p_player is null or p_player !~ '^[0-9a-f]{32}$' then raise exception 'BAD_PLAYER'; end if;
  if p_char is null or p_char not in ('mudang', 'seonbi', 'geomgaek') then raise exception 'BAD_CHAR'; end if;
  if char_length(v_name) not between 2 and 10 or squashed = '' or v_name ~ '[[:cntrl:]]' then raise exception 'BAD_NAME'; end if;
  if squashed ~ '^0\d{8,10}$' or exists (select 1 from public.banned_words where position(word in squashed) > 0) then
    raise exception 'BANNED_NAME';
  end if;
  v_player := private.game_hash('game', p_player);
  if private.client_network() is not null then v_net := private.game_hash('game-net', private.client_network()); end if;
  -- 도배 방지: 기기당 10분에 30판, 네트워크당 1시간에 400판
  if (select count(*) from private.game_runs where player_hash = v_player and started_at > now() - interval '10 minutes') >= 30
     or (v_net is not null and (select count(*) from private.game_runs where net_hash = v_net and started_at > now() - interval '1 hour') >= 400) then
    raise exception 'RATE_LIMIT';
  end if;
  insert into private.game_runs (player_hash, net_hash, name, ch) values (v_player, v_net, v_name, p_char) returning id into v_id;
  return v_id;
end;
$$;

-- 한 사람당 가장 좋은 기록 하나씩. p_day 가 null 이면 전체 기간
create or replace function private.game_best(p_day date)
returns table (player_hash text, name text, ch text, seconds int, kills int, level int, weapons text[], at timestamptz, rank bigint)
language sql stable security definer set search_path = ''
as $$
  select b.*, row_number() over (order by b.seconds desc, b.kills desc, b.finished_at)
  from (
    select distinct on (r.player_hash) r.player_hash, r.name, r.ch, r.seconds, r.kills, r.level, r.weapons, r.finished_at
    from private.game_runs r
    where r.finished_at is not null and (p_day is null or r.day = p_day)
    order by r.player_hash, r.seconds desc, r.kills desc, r.finished_at
  ) b
$$;
revoke all on function private.game_best(date) from public;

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
  if r.finished_at is null then          -- 다시 보내도 처음 기록이 유지된다
    if p_seconds is null or p_kills is null or p_level is null
       or p_seconds < 0 or p_seconds > extract(epoch from now() - r.started_at) + 5
       or p_kills < 0 or p_kills > p_seconds * 30 + 100
       or p_level < 1 or p_level > 5 + p_seconds / 2
       or coalesce(cardinality(p_weapons), 0) > 5
       or not coalesce(p_weapons, '{}') <@ array['talis','bell','bean','bolt','blade','drum','fire','fan'] then
      raise exception 'BAD_RESULT';
    end if;
    update private.game_runs set finished_at = now(), seconds = p_seconds, kills = p_kills, level = p_level, weapons = coalesce(p_weapons, '{}') where id = p_run;
  end if;
  return jsonb_build_object(
    'today', (select b.rank from private.game_best(r.day) b where b.player_hash = v_player),
    'all',   (select b.rank from private.game_best(null) b where b.player_hash = v_player));
end;
$$;

create or replace function public.game_board(p_scope text, p_player text)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  today date := private.kst_today(); v_player text; v_rows jsonb; v_me bigint;
begin
  if p_player ~ '^[0-9a-f]{32}$' then v_player := private.game_hash('game', p_player); end if;
  if p_scope = 'mine' then
    select coalesce(jsonb_agg(to_jsonb(x)), '[]') into v_rows from (
      select name, ch, seconds, kills, level, weapons, finished_at as at, true as me from private.game_runs
      where player_hash = v_player and finished_at is not null order by finished_at desc limit 50) x;
  else
    select coalesce(jsonb_agg(jsonb_build_object('name', b.name, 'ch', b.ch, 'seconds', b.seconds, 'kills', b.kills, 'level', b.level, 'weapons', b.weapons, 'at', b.at,
             'me', b.player_hash is not distinct from v_player) order by b.rank) filter (where b.rank <= 50), '[]'),
           max(b.rank) filter (where b.player_hash = v_player)
      into v_rows, v_me from private.game_best(case when p_scope = 'today' then today end) b;
  end if;
  return jsonb_build_object('rows', v_rows, 'me', v_me, 'stats', (
    select jsonb_build_object(
      'today_players', count(distinct player_hash) filter (where day = today), 'today_plays', count(*) filter (where day = today),
      'total_players', count(distinct player_hash), 'total_plays', count(*)) from private.game_runs));
end;
$$;

revoke all on function public.game_start(text, text, text) from public;
revoke all on function public.game_finish(uuid, text, int, int, int, text[]) from public;
revoke all on function public.game_board(text, text) from public;
grant execute on function public.game_start(text, text, text) to anon, authenticated;
grant execute on function public.game_finish(uuid, text, int, int, int, text[]) to anon, authenticated;
grant execute on function public.game_board(text, text) to anon, authenticated;
