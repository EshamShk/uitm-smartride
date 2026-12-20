-- Account-private location shortcuts for the road planner.
begin;

create table if not exists public.saved_road_places (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('home', 'work', 'custom')),
  nickname text,
  label text not null check (char_length(btrim(label)) between 1 and 250),
  lat double precision not null check (lat between 2.85 and 3.35),
  lon double precision not null check (lon between 101.25 and 101.90),
  created_at timestamptz not null default now(),
  check ((kind = 'custom' and nickname is not null and char_length(btrim(nickname)) between 1 and 40
    and lower(btrim(nickname)) not in ('home', 'work')) or (kind <> 'custom' and nickname is null))
);
create unique index if not exists saved_road_place_default on public.saved_road_places (owner_id, kind)
  where kind in ('home', 'work');
create unique index if not exists saved_road_place_nickname on public.saved_road_places (owner_id, lower(btrim(nickname)))
  where kind = 'custom';

alter table public.saved_road_places enable row level security;
revoke all on public.saved_road_places from public, anon, authenticated;
grant select, delete on public.saved_road_places to authenticated;
grant insert (owner_id, kind, nickname, label, lat, lon) on public.saved_road_places to authenticated;
grant update (kind, nickname, label, lat, lon) on public.saved_road_places to authenticated;

drop policy if exists own_saved_road_places on public.saved_road_places;
create policy own_saved_road_places on public.saved_road_places for all to authenticated
  using (owner_id = (select auth.uid()) and (select private.is_confirmed_student()))
  with check (owner_id = (select auth.uid()) and (select private.is_confirmed_student()));

commit;
