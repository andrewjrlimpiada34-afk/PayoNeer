-- Additive setup only: no existing application tables or records are reset.
begin;

create table if not exists public.payoneer_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'PayoNeer user' check (char_length(display_name) between 1 and 80),
  avatar_path text check (avatar_path is null or avatar_path like id::text || '/%'),
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.payoneer_user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('student','researcher','faculty','adviser','professor','admin')),
  active boolean not null default true,
  primary key (user_id, role)
);

create table if not exists public.payoneer_carousel_config (
  id integer primary key check (id = 1),
  draft jsonb,
  published jsonb,
  revision integer not null default 0,
  published_at timestamptz,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id),
  check (draft is null or jsonb_typeof(draft) = 'array'),
  check (published is null or jsonb_typeof(published) = 'array')
);
insert into public.payoneer_carousel_config(id) values (1) on conflict (id) do nothing;

create table if not exists public.payoneer_carousel_history (
  revision integer primary key,
  draft jsonb not null,
  published boolean not null,
  actor_id uuid references auth.users(id),
  created_at timestamptz not null default now()
);

alter table public.payoneer_profiles enable row level security;
alter table public.payoneer_user_roles enable row level security;
alter table public.payoneer_carousel_config enable row level security;
alter table public.payoneer_carousel_history enable row level security;

revoke all on public.payoneer_profiles, public.payoneer_user_roles,
  public.payoneer_carousel_config, public.payoneer_carousel_history from anon, authenticated;

create or replace function public.payoneer_active_user() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select auth.uid() is not null and not exists (
    select 1 from public.payoneer_profiles p where p.id = auth.uid() and p.is_active = false
  );
$$;

create or replace function public.payoneer_is_admin() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select public.payoneer_active_user() and exists (
    select 1 from public.payoneer_user_roles r
    where r.user_id = auth.uid() and r.role = 'admin' and r.active = true
  );
$$;

revoke all on function public.payoneer_active_user(), public.payoneer_is_admin() from public;
grant execute on function public.payoneer_active_user(), public.payoneer_is_admin() to anon, authenticated;

grant select on public.payoneer_profiles to authenticated;
grant insert(id, display_name, avatar_path, updated_at), update(id, display_name, avatar_path, updated_at)
  on public.payoneer_profiles to authenticated;
grant select on public.payoneer_user_roles, public.payoneer_carousel_config,
  public.payoneer_carousel_history to authenticated;

create policy payoneer_profiles_read on public.payoneer_profiles for select to authenticated
  using ((id = auth.uid()) or (public.payoneer_active_user() and is_active));
create policy payoneer_profiles_create_own on public.payoneer_profiles for insert to authenticated
  with check (id = auth.uid() and public.payoneer_active_user() and is_active = true);
create policy payoneer_profiles_update_own on public.payoneer_profiles for update to authenticated
  using (id = auth.uid() and public.payoneer_active_user())
  with check (id = auth.uid() and public.payoneer_active_user());
create policy payoneer_roles_read_own on public.payoneer_user_roles for select to authenticated
  using (user_id = auth.uid());
create policy payoneer_config_admin_read on public.payoneer_carousel_config for select to authenticated
  using (public.payoneer_is_admin());
create policy payoneer_history_admin_read on public.payoneer_carousel_history for select to authenticated
  using (public.payoneer_is_admin());

create or replace function public.payoneer_published_carousel() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select case when c.published is null then null else coalesce(
    (select jsonb_agg(slide order by (slide->>'position')::integer)
      from jsonb_array_elements(c.published) slide where slide->>'active' = 'true'), '[]'::jsonb)
  end from public.payoneer_carousel_config c where c.id = 1;
$$;

create or replace function public.payoneer_published_image(p_path text) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from public.payoneer_carousel_config c,
      jsonb_array_elements(coalesce(c.published, '[]'::jsonb)) slide
    where c.id = 1 and slide->>'active' = 'true' and slide->>'image' = p_path
  );
$$;
revoke all on function public.payoneer_published_carousel(), public.payoneer_published_image(text) from public;
grant execute on function public.payoneer_published_carousel(), public.payoneer_published_image(text) to anon, authenticated;

create or replace function public.payoneer_save_carousel(p_slides jsonb, p_revision integer, p_publish boolean)
returns integer language plpgsql security definer set search_path = public, pg_temp as $$
declare
  current_revision integer;
  next_revision integer;
  slide jsonb;
  image_path text;
  destination text;
begin
  if not public.payoneer_is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  if p_slides is null or jsonb_typeof(p_slides) <> 'array' then
    raise exception 'Slides must be an array' using errcode = '22023';
  end if;
  if jsonb_array_length(p_slides) > 10 or octet_length(p_slides::text) > 100000
      or p_revision is null or p_revision < 0 or p_publish is null then
    raise exception 'Invalid carousel configuration' using errcode = '22023';
  end if;
  if (select count(distinct item->>'id') from jsonb_array_elements(p_slides) item) <> jsonb_array_length(p_slides) then
    raise exception 'Slide IDs must be unique' using errcode = '22023';
  end if;
  for slide in select value from jsonb_array_elements(p_slides) loop
    if jsonb_typeof(slide) <> 'object'
      or coalesce(slide->>'id','') !~* '^[0-9a-f-]{36}$'
      or jsonb_typeof(slide->'title') is distinct from 'string'
      or char_length(btrim(slide->>'title')) not between 1 and 120
      or jsonb_typeof(slide->'description') is distinct from 'string'
      or char_length(slide->>'description') > 400
      or jsonb_typeof(slide->'imageAlt') is distinct from 'string'
      or char_length(btrim(slide->>'imageAlt')) not between 1 and 240
      or jsonb_typeof(slide->'active') is distinct from 'boolean'
      or jsonb_typeof(slide->'position') is distinct from 'number'
      or (slide->>'position') !~ '^[0-9]$'
      or jsonb_typeof(slide->'focalX') is distinct from 'number'
      or jsonb_typeof(slide->'focalY') is distinct from 'number'
      or (slide->>'focalX')::numeric not between 0 and 100
      or (slide->>'focalY')::numeric not between 0 and 100
      or jsonb_typeof(slide->'ctaLabel') is distinct from 'string'
      or char_length(slide->>'ctaLabel') > 50
      or jsonb_typeof(slide->'ctaDestination') is distinct from 'string'
      or char_length(slide->>'ctaDestination') > 500
      or jsonb_typeof(slide->'createdAt') is distinct from 'string'
      or jsonb_typeof(slide->'updatedAt') is distinct from 'string'
    then raise exception 'Invalid slide fields' using errcode = '22023'; end if;
    perform (slide->>'createdAt')::timestamptz, (slide->>'updatedAt')::timestamptz;
    destination := slide->>'ctaDestination';
    if (btrim(slide->>'ctaLabel') = '') <> (btrim(destination) = '')
      or (destination <> '' and (destination ~ '[[:space:][:cntrl:]]' or position(chr(92) in destination) > 0
        or not (destination ~ '^/[^/]' or destination = '/' or destination ~ '^https://[^/[:space:]]+')))
    then raise exception 'Invalid button destination' using errcode = '22023'; end if;
    image_path := slide->>'image';
    if jsonb_typeof(slide->'image') is distinct from 'string' or image_path is null then
      raise exception 'Missing image' using errcode = '22023';
    end if;
    if image_path not in ('/images/engineering-lab.webp','/images/project-studio.webp') then
      if image_path !~* '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(webp|jpg|png)$' or not exists (
        select 1 from storage.objects o where o.bucket_id = 'payoneer-carousel' and o.name = image_path
      ) then raise exception 'Upload the banner before saving' using errcode = '22023'; end if;
    end if;
  end loop;
  select revision into current_revision from public.payoneer_carousel_config where id = 1 for update;
  if current_revision is distinct from p_revision then
    raise exception 'Configuration changed; reload before saving' using errcode = '40001';
  end if;
  next_revision := current_revision + 1;
  update public.payoneer_carousel_config set
    draft = p_slides,
    published = case when p_publish then coalesce(
      (select jsonb_agg(value) from jsonb_array_elements(p_slides) where value->>'active' = 'true'), '[]'::jsonb)
      else published end,
    published_at = case when p_publish then now() else published_at end,
    revision = next_revision, updated_at = now(), updated_by = auth.uid()
  where id = 1;
  insert into public.payoneer_carousel_history(revision,draft,published,actor_id)
    values (next_revision,p_slides,p_publish,auth.uid());
  return next_revision;
end;
$$;
revoke all on function public.payoneer_save_carousel(jsonb,integer,boolean) from public;
grant execute on function public.payoneer_save_carousel(jsonb,integer,boolean) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
  ('payoneer-avatars','payoneer-avatars',false,5242880,array['image/jpeg','image/png','image/webp']),
  ('payoneer-carousel','payoneer-carousel',false,10485760,array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

do $$ begin
  if exists (select 1 from storage.buckets where id in ('payoneer-avatars','payoneer-carousel') and public = true) then
    raise exception 'PayoNeer image buckets must be private. Review the existing bucket configuration before applying this migration.';
  end if;
end $$;

create policy payoneer_avatar_read on storage.objects for select to authenticated
  using (bucket_id = 'payoneer-avatars' and public.payoneer_active_user());
create policy payoneer_avatar_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'payoneer-avatars' and public.payoneer_active_user()
    and (storage.foldername(name))[1] = auth.uid()::text);
create policy payoneer_avatar_delete on storage.objects for delete to authenticated
  using (bucket_id = 'payoneer-avatars' and public.payoneer_active_user()
    and (storage.foldername(name))[1] = auth.uid()::text);
create policy payoneer_banner_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'payoneer-carousel' and (public.payoneer_is_admin() or public.payoneer_published_image(name)));
create policy payoneer_banner_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'payoneer-carousel' and public.payoneer_is_admin()
    and (storage.foldername(name))[1] = auth.uid()::text);
-- Banner objects are immutable. Deleting a slide retains its image for published
-- snapshots/history; unreferenced-object cleanup is an explicit admin operation.

commit;
