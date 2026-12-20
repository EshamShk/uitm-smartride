-- Keep earlier preset plans readable and editable. New campus plans use only
-- main-campus IDs, and their saved estimate is the RM3 total for the trip.
begin;

alter table public.journey_plans
  drop constraint if exists journey_plans_pickup_check,
  drop constraint if exists journey_plans_destination_check,
  drop constraint if exists journey_plans_preset_route_check;

alter table public.journey_plans
  add constraint journey_plans_preset_route_check check (
    array[pickup, destination] <@ array['uitm', 'sek2', 'sek7', 'icity', 'sek6', 'sek13', 'sek9', 'sek14', 'aeon', 'ktm']
    or (
      estimate = 3.00
      and array[pickup, destination] <@ array[
        'campus-teratai', 'campus-seroja', 'campus-cendekia', 'campus-engineering',
        'campus-ptar', 'campus-sports', 'campus-perindu', 'campus-delima',
        'campus-mawar', 'campus-melati', 'campus-anggerik', 'campus-kenanga',
        'campus-fskm', 'campus-fsg', 'campus-fab', 'campus-ilham',
        'campus-law', 'campus-apb', 'campus-budisiswa', 'campus-health',
        'campus-bulatan-seroja', 'campus-saas', 'campus-datc', 'campus-dsb',
        'campus-masjid', 'campus-canseleri', 'campus-dataran-fauziah',
        'campus-stadium', 'campus-renang', 'campus-gate-1', 'campus-gate-2'
      ]
    )
  );

commit;
