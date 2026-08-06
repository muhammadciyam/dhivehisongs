-- ============================================================
-- Audiophile — stop duplicate songs & albums at the DB level
-- ============================================================
-- Case-insensitive uniqueness on (title, artist) for both songs and
-- albums, so "Wildfire" / "wildfire" / "WILDFIRE" by the same artist
-- can't all get inserted as separate rows. This is the source of
-- truth backstop — the app also checks client-side first so admins
-- get a friendly "already exists" message instead of a raw DB error.
--
-- Artists don't need a similar index: public.artists.name is already
-- the primary key, so exact-name duplicates are impossible there.
-- Case-insensitive reuse (so "nova ray" resolves to an existing
-- "Nova Ray" instead of creating a new row) is handled client-side
-- in js/app.js (resolveArtistName), since a name is meant to be
-- editable free text, not itself case-folded in storage.
--
-- Safe to re-run.
--
-- HOW TO RUN: Supabase Dashboard → your project → SQL Editor →
-- New query → paste this whole file → Run.
-- ============================================================

create unique index if not exists songs_title_artist_ci_key
  on public.songs (lower(title), lower(artist));

create unique index if not exists albums_title_artist_ci_key
  on public.albums (lower(title), lower(artist));

notify pgrst, 'reload schema';
