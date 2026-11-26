-- Run after the three migrations in a development database.
begin;
insert into auth.users(id, email) values
  ('11111111-1100-4000-8000-000000000001','booking-f1@example.invalid'),
  ('11111111-1100-4000-8000-000000000002','booking-f2@example.invalid'),
  ('11111111-1100-4000-8000-000000000003','booking-s1@example.invalid'),
  ('11111111-1100-4000-8000-000000000004','booking-s2@example.invalid');
insert into public.payoneer_user_roles(user_id, role) values
  ('11111111-1100-4000-8000-000000000001','faculty'),
  ('11111111-1100-4000-8000-000000000002','adviser'),
  ('11111111-1100-4000-8000-000000000003','student'),
  ('11111111-1100-4000-8000-000000000004','researcher');

set local role authenticated;
do $$
declare
  f1 text := '11111111-1100-4000-8000-000000000001';
  f2 text := '11111111-1100-4000-8000-000000000002';
  s1 text := '11111111-1100-4000-8000-000000000003';
  s2 text := '11111111-1100-4000-8000-000000000004';
  start_time timestamptz := date_trunc('hour', now()) + interval '2 days';
  slot1 uuid;
  slot2 uuid;
  request_id uuid;
  topic text := 'Circuit review';
  concern text := 'Please review the proposed circuit design.';
begin
  perform set_config('request.jwt.claim.sub', f1, true);
  perform public.payoneer_publish_slot(start_time);
  perform public.payoneer_publish_slot(start_time);
  select (v->>'id')::uuid into strict slot1 from jsonb_array_elements(public.payoneer_booking_workspace()->'slots') v;
  begin
    perform public.payoneer_publish_slot(start_time + interval '1 minute');
    raise exception 'Accepted an overlapping start time';
  exception when invalid_parameter_value then null; end;

  perform set_config('request.jwt.claim.sub', f2, true);
  perform public.payoneer_publish_slot(start_time);
  select (v->>'id')::uuid into strict slot2 from jsonb_array_elements(public.payoneer_booking_workspace()->'slots') v;
  perform set_config('request.jwt.claim.sub', s1, true);
  begin
    perform public.payoneer_publish_slot(start_time);
    raise exception 'Student published availability';
  exception when insufficient_privilege then null; end;
  perform public.payoneer_request_slot(slot1,topic,concern);
  select (v->>'id')::uuid into strict request_id from jsonb_array_elements(public.payoneer_booking_workspace()->'requests') v;
  begin
    perform public.payoneer_request_slot(slot2,topic,concern);
    raise exception 'Student booked two faculty at one time';
  exception when unique_violation then null; end;

  perform set_config('request.jwt.claim.sub', s2, true);
  if jsonb_array_length(public.payoneer_booking_workspace()->'requests') <> 0 then
    raise exception 'Another student could read the request';
  end if;
  begin
    perform public.payoneer_request_slot(slot1,topic,concern);
    raise exception 'Two students reserved the same slot';
  exception when unique_violation then null; end;
  begin
    perform 1 from public.payoneer_bookings;
    raise exception 'Client could read private tables directly';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub', f2, true);
  begin
    perform public.payoneer_review_booking(request_id,'Approved');
    raise exception 'Other faculty reviewed the request';
  exception when invalid_parameter_value then null; end;

  perform set_config('request.jwt.claim.sub', f1, true);
  perform public.payoneer_review_booking(request_id,'Declined');
  perform set_config('request.jwt.claim.sub', s1, true);
  if public.payoneer_booking_workspace() #>> '{requests,0,status}' <> 'Declined' then
    raise exception 'Student did not receive the decline';
  end if;
  perform set_config('request.jwt.claim.sub', s2, true);
  perform public.payoneer_request_slot(slot1,topic,concern);
  select (v->>'id')::uuid into strict request_id from jsonb_array_elements(public.payoneer_booking_workspace()->'requests') v;
  perform set_config('request.jwt.claim.sub', f1, true);
  perform public.payoneer_review_booking(request_id,'Approved');
  begin
    perform public.payoneer_review_booking(request_id,'Declined');
    raise exception 'Stale decision overwrote approval';
  exception when invalid_parameter_value then null; end;
  perform set_config('request.jwt.claim.sub', s2, true);
  if public.payoneer_booking_workspace() #>> '{requests,0,status}' is distinct from 'Approved' then
    raise exception 'Student did not receive approval';
  end if;
end;
$$;
reset role;
insert into public.payoneer_profiles(id,is_active) values ('11111111-1100-4000-8000-000000000004',false);
set local role authenticated;
do $$ begin
  perform public.payoneer_booking_workspace();
  raise exception 'Disabled account could read bookings';
exception when insufficient_privilege then null; end; $$;
set local role anon;
do $$ begin
  perform public.payoneer_booking_workspace();
  raise exception 'Anonymous caller could read bookings';
exception when insufficient_privilege then null; end; $$;
rollback;
