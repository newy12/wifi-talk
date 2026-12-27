-- 첫닭: 사람이 많아져도 버티도록 순위와 집계를 미리 계산해 두고, 창을 닫은 판도 기록한다
--
-- - game_scores: (기간, 맵, 사람)마다 최고 기록 한 줄. 순위표는 색인에서 50줄만 읽는다
-- - game_totals: 플레이 수 집계. 전체 기록을 세지 않는다
-- - partial: 도중에 창을 닫은 판. 돌아와서 이어 하면 더 좋은 기록으로 덮어쓴다
-- 기간(scope)은 날짜, 전체 기간은 0001-01-01. 맵 '*' 는 모든 맵.
alter table private.game_runs add column if not exists partial boolean not null default false;

create table if not exists private.game_scores (
  scope date not null, board text not null, player_hash text not null,
  name text not null, ch text not null, seconds int not null, kills int not null, level int not null,
  weapons text[] not null, map text not null, at timestamptz not null,
  primary key (scope, board, player_hash)
);
create index if not exists game_scores_rank_idx on private.game_scores (scope, board, seconds desc, kills desc, at);
create table if not exists private.game_totals (scope date primary key, plays bigint not null default 0, players bigint not null default 0);
create table if not exists private.game_players (player_hash text primary key, last_day date not null);
revoke all on private.game_scores, private.game_totals, private.game_players from public, anon, authenticated;

-- 이미 있는 기록 옮기기
insert into private.game_scores
select distinct on (s.scope, b.board, r.player_hash) s.scope, b.board, r.player_hash, r.name, r.ch, r.seconds, r.kills, r.level, coalesce(r.weapons, '{}'), r.map, r.finished_at
from private.game_runs r
cross join lateral (values (r.day), (date '0001-01-01')) s(scope)
cross join lateral (values (r.map), ('*')) b(board)
where r.finished_at is not null
order by s.scope, b.board, r.player_hash, r.seconds desc, r.kills desc, r.finished_at
on conflict do nothing;
insert into private.game_totals select day, count(*), count(distinct player_hash) from private.game_runs group by day on conflict do nothing;
insert into private.game_totals select date '0001-01-01', count(*), count(distinct player_hash) from private.game_runs on conflict do nothing;
insert into private.game_players select player_hash, max(day) from private.game_runs group by 1 on conflict do nothing;

create or replace function private.game_rank(p_scope date, p_board text, p_player_hash text)
returns bigint language sql stable security definer set search_path = ''
as $$
  select 1 + (select count(*) from private.game_scores s
              where s.scope = p_scope and s.board = p_board and s.seconds >= m.seconds
                and (s.seconds > m.seconds or s.kills > m.kills or (s.kills = m.kills and s.at < m.at)))
  from private.game_scores m where m.scope = p_scope and m.board = p_board and m.player_hash = p_player_hash
$$;
revoke all on function private.game_rank(date, text, text) from public;

create or replace function public.game_join(p_player text, p_name text, p_char text, p_map text default 'field')
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_name text := btrim(regexp_replace(normalize(coalesce(p_name, ''), NFC), '\s+', ' ', 'g'));
  squashed text := regexp_replace(lower(v_name), '[^0-9a-z가-힣ㄱ-ㅎㅏ-ㅣ]', '', 'g');
  today date := private.kst_today();
  v_player text; v_net text; v_id uuid; v_last date;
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
  -- 통신사 데이터망은 많은 사람이 한 IP 를 함께 쓰므로 네트워크 한도는 넉넉히 둔다
  if (select count(*) from private.game_runs where player_hash = v_player and started_at > now() - interval '10 minutes') >= 30
     or (v_net is not null and (select count(*) from private.game_runs where net_hash = v_net and started_at > now() - interval '1 hour') >= 5000) then
    raise exception 'RATE_LIMIT';
  end if;
  v_name := private.game_assign_name(v_player, v_name);
  insert into private.game_runs (player_hash, net_hash, name, ch, map, day) values (v_player, v_net, v_name, p_char, p_map, today) returning id into v_id;

  select last_day into v_last from private.game_players where player_hash = v_player;
  insert into private.game_players values (v_player, today) on conflict (player_hash) do update set last_day = excluded.last_day;
  insert into private.game_totals values (date '0001-01-01', 1, 1)
    on conflict (scope) do update set plays = game_totals.plays + 1, players = game_totals.players + (v_last is null)::int;
  insert into private.game_totals values (today, 1, 1)
    on conflict (scope) do update set plays = game_totals.plays + 1, players = game_totals.players + (v_last is distinct from today)::int;
  return jsonb_build_object('run', v_id, 'name', v_name);
end;
$$;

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
     or p_kills < 0 or p_kills > p_seconds * 30 + 100
     or p_level < 1 or p_level > 5 + p_seconds / 2
     or cardinality(w) > 5
     or not w <@ array['talis','bell','bean','bolt','blade','drum','fire','fan','tiger','hen','salt','bow'] then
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

create or replace function public.game_finish(p_run uuid, p_player text, p_seconds int, p_kills int, p_level int, p_weapons text[])
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare r private.game_runs;
begin
  r := private.game_apply(p_run, p_player, p_seconds, p_kills, p_level, p_weapons, false);
  return jsonb_build_object('today', private.game_rank(r.day, r.map, r.player_hash), 'all', private.game_rank(date '0001-01-01', r.map, r.player_hash));
end;
$$;

-- 도중에 창을 닫거나 다른 앱으로 넘어갈 때
create or replace function public.game_progress(p_run uuid, p_player text, p_seconds int, p_kills int, p_level int, p_weapons text)
returns void language plpgsql volatile security definer set search_path = ''
as $$ begin perform private.game_apply(p_run, p_player, p_seconds, p_kills, p_level, string_to_array(nullif(p_weapons, ''), ','), true); end; $$;

create or replace function public.game_stats()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('today_players', coalesce(t.players, 0), 'today_plays', coalesce(t.plays, 0), 'total_players', coalesce(a.players, 0), 'total_plays', coalesce(a.plays, 0))
  from (select 1) x left join private.game_totals t on t.scope = private.kst_today() left join private.game_totals a on a.scope = date '0001-01-01'
$$;

create or replace function public.game_board(p_scope text, p_player text, p_map text default null)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  v_scope date := case when p_scope = 'today' then private.kst_today() else date '0001-01-01' end;
  v_board text := coalesce(p_map, '*'); v_player text; v_rows jsonb; v_me bigint;
begin
  if p_player ~ '^[0-9a-f]{32}$' then v_player := private.game_hash('game', p_player); end if;
  if p_scope = 'mine' then
    select coalesce(jsonb_agg(to_jsonb(x)), '[]') into v_rows from (
      select name, ch, seconds, kills, level, weapons, map, finished_at as at, true as me from private.game_runs
      where player_hash = v_player and finished_at is not null and (p_map is null or map = p_map) order by finished_at desc limit 50) x;
  else
    select coalesce(jsonb_agg(to_jsonb(x) - 'player_hash'), '[]') into v_rows from (
      select s.*, s.player_hash is not distinct from v_player as me from private.game_scores s
      where s.scope = v_scope and s.board = v_board order by s.seconds desc, s.kills desc, s.at limit 50) x;
    v_me := private.game_rank(v_scope, v_board, v_player);
  end if;
  return jsonb_build_object('rows', v_rows, 'me', v_me, 'stats', public.game_stats());
end;
$$;
revoke all on function public.game_progress(uuid, text, int, int, int, text) from public;
revoke all on function public.game_stats() from public;
grant execute on function public.game_progress(uuid, text, int, int, int, text) to anon, authenticated;
grant execute on function public.game_stats() to anon, authenticated;

-- 지난 날짜의 오늘 순위표는 일주일 뒤 지운다 (원본 기록은 game_runs 에 남는다)
select cron.schedule('purge-game-day-scores', '15 19 * * *', $$delete from private.game_scores where scope > date '0001-01-01' and scope < private.kst_today() - 7$$);
notify pgrst, 'reload schema';
