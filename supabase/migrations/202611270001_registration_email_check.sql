begin;

-- The registration handler checks one address after validating the full form.
-- Browser roles cannot query the account directory.
create function public.payoneer_registration_email_exists(p_email text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u where lower(u.email) = lower(btrim(p_email))
  );
$$;

revoke all on function public.payoneer_registration_email_exists(text) from public, anon, authenticated;
grant execute on function public.payoneer_registration_email_exists(text) to service_role;
commit;
