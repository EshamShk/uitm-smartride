-- V2.2 migration for existing SmartRide databases. Safe to run again.
-- Preserves profiles, saved plans, IDs, ownership, existing domain check and RLS.
begin;
grant update (pickup,destination,ride_type,passengers,estimate,departure)
  on public.journey_plans to authenticated;
drop policy if exists own_plan_update on public.journey_plans;
create policy own_plan_update on public.journey_plans for update to authenticated
  using (owner_id = (select auth.uid()) and (select private.is_confirmed_student()))
  with check (owner_id = (select auth.uid()) and (select private.is_confirmed_student()));
commit;
