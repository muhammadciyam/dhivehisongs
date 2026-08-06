-- ============================================================
-- Audiophile — persistent Songs table + Storage bucket
-- ============================================================
-- Makes "Upload Song" persist for real: uploaded tracks are saved
-- to a Storage bucket + a `songs` row, so they survive refresh and
-- show up for every visitor (not just the admin's own browser tab).
--
-- Safe to re-run: every statement drops/uses IF NOT EXISTS or
-- ON CONFLICT first, so running this twice won't error out.
--
-- HOW TO RUN: Supabase Dashboard → your project → SQL Editor →
-- New query → paste this whole file → Run.
-- ============================================================

-- ---- Migration guard: fix an incompatible schema if present -------
-- An earlier draft (supabase/schema.sql) created public.songs with
-- `id uuid ...`. The app's JS treats every song id as a plain number
-- everywhere (e.g. Number(row.dataset.song) in js/app.js) — a uuid id
-- silently becomes NaN there, breaking playback/display for any
-- DB-sourced song with no visible error. If that version exists,
-- replace it with the bigint version below. Safe at this stage:
-- nothing depends on preserving old rows yet.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'songs'
      and column_name = 'id' and data_type = 'uuid'
  ) then
    drop table public.songs cascade;
  end if;
end $$;

-- ---- Table --------------------------------------------------
create table if not exists public.songs (
  -- starts at 1000 so uploaded songs never collide with the app's
  -- built-in demo catalog, which is hardcoded with ids 1-12
  id          bigint generated always as identity (start with 1000) primary key,
  title       text not null,
  artist      text not null,
  genre       text not null default 'Pop',
  duration    integer not null default 180,
  c1          text not null default '#8b5cf6',   -- gradient art color 1
  c2          text not null default '#ec4899',   -- gradient art color 2
  audio_url   text not null,                     -- public Storage URL
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now()
);

alter table public.songs enable row level security;

-- ---- Helper: is the current request from an admin? -----------
-- Reads role straight out of the JWT (app_metadata.role), same
-- check the app itself uses client-side. Reusable across policies.
create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

-- ---- Table policies -------------------------------------------
drop policy if exists "Songs are publicly readable" on public.songs;
create policy "Songs are publicly readable"
  on public.songs for select
  using (true);  -- everyone, including guests, can see uploaded songs

drop policy if exists "Only admins can insert songs" on public.songs;
create policy "Only admins can insert songs"
  on public.songs for insert
  with check (public.is_admin());

drop policy if exists "Only admins can delete songs" on public.songs;
create policy "Only admins can delete songs"
  on public.songs for delete
  using (public.is_admin());

-- ---- Storage bucket for the audio files ------------------------
insert into storage.buckets (id, name, public)
values ('songs', 'songs', true)
on conflict (id) do nothing;

-- ---- Storage policies -------------------------------------------
drop policy if exists "Public read access to song files" on storage.objects;
create policy "Public read access to song files"
  on storage.objects for select
  using (bucket_id = 'songs');

drop policy if exists "Only admins can upload song files" on storage.objects;
create policy "Only admins can upload song files"
  on storage.objects for insert
  with check (bucket_id = 'songs' and public.is_admin());

drop policy if exists "Only admins can delete song files" on storage.objects;
create policy "Only admins can delete song files"
  on storage.objects for delete
  using (bucket_id = 'songs' and public.is_admin());

-- Force PostgREST to pick up the new table immediately.
notify pgrst, 'reload schema';

-- ---- Verify ------------------------------------------------------
select * from public.songs order by created_at desc;
