-- Run after 006 in the paired-account development project.
begin;

create table if not exists private.advance_demo_bookings (
  session_id uuid primary key references private.ride_demo_sessions(id) on delete cascade,
  version integer not null,
  status text not null check (status in ('pending', 'confirmed', 'cancelled')),
  departure_at timestamptz not null,
  route jsonb not null
);

alter table private.advance_demo_bookings enable row level security;
revoke all on private.advance_demo_bookings from public, anon, authenticated, service_role;

create or replace function public.smartride_advance_demo(
  action text default 'status',
  expected_version integer default null,
  new_departure timestamptz default null,
  route_details jsonb default null
)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  member private.ride_demo_members%rowtype;
  booking private.advance_demo_bookings%rowtype;
  current_status text;
  next_status text;
  clean_route jsonb;
  request_time timestamptz;
begin
  select * into member from private.ride_demo_members m where m.user_id = auth.uid();
  if not found or not private.is_confirmed_student() then
    raise sqlstate 'PT403' using message = 'demo_access_required';
  end if;

  if action is distinct from 'status' then
    perform 1 from private.ride_demo_sessions s where s.id = member.session_id for update;
  end if;
  select * into booking from private.advance_demo_bookings b where b.session_id = member.session_id;
  request_time := clock_timestamp();
  current_status := case
    when booking.status is null then 'idle'
    when booking.departure_at <= request_time and booking.status in ('pending', 'confirmed') then 'past'
    else booking.status
  end;

  if action is distinct from 'status' then
    if expected_version is distinct from coalesce(booking.version, 0) then
      raise sqlstate 'PT409' using message = 'demo_state_changed';
    end if;
    next_status := case
      when member.role = 'rider' and action = 'schedule'
        and current_status in ('idle', 'cancelled', 'past') then 'pending'
      when member.role = 'rider' and action = 'reschedule'
        and current_status in ('pending', 'confirmed') then 'pending'
      when member.role = 'rider' and action = 'cancel'
        and current_status in ('pending', 'confirmed') then 'cancelled'
      when member.role = 'driver' and action = 'confirm' and current_status = 'pending' then 'confirmed'
    end;
    if next_status is null then
      if member.role = 'rider' and action = 'schedule' and current_status in ('pending', 'confirmed') then
        raise sqlstate 'PT409' using message = 'advance_booking_exists';
      end if;
      raise sqlstate 'PT409' using message = 'demo_state_changed';
    end if;
    if action in ('schedule', 'reschedule') and (
      new_departure is null or new_departure < request_time + interval '30 minutes'
      or new_departure > request_time + interval '30 days'
    ) then
      raise sqlstate 'PT400' using message = 'advance_invalid_departure';
    end if;
    if action = 'schedule' then
      if jsonb_typeof(route_details) is distinct from 'object'
        or jsonb_typeof(route_details->'pickup') is distinct from 'string'
        or jsonb_typeof(route_details->'destination') is distinct from 'string'
        or coalesce(char_length(btrim(route_details->>'pickup')), 0) not between 1 and 250
        or coalesce(char_length(btrim(route_details->>'destination')), 0) not between 1 and 250
        or lower(btrim(route_details->>'pickup')) = lower(btrim(route_details->>'destination'))
        or jsonb_typeof(route_details->'distanceM') is distinct from 'number'
        or coalesce(route_details->>'distanceM', '') !~ '^[0-9]{1,6}$'
        or jsonb_typeof(route_details->'durationS') is distinct from 'number'
        or coalesce(route_details->>'durationS', '') !~ '^[0-9]{1,5}$'
        or jsonb_typeof(route_details->'travellers') is distinct from 'number'
        or coalesce(route_details->>'travellers', '') !~ '^[1-4]$'
      then
        raise sqlstate 'PT400' using message = 'demo_invalid_route';
      end if;
      if (route_details->>'distanceM')::integer not between 1 and 100000
        or (route_details->>'durationS')::integer not between 1 and 86400 then
        raise sqlstate 'PT400' using message = 'demo_invalid_route';
      end if;
      clean_route := jsonb_build_object(
        'pickup', btrim(route_details->>'pickup'),
        'destination', btrim(route_details->>'destination'),
        'distanceM', (route_details->>'distanceM')::integer,
        'durationS', (route_details->>'durationS')::integer,
        'travellers', (route_details->>'travellers')::integer
      );
    end if;

    insert into private.advance_demo_bookings as b (session_id, version, status, departure_at, route)
    values (member.session_id, coalesce(booking.version, 0) + 1, next_status,
      case when action in ('schedule', 'reschedule') then new_departure else booking.departure_at end,
      coalesce(clean_route, booking.route))
    on conflict (session_id) do update set version = excluded.version, status = excluded.status,
      departure_at = excluded.departure_at, route = excluded.route
    returning * into booking;
    current_status := booking.status;
  end if;

  return jsonb_build_object('role', member.role, 'status', current_status,
    'version', coalesce(booking.version, 0), 'departureAt', booking.departure_at, 'route', booking.route);
end;
$$;

revoke all on function public.smartride_advance_demo(text, integer, timestamptz, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.smartride_advance_demo(text, integer, timestamptz, jsonb) to authenticated;

commit;
