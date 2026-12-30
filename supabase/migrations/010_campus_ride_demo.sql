-- Extend the existing paired ride demo with fixed-fare campus requests.
-- Apply after 006_instant_ride_demo.sql in the development project.
begin;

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
  campus_stops constant jsonb := '{"campus-teratai":"Kolej Teratai","campus-seroja":"Kolej Seroja","campus-cendekia":"Dataran Cendekia","campus-engineering":"Kompleks Kejuruteraan","campus-ptar":"Perpustakaan Tun Abdul Razak","campus-sports":"Kompleks Sukan UiTM","campus-perindu":"Kolej Perindu","campus-delima":"Kolej Delima","campus-mawar":"Kolej Mawar","campus-melati":"Kolej Melati","campus-anggerik":"Kolej Anggerik","campus-kenanga":"Kenanga","campus-fskm":"Fakulti Sains Komputer dan Matematik","campus-fsg":"Fakulti Sains Gunaan","campus-fab":"Fakulti Alam Bina","campus-ilham":"Kompleks Ilham","campus-law":"Fakulti Undang-Undang","campus-apb":"Akademi Pengajian Bahasa","campus-budisiswa":"Kompleks Budisiswa","campus-health":"Pusat Kesihatan UiTM","campus-bulatan-seroja":"Bulatan Seroja","campus-saas":"Menara SAAS","campus-datc":"Dewan Agung Tuanku Canselor","campus-dsb":"Dewan Seri Budiman","campus-masjid":"Masjid UiTM","campus-canseleri":"Canseleri UiTM","campus-dataran-fauziah":"Dataran Tuanku Fauziah","campus-stadium":"Stadium & Trek Balapan UiTM","campus-renang":"Kompleks Renang UiTM","campus-gate-1":"Pintu Utama (Pintu 1)","campus-gate-2":"Pintu 2"}'::jsonb;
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
      if route_details->>'kind' = 'campus' then
        if jsonb_typeof(route_details->'pickupId') is distinct from 'string'
          or jsonb_typeof(route_details->'destinationId') is distinct from 'string'
          or (campus_stops ->> (route_details->>'pickupId')) is null
          or (campus_stops ->> (route_details->>'destinationId')) is null
          or route_details->>'pickupId' = route_details->>'destinationId'
          or jsonb_typeof(route_details->'travellers') is distinct from 'number'
          or coalesce(route_details->>'travellers', '') !~ '^[1-4]$'
        then
          raise sqlstate 'PT400' using message = 'demo_invalid_route';
        end if;

        clean_route := jsonb_build_object(
          'kind', 'campus',
          'pickup', campus_stops ->> (route_details->>'pickupId'),
          'destination', campus_stops ->> (route_details->>'destinationId'),
          'travellers', (route_details->>'travellers')::integer,
          'fare', 3
        );
      else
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

commit;
