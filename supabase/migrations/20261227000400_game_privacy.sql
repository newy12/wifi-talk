-- 첫닭: 앱 심사 준비. 이름 신고, 내 기록 지우기, 접속망 해시 보관 기간
create table if not exists private.game_reports (
  name          text not null,
  reporter_hash text not null,
  created_at    timestamptz not null default now(),
  primary key (name, reporter_hash)
);
create index if not exists game_reports_reporter_idx on private.game_reports (reporter_hash, created_at);
revoke all on private.game_reports from public, anon, authenticated;

-- 순위표에 있는 이름만 신고할 수 있다. 기기당 하루 20번
create or replace function public.game_report(p_player text, p_name text)
returns void language plpgsql volatile security definer set search_path = ''
as $$
declare v_player text;
begin
  if p_player is null or p_player !~ '^[0-9a-f]{32}$' then raise exception 'BAD_PLAYER'; end if;
  v_player := private.game_hash('game', p_player);
  if not exists (select 1 from private.game_names where lower(name) = lower(p_name)) then raise exception 'NO_NAME'; end if;
  if (select count(*) from private.game_reports where reporter_hash = v_player and created_at > now() - interval '1 day') >= 20 then raise exception 'RATE_LIMIT'; end if;
  insert into private.game_reports (name, reporter_hash) values (p_name, v_player) on conflict do nothing;
end;
$$;

-- 관리자용(SQL 편집기): 부적절한 이름을 '이름없음'으로 바꾼다. 같은 기기가 다시 적어도 바뀐 이름을 받는다
create or replace function private.game_hide_name(p_name text)
returns text language plpgsql volatile security definer set search_path = ''
as $$
declare v_player text; v_new text; n int := 1;
begin
  select player_hash into v_player from private.game_names where lower(name) = lower(p_name);
  if not found then raise exception 'NO_NAME'; end if;
  loop
    v_new := '이름없음' || n;
    exit when not exists (select 1 from private.game_names where name = v_new);
    n := n + 1;
  end loop;
  update private.game_names set name = v_new where lower(name) = lower(p_name);
  update private.game_runs set name = v_new where player_hash = v_player and lower(name) = lower(p_name);
  update private.game_scores set name = v_new where player_hash = v_player and lower(name) = lower(p_name);
  delete from private.game_reports where lower(name) = lower(p_name);
  return v_new;
end;
$$;
revoke all on function private.game_hide_name(text) from public;

-- 이 기기의 기록을 모두 지운다. 사람을 알 수 없는 누적 플레이 수는 그대로 둔다
create or replace function public.game_forget(p_player text)
returns void language plpgsql volatile security definer set search_path = ''
as $$
declare v_player text;
begin
  if p_player is null or p_player !~ '^[0-9a-f]{32}$' then raise exception 'BAD_PLAYER'; end if;
  v_player := private.game_hash('game', p_player);
  delete from private.game_scores where player_hash = v_player;
  delete from private.game_runs where player_hash = v_player;
  delete from private.game_names where player_hash = v_player;
  delete from private.game_players where player_hash = v_player;
  delete from private.game_reports where reporter_hash = v_player;
end;
$$;
revoke all on function public.game_report(text, text) from public;
revoke all on function public.game_forget(text) from public;
grant execute on function public.game_report(text, text) to anon, authenticated;
grant execute on function public.game_forget(text) to anon, authenticated;

-- 접속망(IP) 해시는 도배를 막을 때 1시간치만 쓰므로 30일 뒤 비운다
select cron.schedule('purge-game-net-hash', '25 19 * * *', $$update private.game_runs set net_hash = null where net_hash is not null and started_at < now() - interval '30 days'$$);
notify pgrst, 'reload schema';
