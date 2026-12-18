-- SmartRide V2.4: private driver applications. Safe to rerun.
-- Applicants can submit and view only their own record. They cannot approve,
-- reject, edit status, or enable driver mode. Administrator workflow comes later.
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
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.psv_expiry < current_date or new.evp_expiry < current_date or new.insurance_expiry < current_date then
    raise exception 'Driver credentials must not be expired';
  end if;
  return new;
end;
$$;
revoke all on function private.validate_driver_application() from public, anon, authenticated;
drop trigger if exists validate_driver_application_dates on public.driver_applications;
create trigger validate_driver_application_dates
before insert or update on public.driver_applications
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
