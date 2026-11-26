-- Run after both migrations in a DEVELOPMENT Supabase SQL editor.
-- Every fixture and permission check is rolled back.
begin;

insert into auth.users(id,email,raw_user_meta_data) values
('cccccc33-3333-4333-8333-333333333333','registration-student@example.invalid',
 '{"payoneer_registration_version":1,"first_name":"Test","middle_name":null,"last_name":"Student","suffix":null,"program":"Electronics Engineering","year_level":1,"role":"admin","is_admin":true}'::jsonb),
('dddddd44-4444-4444-8444-444444444444','registration-other@example.invalid',
 '{"payoneer_registration_version":1,"first_name":"Other","last_name":"Student","program":"Civil Engineering","year_level":4}'::jsonb);

do $$ begin
  if not exists(select 1 from public.payoneer_student_details where user_id='cccccc33-3333-4333-8333-333333333333' and year_level=1 and middle_name is null and suffix is null) then
    raise exception 'FAIL: structured student details were not stored'; end if;
  if not exists(select 1 from public.payoneer_user_roles where user_id='cccccc33-3333-4333-8333-333333333333' and role='student') then
    raise exception 'FAIL: student role missing'; end if;
  if exists(select 1 from public.payoneer_user_roles where user_id='cccccc33-3333-4333-8333-333333333333' and role<>'student') then
    raise exception 'FAIL: metadata elevated privileges'; end if;
  begin
    insert into auth.users(id,email,raw_user_meta_data) values
      ('eeeeee55-5555-4555-8555-555555555555','registration-invalid@example.invalid',
       '{"payoneer_registration_version":1,"first_name":"Invalid","last_name":"Year","program":"Civil Engineering","year_level":1.5}'::jsonb);
    raise exception 'FAIL: fractional year accepted';
  exception when invalid_parameter_value then null; end;
  if exists(select 1 from auth.users where id='eeeeee55-5555-4555-8555-555555555555') then
    raise exception 'FAIL: invalid registration partially committed'; end if;
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub','cccccc33-3333-4333-8333-333333333333',true);
do $$ begin
  if (select count(*) from public.payoneer_student_details) <> 1 then raise exception 'FAIL: student saw another student details'; end if;
  if public.payoneer_is_admin() then raise exception 'FAIL: new student became administrator'; end if;
  begin
    insert into public.payoneer_user_roles(user_id,role) values(auth.uid(),'admin');
    raise exception 'FAIL: student self-assigned administrator';
  exception when insufficient_privilege then null; end;
  begin
    update public.payoneer_student_details set year_level=5 where user_id=auth.uid();
    raise exception 'FAIL: direct profile mutation bypassed registration validation';
  exception when insufficient_privilege then null; end;
end $$;

reset role;
set local role anon;
select set_config('request.jwt.claim.sub','',true);
do $$ begin
  if not public.payoneer_registration_ready() then raise exception 'FAIL: registration readiness unavailable'; end if;
  begin
    perform 1 from public.payoneer_student_details;
    raise exception 'FAIL: anonymous reader accessed student details';
  exception when insufficient_privilege then null; end;
end $$;

reset role;
rollback;
