begin;
insert into auth.users(id, email) values ('fafafafa-1200-4000-8000-000000000001', 'Pending.Email@example.invalid');
set local role service_role;
do $$ begin
  if not public.payoneer_registration_email_exists('  PENDING.email@example.invalid ')
    or public.payoneer_registration_email_exists('different-1200@example.invalid') then
    raise exception 'Incorrect registration email lookup';
  end if;
end $$;
set local role anon;
do $$ begin
  perform public.payoneer_registration_email_exists('Pending.Email@example.invalid');
  raise exception 'Anonymous client could check registrations';
exception when insufficient_privilege then null; end $$;
set local role authenticated;
do $$ begin
  perform public.payoneer_registration_email_exists('Pending.Email@example.invalid');
  raise exception 'Authenticated client could check registrations directly';
exception when insufficient_privilege then null; end $$;
rollback;
