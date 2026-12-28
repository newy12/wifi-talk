-- 첫닭: 이름은 완성된 한글 2자나 영어 3자부터 받는다. 자음이나 모음만, 숫자만, 기호, 같은 글자 되풀이는 막는다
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
  if p_char is null or p_char not in ('mudang', 'seonbi', 'geomgaek', 'hunter', 'herb', 'duri', 'gwangdae', 'eobu', 'dosa', 'chasa') then raise exception 'BAD_CHAR'; end if;
  if p_map is null or p_map not in ('field', 'bamboo', 'snow', 'hell', 'sea', 'palace') then raise exception 'BAD_MAP'; end if;
  -- public/data.js 의 nameError 와 같은 규칙
  if char_length(v_name) > 10 or v_name ~ '[^가-힣A-Za-z0-9 ]' or squashed ~ '^(.)\1{2,}$'
     or (char_length(regexp_replace(v_name, '[^가-힣]', '', 'g')) < 2 and char_length(regexp_replace(v_name, '[^A-Za-z]', '', 'g')) < 3) then
    raise exception 'BAD_NAME';
  end if;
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
