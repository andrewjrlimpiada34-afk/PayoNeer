-- Apply after 202610200001_appearance.sql. Existing accounts/roles are preserved.
begin;

create table if not exists public.payoneer_student_details (
  user_id uuid primary key references auth.users(id) on delete cascade,
  first_name text not null check (char_length(btrim(first_name)) between 1 and 40 and first_name !~ '[[:cntrl:]]'),
  middle_name text check (middle_name is null or (char_length(btrim(middle_name)) between 1 and 40 and middle_name !~ '[[:cntrl:]]')),
  last_name text not null check (char_length(btrim(last_name)) between 1 and 40 and last_name !~ '[[:cntrl:]]'),
  suffix text check (suffix is null or (char_length(btrim(suffix)) between 1 and 10 and suffix !~ '[[:cntrl:]]')),
  program text not null check (program in ('Civil Engineering','Computer Engineering','Electrical Engineering','Electronics Engineering','Mechanical Engineering')),
  year_level integer not null check (year_level between 1 and 5),
  created_at timestamptz not null default now()
);

alter table public.payoneer_student_details enable row level security;
revoke all on public.payoneer_student_details from anon, authenticated;
grant select on public.payoneer_student_details to authenticated;
create policy payoneer_student_details_read_own on public.payoneer_student_details
  for select to authenticated using (user_id = auth.uid() and public.payoneer_active_user());

create or replace function public.payoneer_register_student()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  details jsonb := new.raw_user_meta_data;
  first_name text;
  middle_name text;
  last_name text;
  suffix text;
begin
  -- Provisioned faculty/admin accounts follow their existing role workflow.
  if details->>'payoneer_registration_version' is distinct from '1' then return new; end if;
  if jsonb_typeof(details->'first_name') is distinct from 'string'
    or jsonb_typeof(details->'last_name') is distinct from 'string'
    or coalesce(jsonb_typeof(details->'middle_name'),'null') not in ('string','null')
    or coalesce(jsonb_typeof(details->'suffix'),'null') not in ('string','null')
    or jsonb_typeof(details->'program') is distinct from 'string'
    or jsonb_typeof(details->'year_level') is distinct from 'number'
    or coalesce(details->>'year_level','') !~ '^[1-5]$'
  then raise exception 'Invalid student registration fields' using errcode = '22023'; end if;

  first_name := btrim(details->>'first_name');
  middle_name := nullif(btrim(details->>'middle_name'),'');
  last_name := btrim(details->>'last_name');
  suffix := nullif(btrim(details->>'suffix'),'');

  -- The table constraints repeat the API validation inside the Auth transaction.
  insert into public.payoneer_student_details(user_id,first_name,middle_name,last_name,suffix,program,year_level)
    values(new.id,first_name,middle_name,last_name,suffix,details->>'program',(details->>'year_level')::integer);
  insert into public.payoneer_profiles(id,display_name)
    values(new.id,left(concat_ws(' ',first_name,middle_name,last_name,suffix),80));
  -- Never accept privileged role claims from user-controlled metadata.
  insert into public.payoneer_user_roles(user_id,role) values(new.id,'student');
  return new;
end;
$$;
revoke all on function public.payoneer_register_student() from public, anon, authenticated;
drop trigger if exists payoneer_on_student_registration on auth.users;
create trigger payoneer_on_student_registration after insert on auth.users
  for each row execute function public.payoneer_register_student();

create or replace function public.payoneer_registration_ready()
returns boolean language sql stable set search_path = '' as $$ select true; $$;
revoke all on function public.payoneer_registration_ready() from public;
grant execute on function public.payoneer_registration_ready() to anon, authenticated;

commit;
