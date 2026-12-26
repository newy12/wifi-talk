-- 첫닭: 같은 이름이 이미 있으면 뒤에 번호를 붙인다 (김영재 → 김영재2 → 김영재3)
-- - 이름은 기기(익명 ID 해시)마다 배정되고, 같은 기기가 같은 이름을 적으면 늘 같은 이름을 받는다
-- - 대소문자만 다른 이름은 같은 이름으로 본다
create table if not exists private.game_names (
  player_hash text not null,
  typed       text not null,              -- 적은 이름 (소문자)
  name        text not null,              -- 배정된 이름
  created_at  timestamptz not null default now(),
  primary key (player_hash, typed)
);
create unique index if not exists game_names_name_idx on private.game_names (lower(name));
revoke all on private.game_names from public, anon, authenticated;

create or replace function private.game_assign_name(p_player_hash text, p_name text)
returns text language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_out text; v_try text := p_name; v_stem text; n int := 1;
begin
  loop
    select g.name into v_out from private.game_names g
    where g.player_hash = p_player_hash and (g.typed = lower(p_name) or lower(g.name) = lower(p_name))
    order by (g.typed = lower(p_name)) desc limit 1;
    if found then return v_out; end if;

    insert into private.game_names (player_hash, typed, name) values (p_player_hash, lower(p_name), v_try)
    on conflict do nothing returning name into v_out;
    if v_out is not null then return v_out; end if;

    -- 이미 있는 이름: 끝의 숫자를 떼고 비어 있는 가장 작은 번호를 찾는다
    v_stem := coalesce(nullif(regexp_replace(p_name, '\d+$', ''), ''), p_name);
    loop
      n := n + 1; v_try := v_stem || n;
      exit when not exists (select 1 from private.game_names where lower(name) = lower(v_try));
    end loop;
  end loop;
end;
$$;
revoke all on function private.game_assign_name(text, text) from public;

-- 이미 남은 기록에도 먼저 시작한 순서대로 이름을 배정한다
do $$
declare r record;
begin
  for r in select player_hash, name, min(started_at) as at from private.game_runs group by 1, 2 order by 3 loop
    update private.game_runs set name = private.game_assign_name(r.player_hash, r.name) where player_hash = r.player_hash and name = r.name;
  end loop;
end;
$$;

-- 판 시작: 배정된 이름도 함께 돌려준다
create or replace function public.game_join(p_player text, p_name text, p_char text)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_name text := btrim(regexp_replace(normalize(coalesce(p_name, ''), NFC), '\s+', ' ', 'g'));
  squashed text := regexp_replace(lower(v_name), '[^0-9a-z가-힣ㄱ-ㅎㅏ-ㅣ]', '', 'g');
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
  if (select count(*) from private.game_runs where player_hash = v_player and started_at > now() - interval '10 minutes') >= 30
     or (v_net is not null and (select count(*) from private.game_runs where net_hash = v_net and started_at > now() - interval '1 hour') >= 400) then
    raise exception 'RATE_LIMIT';
  end if;
  v_name := private.game_assign_name(v_player, v_name);
  insert into private.game_runs (player_hash, net_hash, name, ch) values (v_player, v_net, v_name, p_char) returning id into v_id;
  return jsonb_build_object('run', v_id, 'name', v_name);
end;
$$;
revoke all on function public.game_join(text, text, text) from public;
grant execute on function public.game_join(text, text, text) to anon, authenticated;

-- 이미 열려 있는 예전 화면도 계속 동작하도록 남겨 둔다
create or replace function public.game_start(p_player text, p_name text, p_char text)
returns uuid language sql volatile security definer set search_path = ''
as $$ select (public.game_join(p_player, p_name, p_char)->>'run')::uuid $$;
