-- ============================================================
-- Audiophile — like_count + view_count tracking
-- ============================================================
-- Mirrors play-count.sql: adds like_count/view_count counters to
-- public.songs plus security-definer RPCs to bump them, so guests can
-- register a like/view without a blanket "anyone can update songs"
-- policy.
--
-- like_count is a global tally of how many browsers currently have the
-- song liked (incremented on like, decremented on unlike). view_count
-- counts how many times the song has been opened/displayed to a
-- listener — distinct from play_count, which only counts actual
-- playbacks.
--
-- Safe to re-run.
--
-- HOW TO RUN: Supabase Dashboard → your project → SQL Editor →
-- New query → paste this whole file → Run.
-- ============================================================

alter table public.songs
  add column if not exists like_count bigint not null default 0;
alter table public.songs
  add column if not exists view_count bigint not null default 0;

create or replace function public.increment_like_count(song_id bigint)
returns void
language sql
security definer
set search_path = public
as $$
  update public.songs set like_count = like_count + 1 where id = song_id;
$$;

create or replace function public.decrement_like_count(song_id bigint)
returns void
language sql
security definer
set search_path = public
as $$
  update public.songs set like_count = greatest(like_count - 1, 0) where id = song_id;
$$;

create or replace function public.increment_view_count(song_id bigint)
returns void
language sql
security definer
set search_path = public
as $$
  update public.songs set view_count = view_count + 1 where id = song_id;
$$;

grant execute on function public.increment_like_count(bigint) to anon, authenticated;
grant execute on function public.decrement_like_count(bigint) to anon, authenticated;
grant execute on function public.increment_view_count(bigint) to anon, authenticated;

notify pgrst, 'reload schema';

-- ---- Verify ------------------------------------------------------
select id, title, artist, play_count, like_count, view_count from public.songs order by play_count desc;
