-- Private campus-area planning shortcuts only. No actual booking or driver data.
-- Apply after the approved base schema / 003 road migration; do not apply 004.
begin;
create table if not exists public.saved_place_shortcuts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('home','work','custom')),
  place_id text not null check (place_id in ('uitm','sek2','sek7','icity','sek6','sek13','sek9','sek14','aeon','ktm')),
  created_at timestamptz not null default now(),
  unique (owner_id,kind,place_id)
);
create unique index if not exists shortcut_one_named_slot
  on public.saved_place_shortcuts(owner_id,kind) where kind in ('home','work');
create index if not exists shortcut_owner_created
  on public.saved_place_shortcuts(owner_id,created_at desc);
alter table public.saved_place_shortcuts enable row level security;
revoke all on public.saved_place_shortcuts from public, anon, authenticated;
grant select,delete on public.saved_place_shortcuts to authenticated;
grant insert (owner_id,kind,place_id) on public.saved_place_shortcuts to authenticated;
grant update (place_id) on public.saved_place_shortcuts to authenticated;
drop policy if exists own_shortcut_read on public.saved_place_shortcuts;
drop policy if exists own_shortcut_create on public.saved_place_shortcuts;
drop policy if exists own_shortcut_update on public.saved_place_shortcuts;
drop policy if exists own_shortcut_remove on public.saved_place_shortcuts;
create policy own_shortcut_read on public.saved_place_shortcuts for select to authenticated
  using (owner_id = (select auth.uid()) and (select private.is_confirmed_student()));
create policy own_shortcut_create on public.saved_place_shortcuts for insert to authenticated
  with check (owner_id = (select auth.uid()) and (select private.is_confirmed_student()));
create policy own_shortcut_update on public.saved_place_shortcuts for update to authenticated
  using (owner_id = (select auth.uid()) and (select private.is_confirmed_student()))
  with check (owner_id = (select auth.uid()) and (select private.is_confirmed_student()));
create policy own_shortcut_remove on public.saved_place_shortcuts for delete to authenticated
  using (owner_id = (select auth.uid()) and (select private.is_confirmed_student()));
commit;
