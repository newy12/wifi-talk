-- 첫닭: 잘못 누른 신고 되돌리기, 이름 금지어 추가
create or replace function public.game_unreport(p_player text, p_name text)
returns void language plpgsql volatile security definer set search_path = ''
as $$
begin
  if p_player is null or p_player !~ '^[0-9a-f]{32}$' then raise exception 'BAD_PLAYER'; end if;
  delete from private.game_reports where name = p_name and reporter_hash = private.game_hash('game', p_player);
end;
$$;
revoke all on function public.game_unreport(text, text) from public;
grant execute on function public.game_unreport(text, text) to anon, authenticated;

-- 이름 안에 들어 있기만 해도 막히므로, 평범한 이름에 섞일 수 있는 짧은 말은 넣지 않는다
insert into public.banned_words (word) values
  ('씨팔'), ('시팔'), ('쉬발'), ('씌발'), ('시1발'), ('씨1발'), ('tlqkf'), ('씹'), ('썅'), ('쌍년'), ('쌍놈'), ('개년'), ('개놈'),
  ('미친년'), ('미친놈'), ('미친새끼'), ('개색기'), ('개색끼'), ('개쉐'), ('병1신'), ('빙신'), ('병쉰'), ('ㅄ'), ('좃'), ('ㅈ까'), ('ㅈ밥'),
  ('창녀'), ('창년'), ('걸레년'), ('섹스'), ('야동'), ('강간'), ('후장'), ('개보지'), ('니엄마'), ('니애비'), ('느금'), ('엠창'), ('애미'), ('호로새'),
  ('찐따'), ('한남충'), ('김치녀'), ('된장녀'), ('틀딱'), ('일베'), ('자살'), ('히틀러'), ('ㅗㅗ'),
  ('nigger'), ('nigga'), ('cunt'), ('pussy'), ('asshole'), ('porn'), ('whore'), ('slut'), ('faggot'), ('hitler'), ('sex'),
  ('운영자'), ('관리자'), ('admin')
on conflict do nothing;
notify pgrst, 'reload schema';
