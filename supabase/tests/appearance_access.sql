-- Run after the appearance migration in a DEVELOPMENT Supabase SQL editor.
-- All fixture records and carousel changes are rolled back.
begin;

insert into auth.users(id, email) values
  ('aaaaaa11-1111-4111-8111-111111111111','appearance-admin@example.invalid'),
  ('bbbbbb22-2222-4222-8222-222222222222','appearance-student@example.invalid');
insert into public.payoneer_profiles(id,display_name) values
  ('aaaaaa11-1111-4111-8111-111111111111','Appearance test admin'),
  ('bbbbbb22-2222-4222-8222-222222222222','Appearance test student');
insert into public.payoneer_user_roles(user_id,role) values
  ('aaaaaa11-1111-4111-8111-111111111111','admin');

set local role authenticated;
select set_config('request.jwt.claim.sub','aaaaaa11-1111-4111-8111-111111111111',true);
do $$
declare saved integer; revision integer; draft jsonb;
begin
  if not public.payoneer_is_admin() then raise exception 'FAIL: administrator was not recognized'; end if;
  select c.revision into revision from public.payoneer_carousel_config c where id=1;
  draft := jsonb_build_array(jsonb_build_object(
    'id','11111111-1111-4111-8111-111111111111','title','Published test slide',
    'description','Test content','image','/images/engineering-lab.webp','imageAlt','Test laboratory image',
    'ctaLabel','','ctaDestination','','active',true,'position',0,'focalX',50,'focalY',50,
    'createdAt',now()::text,'updatedAt',now()::text));
  saved := public.payoneer_save_carousel(draft,revision,true);
  perform public.payoneer_save_carousel('[]'::jsonb,saved,false);
  if jsonb_array_length(public.payoneer_published_carousel()) <> 1 then
    raise exception 'FAIL: a draft save changed the published snapshot';
  end if;
  begin
    perform public.payoneer_save_carousel('[]'::jsonb,saved,false);
    raise exception 'FAIL: stale revision was accepted';
  exception when serialization_failure then null; end;
end $$;

select set_config('request.jwt.claim.sub','bbbbbb22-2222-4222-8222-222222222222',true);
do $$
declare affected integer;
begin
  if public.payoneer_is_admin() then raise exception 'FAIL: student received admin access'; end if;
  if jsonb_array_length(public.payoneer_published_carousel()) <> 1 then raise exception 'FAIL: published read failed'; end if;
  begin
    perform public.payoneer_save_carousel('[]'::jsonb,0,true);
    raise exception 'FAIL: student published';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.payoneer_user_roles(user_id,role) values(auth.uid(),'admin');
    raise exception 'FAIL: student self-assigned admin';
  exception when insufficient_privilege then null; end;
  update public.payoneer_profiles set avatar_path=null where id='aaaaaa11-1111-4111-8111-111111111111';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'FAIL: student modified another profile'; end if;
  if exists(select 1 from public.payoneer_carousel_config) then raise exception 'FAIL: student read draft configuration'; end if;
end $$;

reset role;
set local role anon;
select set_config('request.jwt.claim.sub','',true);
do $$ begin
  if jsonb_array_length(public.payoneer_published_carousel()) <> 1 then raise exception 'FAIL: anonymous published read failed'; end if;
  begin
    perform 1 from public.payoneer_carousel_config;
    raise exception 'FAIL: anonymous reader accessed drafts';
  exception when insufficient_privilege then null; end;
end $$;

reset role;
rollback;
