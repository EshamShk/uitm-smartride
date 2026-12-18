-- SmartRide V2 student journey planner. Run once on a new project in SQL Editor.
-- IMPORTANT: Replace replace-with-approved-domain.invalid with the
-- confirmed student email domain in this SQL and VITE_STUDENT_EMAIL_DOMAIN.
begin;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- Evaluate the CURRENT auth.users email and confirmation status server-side.
-- The browser cannot grant itself access by changing profile metadata.
create function private.is_confirmed_student()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from auth.users u
    where u.id = (select auth.uid())
      and u.email_confirmed_at is not null
      and split_part(lower(u.email), '@', 2) = 'replace-with-approved-domain.invalid'
  );
$$;
revoke all on function private.is_confirmed_student() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.is_confirmed_student() to authenticated;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 80),
  matric text not null check (matric ~ '^[0-9]{6,12}$')
);
create table public.journey_plans (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  pickup text not null check (pickup in ('uitm','sek2','sek7','icity','sek6','sek13','sek9','sek14','aeon','ktm')),
  destination text not null check (destination in ('uitm','sek2','sek7','icity','sek6','sek13','sek9','sek14','aeon','ktm')),
  ride_type text not null check (ride_type in ('private','shared')),
  passengers integer not null,
  estimate numeric(8,2) not null check (estimate between 0 and 200),
  departure text not null default '' check (char_length(departure) <= 25),
  created_at timestamptz not null default now(),
  check (pickup <> destination),
  check ((ride_type = 'private' and passengers = 1) or (ride_type = 'shared' and passengers between 2 and 4))
);
create index journey_plans_owner_created_idx on public.journey_plans(owner_id, created_at desc);
alter table public.profiles enable row level security;
alter table public.journey_plans enable row level security;

-- Default-deny. Only expose the operations used by the app.
revoke all on public.profiles, public.journey_plans from public, anon, authenticated;
grant select, insert on public.profiles to authenticated;
grant select, delete on public.journey_plans to authenticated;
-- created_at and id are assigned by the database, never supplied by clients.
grant insert (owner_id,pickup,destination,ride_type,passengers,estimate,departure) on public.journey_plans to authenticated;

create policy own_profile_read on public.profiles for select to authenticated
  using (id = (select auth.uid()) and (select private.is_confirmed_student()));
create policy own_profile_create on public.profiles for insert to authenticated
  with check (id = (select auth.uid()) and (select private.is_confirmed_student()));
create policy own_plan_read on public.journey_plans for select to authenticated
  using (owner_id = (select auth.uid()) and (select private.is_confirmed_student()));
create policy own_plan_create on public.journey_plans for insert to authenticated
  with check (owner_id = (select auth.uid()) and (select private.is_confirmed_student()));
create policy own_plan_remove on public.journey_plans for delete to authenticated
  using (owner_id = (select auth.uid()) and (select private.is_confirmed_student()));

-- V2.2: only the plan details can be edited by its confirmed owner.
grant update (pickup,destination,ride_type,passengers,estimate,departure)
  on public.journey_plans to authenticated;
create policy own_plan_update on public.journey_plans for update to authenticated
  using (owner_id = (select auth.uid()) and (select private.is_confirmed_student()))
  with check (owner_id = (select auth.uid()) and (select private.is_confirmed_student()));

commit;

-- SmartRide V2.4: private driver applications.
-- Applicants can submit and view only their own record. They cannot change status.
begin;
create table if not exists public.driver_applications (
  owner_id uuid primary key references public.profiles(id) on delete cascade,
  phone text not null check (phone ~ '^(\+?60|0)1[0-9]{8,9}$'),
  age_confirmed boolean not null check (age_confirmed),
  citizenship_confirmed boolean not null check (citizenship_confirmed),
  cdl_confirmed boolean not null check (cdl_confirmed),
  psv_number text not null check (psv_number ~ '^[A-Z0-9-]{3,30}$'),
  psv_expiry date not null,
  vehicle_registration text not null check (vehicle_registration ~ '^[A-Z0-9 ]{2,15}$'),
  vehicle_model text not null check (char_length(btrim(vehicle_model)) between 2 and 80),
  vehicle_colour text not null check (char_length(btrim(vehicle_colour)) between 2 and 40),
  passenger_capacity smallint not null check (passenger_capacity between 1 and 6),
  evp_number text not null check (evp_number ~ '^[A-Z0-9-]{3,40}$'),
  evp_expiry date not null,
  insurance_expiry date not null,
  safety_agreed boolean not null check (safety_agreed),
  status text not null default 'submitted' check (status in ('submitted','under_review','approved','rejected','suspended','expired')),
  rejection_reason text check (rejection_reason is null or char_length(rejection_reason) between 1 and 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create or replace function private.validate_driver_application()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.psv_expiry < current_date or new.evp_expiry < current_date or new.insurance_expiry < current_date then
    raise exception 'Driver credentials must not be expired';
  end if;
  return new;
end;
$$;
revoke all on function private.validate_driver_application() from public, anon, authenticated;
drop trigger if exists validate_driver_application_dates on public.driver_applications;
create trigger validate_driver_application_dates before insert or update on public.driver_applications
for each row execute function private.validate_driver_application();
alter table public.driver_applications enable row level security;
revoke all on public.driver_applications from public, anon, authenticated;
grant select on public.driver_applications to authenticated;
grant insert (owner_id,phone,age_confirmed,citizenship_confirmed,cdl_confirmed,psv_number,psv_expiry,vehicle_registration,vehicle_model,vehicle_colour,passenger_capacity,evp_number,evp_expiry,insurance_expiry,safety_agreed) on public.driver_applications to authenticated;
drop policy if exists own_driver_application_read on public.driver_applications;
drop policy if exists own_driver_application_create on public.driver_applications;
create policy own_driver_application_read on public.driver_applications for select to authenticated
  using (owner_id = (select auth.uid()) and (select private.is_confirmed_student()));
create policy own_driver_application_create on public.driver_applications for insert to authenticated
  with check (owner_id = (select auth.uid()) and (select private.is_confirmed_student()));
commit;
-- V2.3 upgrade for an existing V2.1 or V2.2 database.
-- Run in the same project, once (or rerun safely). No existing rows are removed.
begin;
-- Includes V2.2 edit permission so a V2.1 database can upgrade directly.
grant update (pickup,destination,ride_type,passengers,estimate,departure)
  on public.journey_plans to authenticated;
drop policy if exists own_plan_update on public.journey_plans;
create policy own_plan_update on public.journey_plans for update to authenticated
  using (owner_id = (select auth.uid()) and (select private.is_confirmed_student()))
  with check (owner_id = (select auth.uid()) and (select private.is_confirmed_student()));

-- Separate table: no incompatible changes to V2.1/V2.2 preset-location records.
-- User-selected public meeting place labels and provider estimates; not verified billing.
create table if not exists public.road_journey_plans (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  pickup_label text not null check (char_length(btrim(pickup_label)) between 1 and 250),
  pickup_lat double precision not null check (pickup_lat between 2.85 and 3.35),
  pickup_lon double precision not null check (pickup_lon between 101.25 and 101.90),
  destination_label text not null check (char_length(btrim(destination_label)) between 1 and 250),
  destination_lat double precision not null check (destination_lat between 2.85 and 3.35),
  destination_lon double precision not null check (destination_lon between 101.25 and 101.90),
  distance_m integer not null check (distance_m between 1 and 100000),
  duration_s integer not null check (duration_s between 1 and 86400),
  ride_type text not null check (ride_type in ('private','shared')),
  passengers integer not null,
  departure text not null default '' check (char_length(departure) <= 25),
  created_at timestamptz not null default now(),
  check (abs(pickup_lat-destination_lat) >= 0.00001 or abs(pickup_lon-destination_lon) >= 0.00001),
  check ((ride_type = 'private' and passengers = 1) or (ride_type = 'shared' and passengers between 2 and 4))
);
create index if not exists road_plans_owner_created_idx on public.road_journey_plans(owner_id,created_at desc);
alter table public.road_journey_plans enable row level security;
revoke all on public.road_journey_plans from public, anon, authenticated;
grant select, delete on public.road_journey_plans to authenticated;
grant insert (owner_id,pickup_label,pickup_lat,pickup_lon,destination_label,destination_lat,destination_lon,distance_m,duration_s,ride_type,passengers,departure) on public.road_journey_plans to authenticated;
grant update (pickup_label,pickup_lat,pickup_lon,destination_label,destination_lat,destination_lon,distance_m,duration_s,ride_type,passengers,departure) on public.road_journey_plans to authenticated;
drop policy if exists own_road_read on public.road_journey_plans;
drop policy if exists own_road_create on public.road_journey_plans;
drop policy if exists own_road_update on public.road_journey_plans;
drop policy if exists own_road_remove on public.road_journey_plans;
create policy own_road_read on public.road_journey_plans for select to authenticated
  using (owner_id = (select auth.uid()) and (select private.is_confirmed_student()));
create policy own_road_create on public.road_journey_plans for insert to authenticated
  with check (owner_id = (select auth.uid()) and (select private.is_confirmed_student()));
create policy own_road_update on public.road_journey_plans for update to authenticated
  using (owner_id = (select auth.uid()) and (select private.is_confirmed_student()))
  with check (owner_id = (select auth.uid()) and (select private.is_confirmed_student()));
create policy own_road_remove on public.road_journey_plans for delete to authenticated
  using (owner_id = (select auth.uid()) and (select private.is_confirmed_student()));
commit;
