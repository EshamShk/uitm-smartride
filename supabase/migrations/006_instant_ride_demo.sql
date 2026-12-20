-- Isolated, two-account ride simulation. Run on a development project only.
begin;

create table if not exists private.ride_demo_sessions (
  id uuid primary key default gen_random_uuid(),
  status text not null default 'idle'
    check (status in ('idle', 'searching', 'accepted', 'arrived', 'in_progress', 'completed', 'cancelled', 'expired')),
  version integer not null default 0,
  route jsonb,
  requested_at timestamptz,
  check ((status = 'idle') = (route is null)),
  check ((status = 'idle') = (requested_at is null))
);

create table if not exists private.ride_demo_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  session_id uuid not null references private.ride_demo_sessions(id) on delete cascade,
  role text not null check (role in ('rider', 'driver')),
  unique (session_id, role)
);

alter table private.ride_demo_sessions enable row level security;
alter table private.ride_demo_members enable row level security;
revoke all on private.ride_demo_sessions, private.ride_demo_members from public, anon, authenticated, service_role;

create or replace function public.smartride_demo_ride(
  action text default 'status',
  expected_version integer default null,
  route_details jsonb default null
)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  member private.ride_demo_members%rowtype;
  ride private.ride_demo_sessions%rowtype;
  current_status text;
  next_status text;
  clean_route jsonb;
begin
  select * into member
  from private.ride_demo_members m where m.user_id = auth.uid();

  if not found or not private.is_confirmed_student() then
    raise sqlstate 'PT403' using message = 'demo_access_required';
  end if;

  if action = 'status' then
    select * into strict ride from private.ride_demo_sessions s where s.id = member.session_id;
  else
    select * into strict ride from private.ride_demo_sessions s where s.id = member.session_id for update;
  end if;

  current_status := case
    when ride.status = 'searching' and ride.requested_at <= clock_timestamp() - interval '90 seconds' then 'expired'
    else ride.status
  end;

  if action is distinct from 'status' then
    if expected_version is distinct from ride.version then
      raise sqlstate 'PT409' using message = 'demo_state_changed';
    end if;

    next_status := case
      when member.role = 'rider' and action = 'request'
        and current_status in ('idle', 'expired', 'cancelled', 'completed') then 'searching'
      when member.role = 'rider' and action = 'cancel'
        and current_status in ('searching', 'accepted', 'arrived') then 'cancelled'
      when member.role = 'driver' and action = 'accept' and current_status = 'searching' then 'accepted'
      when member.role = 'driver' and action = 'arrive' and current_status = 'accepted' then 'arrived'
      when member.role = 'driver' and action = 'start' and current_status = 'arrived' then 'in_progress'
      when member.role = 'driver' and action = 'complete' and current_status = 'in_progress' then 'completed'
    end;
    if next_status is null then
      raise sqlstate 'PT409' using message = 'demo_state_changed';
    end if;

    if action = 'request' then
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
        or (route_details->>'durationS')::integer not between 1 and 86400
      then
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

    update private.ride_demo_sessions s
    set status = next_status,
        version = s.version + 1,
        route = coalesce(clean_route, s.route),
        requested_at = case when clean_route is null then s.requested_at else clock_timestamp() end
    where s.id = ride.id returning * into ride;
    current_status := ride.status;
  end if;

  return jsonb_build_object('role', member.role, 'status', current_status, 'version', ride.version, 'route', ride.route);
end;
$$;

revoke all on function public.smartride_demo_ride(text, integer, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.smartride_demo_ride(text, integer, jsonb) to authenticated;

commit;
