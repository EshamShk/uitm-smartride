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
