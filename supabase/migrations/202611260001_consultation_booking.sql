begin;

-- Faculty publish half-hour slots. Requests keep the slot time so PostgreSQL
-- can enforce both faculty capacity and student availability across sessions.
create table public.payoneer_slots (
  id uuid primary key default gen_random_uuid(),
  faculty_id uuid not null references auth.users(id) on delete cascade,
  starts_at timestamptz not null,
  unique (faculty_id, starts_at),
  unique (id, starts_at),
  check (isfinite(starts_at) and mod(extract(epoch from starts_at), 1800) = 0)
);

create table public.payoneer_bookings (
  id uuid primary key default gen_random_uuid(),
  slot_id uuid not null,
  starts_at timestamptz not null,
  student_id uuid not null references auth.users(id) on delete cascade,
  topic text not null check (char_length(btrim(topic)) between 5 and 120),
  concern text not null check (char_length(btrim(concern)) between 20 and 3000),
  status text not null default 'Pending' check (status in ('Pending', 'Approved', 'Declined')),
  foreign key (slot_id, starts_at) references public.payoneer_slots(id, starts_at) on delete cascade
);

create unique index payoneer_reserved_slot on public.payoneer_bookings(slot_id)
  where status in ('Pending', 'Approved');
create unique index payoneer_reserved_student_time on public.payoneer_bookings(student_id, starts_at)
  where status in ('Pending', 'Approved');

-- All client access goes through the role- and participant-scoped functions below.
alter table public.payoneer_slots enable row level security;
alter table public.payoneer_bookings enable row level security;
revoke all on public.payoneer_slots, public.payoneer_bookings from public, anon, authenticated;

create function public.payoneer_booking_role(p_user uuid, p_roles text[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.payoneer_user_roles r
    left join public.payoneer_profiles p on p.id = r.user_id
    where r.user_id = p_user and r.active and coalesce(p.is_active, true) and r.role = any(p_roles)
  );
$$;

create function public.payoneer_publish_slot(p_start timestamptz) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.payoneer_booking_role(auth.uid(), '{faculty,adviser,professor}') then
    raise exception 'An active faculty role is required.' using errcode = '42501';
  end if;
  if p_start is null or not isfinite(p_start) or p_start <= clock_timestamp()
      or mod(extract(epoch from p_start), 1800) <> 0 then
    raise exception 'Choose a future time on the hour or half hour.' using errcode = '22023';
  end if;
  -- A dual-role user cannot publish and request the same time in parallel.
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 0));
  if exists (select 1 from public.payoneer_bookings where student_id = auth.uid()
      and starts_at = p_start and status in ('Pending','Approved')) then
    raise exception 'You have a consultation at this time.' using errcode = '22023';
  end if;
  insert into public.payoneer_slots(faculty_id, starts_at) values (auth.uid(), p_start)
    on conflict (faculty_id, starts_at) do nothing;
end;
$$;

create function public.payoneer_request_slot(p_slot uuid, p_topic text, p_concern text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  slot public.payoneer_slots;
begin
  if not public.payoneer_booking_role(auth.uid(), '{student,researcher}') then
    raise exception 'An active student or researcher role is required.' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 0));
  select * into slot from public.payoneer_slots where id = p_slot for update;
  if not found or slot.faculty_id = auth.uid() or slot.starts_at <= clock_timestamp()
      or not public.payoneer_booking_role(slot.faculty_id, '{faculty,adviser,professor}') then
    raise exception 'This slot is unavailable.' using errcode = '22023';
  end if;
  if char_length(btrim(coalesce(p_topic,''))) not between 5 and 120
      or char_length(btrim(coalesce(p_concern,''))) not between 20 and 3000 then
    raise exception 'Enter a topic (5–120 characters) and a concern (20–3000 characters).' using errcode = '22023';
  end if;
  if exists (select 1 from public.payoneer_slots where faculty_id = auth.uid() and starts_at = slot.starts_at) then
    raise exception 'You published a faculty slot at this time.' using errcode = '22023';
  end if;
  insert into public.payoneer_bookings(slot_id, starts_at, student_id, topic, concern)
    values (slot.id, slot.starts_at, auth.uid(), btrim(p_topic), btrim(p_concern));
exception when unique_violation then
  raise exception 'This slot or time is already reserved. Check your requests or choose another time.' using errcode = '23505';
end;
$$;

create function public.payoneer_review_booking(p_booking uuid, p_decision text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.payoneer_booking_role(auth.uid(), '{faculty,adviser,professor}') then
    raise exception 'An active faculty role is required.' using errcode = '42501';
  end if;
  if p_decision is null or p_decision not in ('Approved', 'Declined') then
    raise exception 'Choose approve or decline.' using errcode = '22023';
  end if;
  update public.payoneer_bookings b set status = p_decision from public.payoneer_slots s
    where b.id = p_booking and s.id = b.slot_id and s.faculty_id = auth.uid()
      and b.status = 'Pending' and s.starts_at > clock_timestamp();
  if not found then
    raise exception 'This request is no longer available for review.' using errcode = '22023';
  end if;
end;
$$;

create function public.payoneer_booking_workspace() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  teach boolean := public.payoneer_booking_role(actor, '{faculty,adviser,professor}');
  study boolean := public.payoneer_booking_role(actor, '{student,researcher}');
  slots jsonb;
  requests jsonb;
begin
  if not (teach or study) then
    raise exception 'A student or faculty booking role is required.' using errcode = '42501';
  end if;
  select coalesce(jsonb_agg(to_jsonb(q) order by q.starts_at, q.id), '[]') into slots from (
    select s.id, s.starts_at, s.faculty_id, coalesce(p.display_name, 'Faculty member') as faculty_name
    from public.payoneer_slots s left join public.payoneer_profiles p on p.id = s.faculty_id
    where s.starts_at > now() and public.payoneer_booking_role(s.faculty_id, '{faculty,adviser,professor}')
      and ((teach and s.faculty_id = actor) or (study and s.faculty_id <> actor and not exists (
        select 1 from public.payoneer_slots own where own.faculty_id = actor and own.starts_at = s.starts_at)))
      and not exists (select 1 from public.payoneer_bookings b where b.status in ('Pending','Approved')
        and (b.slot_id = s.id or (s.faculty_id <> actor and b.student_id = actor and b.starts_at = s.starts_at)))
  ) q;
  select coalesce(jsonb_agg(to_jsonb(q) order by q.starts_at desc, q.id), '[]') into requests from (
    select b.id, b.starts_at, b.topic, b.concern, b.status, s.faculty_id,
      coalesce(f.display_name, 'Faculty member') as faculty_name, coalesce(p.display_name, 'Student') as student_name
    from public.payoneer_bookings b join public.payoneer_slots s on s.id = b.slot_id
    left join public.payoneer_profiles f on f.id = s.faculty_id
    left join public.payoneer_profiles p on p.id = b.student_id
    where (study and b.student_id = actor) or (teach and s.faculty_id = actor)
  ) q;
  return jsonb_build_object('slots', slots, 'requests', requests);
end;
$$;

revoke all on function public.payoneer_booking_role(uuid, text[]),
  public.payoneer_publish_slot(timestamptz), public.payoneer_request_slot(uuid, text, text),
  public.payoneer_review_booking(uuid, text), public.payoneer_booking_workspace() from public, anon, authenticated;
grant execute on function public.payoneer_publish_slot(timestamptz), public.payoneer_request_slot(uuid, text, text),
  public.payoneer_review_booking(uuid, text), public.payoneer_booking_workspace() to authenticated;
commit;
