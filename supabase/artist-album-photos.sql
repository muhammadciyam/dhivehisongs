-- ============================================================
-- Audiophile — Real photos for artists + albums
-- ============================================================
-- Adds an optional photo to artists and albums so their art can be a
-- real uploaded image instead of the generated gradient (c1/c2), which
-- stays as the fallback whenever no photo has been set.
--
-- Safe to re-run: uses IF NOT EXISTS / ON CONFLICT / DROP POLICY IF
-- EXISTS throughout.
--
-- HOW TO RUN: Supabase Dashboard → your project → SQL Editor →
-- New query → paste this whole file → Run. Requires artists-albums-
-- playlists.sql to have been run already.
-- ============================================================

alter table public.artists add column if not exists photo_url text;
alter table public.albums  add column if not exists cover_url text;

-- ---- Storage bucket for artist/album photos ------------------------
insert into storage.buckets (id, name, public)
values ('covers', 'covers', true)
on conflict (id) do nothing;

drop policy if exists "Public read access to cover photos" on storage.objects;
create policy "Public read access to cover photos"
  on storage.objects for select
  using (bucket_id = 'covers');

drop policy if exists "Only admins can upload cover photos" on storage.objects;
create policy "Only admins can upload cover photos"
  on storage.objects for insert
  with check (bucket_id = 'covers' and public.is_admin());

drop policy if exists "Only admins can update cover photos" on storage.objects;
create policy "Only admins can update cover photos"
  on storage.objects for update
  using (bucket_id = 'covers' and public.is_admin());

drop policy if exists "Only admins can delete cover photos" on storage.objects;
create policy "Only admins can delete cover photos"
  on storage.objects for delete
  using (bucket_id = 'covers' and public.is_admin());

-- Force PostgREST to pick up the new columns immediately.
notify pgrst, 'reload schema';

-- ---- Verify ------------------------------------------------------
select id, title, cover_url from public.albums order by created_at desc limit 10;
select name, photo_url from public.artists order by created_at desc limit 10;
