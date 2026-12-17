-- One row per beach a user saves
create table public.favorites (
  id bigint generated always as identity primary key,
  owner_id text not null default auth.uid(),
  beach_name text not null,
  created_at timestamptz not null default now(),
  unique (owner_id, beach_name)
);

-- Row-level security: users only see and change their own rows
alter table public.favorites enable row level security;

create policy "favorites_owner_all" on public.favorites
  for all to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

-- Let signed-in users read and write (RLS still limits them to their own rows)
grant select, insert, delete on public.favorites to authenticated;