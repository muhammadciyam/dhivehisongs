-- ============================================================
-- One-shot setup: artists/albums/playlists tables + admin grant
-- ============================================================
-- Combines artists-albums-playlists.sql + grant-admin.sql (step 1)
-- for muhammadciyam@gmail.com. Safe to re-run.
--
-- HOW TO RUN: Supabase Dashboard → your project → SQL Editor →
-- New query → paste this whole file → Run.
-- Requires songs-table.sql to already have been run.
-- ============================================================

-- ---- Fix: push the songs id sequence out of the demo range ----
alter table public.songs alter column id restart with 1000;


-- ============================================================
-- Artists
-- ============================================================
create table if not exists public.artists (
  name       text primary key,
  bio        text,
  c1         text not null default '#8b5cf6',
  c2         text not null default '#ec4899',
  created_at timestamptz not null default now()
);

alter table public.artists enable row level security;

drop policy if exists "Artists are publicly readable" on public.artists;
create policy "Artists are publicly readable"
  on public.artists for select
  using (true);

drop policy if exists "Only admins can write artists" on public.artists;
create policy "Only admins can write artists"
  on public.artists for all
  using (public.is_admin())
  with check (public.is_admin());


-- ============================================================
-- Albums
-- ============================================================
create table if not exists public.albums (
  id         bigint generated always as identity (start with 1000) primary key,
  title      text not null,
  artist     text not null,
  c1         text not null default '#8b5cf6',
  c2         text not null default '#ec4899',
  created_at timestamptz not null default now()
);

alter table public.albums enable row level security;

drop policy if exists "Albums are publicly readable" on public.albums;
create policy "Albums are publicly readable"
  on public.albums for select
  using (true);

drop policy if exists "Only admins can write albums" on public.albums;
create policy "Only admins can write albums"
  on public.albums for all
  using (public.is_admin())
  with check (public.is_admin());

alter table public.songs
  add column if not exists album_id bigint references public.albums(id) on delete set null;


-- ============================================================
-- User playlists (private to the owner)
-- ============================================================
create table if not exists public.playlists (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  name       text not null,
  c1         text not null default '#8b5cf6',
  c2         text not null default '#ec4899',
  created_at timestamptz not null default now()
);

alter table public.playlists enable row level security;

drop policy if exists "Users manage their own playlists" on public.playlists;
create policy "Users manage their own playlists"
  on public.playlists for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table if not exists public.playlist_songs (
  playlist_id bigint not null references public.playlists(id) on delete cascade,
  song_id     bigint not null,
  added_at    timestamptz not null default now(),
  primary key (playlist_id, song_id)
);

alter table public.playlist_songs enable row level security;

drop policy if exists "Users manage songs in their own playlists" on public.playlist_songs;
create policy "Users manage songs in their own playlists"
  on public.playlist_songs for all
  using (
    exists (select 1 from public.playlists p where p.id = playlist_id and p.user_id = auth.uid())
  )
  with check (
    exists (select 1 from public.playlists p where p.id = playlist_id and p.user_id = auth.uid())
  );


-- ============================================================
-- Grant admin role
-- ============================================================
do $$
declare
  target_email text := 'muhammadciyam@gmail.com';
  rows_changed int;
begin
  update auth.users
  set raw_app_meta_data =
    coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('role', 'admin')
  where email = target_email;

  get diagnostics rows_changed = row_count;

  if rows_changed = 0 then
    raise notice 'No user found with email %. Sign up in the app first, then re-run this section.', target_email;
  else
    raise notice 'Granted admin to % (% row updated).', target_email, rows_changed;
  end if;
end $$;


-- ---- Verify ------------------------------------------------------
select 'artists' as table_name, count(*) from public.artists
union all
select 'albums', count(*) from public.albums
union all
select 'playlists', count(*) from public.playlists
union all
select 'playlist_songs', count(*) from public.playlist_songs;

select id, email, raw_app_meta_data ->> 'role' as role
from auth.users
order by created_at desc;
