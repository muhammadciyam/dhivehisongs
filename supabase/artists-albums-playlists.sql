-- ============================================================
-- Audiophile — Artists, Albums, and per-user Playlists
-- ============================================================
-- Adds three things:
--   1. artists  — bio text for artist pages (song listing itself is
--                 still derived client-side from song.artist, so
--                 every demo + uploaded artist works with or without
--                 a row here; this table just adds an optional bio)
--   2. albums   — grouping for uploaded songs (songs.album_id)
--   3. playlists + playlist_songs — real per-user playlists that
--                 persist and are private to the user who made them
--
-- Also fixes a real bug: public.songs used a plain identity column
-- starting at 1, which collides with the app's built-in demo catalog
-- (ids 1-12, hardcoded in js/app.js). The first uploaded song could
-- silently disappear because its id matched an existing demo song.
--
-- Safe to re-run: everything uses IF NOT EXISTS / OR REPLACE /
-- DROP POLICY IF EXISTS first.
--
-- HOW TO RUN: Supabase Dashboard → your project → SQL Editor →
-- New query → paste this whole file → Run. Run songs-table.sql
-- FIRST if you haven't already (this file assumes public.songs
-- and public.is_admin() already exist).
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

-- song_id intentionally has no foreign key: it may point at either the
-- app's built-in demo catalog (ids 1-12, defined client-side in
-- js/app.js) or a row in public.songs — both are just integer ids from
-- the app's point of view, so it's a plain int, not a strict FK.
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


-- Force PostgREST to pick up the new tables/columns immediately —
-- without this, the app can hit "Could not find the 'album_id' column
-- of 'songs' in the schema cache" until PostgREST's cache next
-- refreshes on its own (usually within a few minutes, but no need to
-- wait for it).
notify pgrst, 'reload schema';

-- ---- Verify ------------------------------------------------------
select 'artists' as table_name, count(*) from public.artists
union all
select 'albums', count(*) from public.albums
union all
select 'playlists', count(*) from public.playlists
union all
select 'playlist_songs', count(*) from public.playlist_songs;
