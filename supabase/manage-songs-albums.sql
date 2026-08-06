-- ============================================================
-- Audiophile — Admin: edit/delete songs & albums
-- ============================================================
-- songs-table.sql gave admins insert + delete on public.songs but
-- never an update policy, so editing a song's details from the app
-- (Admin → Manage Songs) would be silently rejected by RLS. This
-- adds that missing policy.
--
-- public.albums already has a permissive "for all" admin policy from
-- artists-albums-playlists.sql, which covers update/delete too — no
-- change needed there, included here only for the header comment.
--
-- Safe to re-run: uses DROP POLICY IF EXISTS first.
--
-- HOW TO RUN: Supabase Dashboard → your project → SQL Editor →
-- New query → paste this whole file → Run. Requires songs-table.sql
-- and artists-albums-playlists.sql to have run first.
-- ============================================================

drop policy if exists "Only admins can update songs" on public.songs;
create policy "Only admins can update songs"
  on public.songs for update
  using (public.is_admin())
  with check (public.is_admin());

-- Force PostgREST to pick up the new policy immediately.
notify pgrst, 'reload schema';
