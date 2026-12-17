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
