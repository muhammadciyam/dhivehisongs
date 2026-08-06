-- ============================================================
-- Audiophile — play_count tracking for "Most Played"
-- ============================================================
-- Adds a play_count counter to public.songs and a security-definer
-- RPC to bump it. The RPC (not a direct UPDATE) is what lets any
-- listener — including guests — register a play without granting a
-- blanket "anyone can update songs" policy.
--
-- Safe to re-run.
--
-- HOW TO RUN: Supabase Dashboard → your project → SQL Editor →
-- New query → paste this whole file → Run.
-- ============================================================

alter table public.songs
  add column if not exists play_count bigint not null default 0;

create or replace function public.increment_play_count(song_id bigint)
returns void
language sql
security definer
set search_path = public
as $$
  update public.songs set play_count = play_count + 1 where id = song_id;
$$;

grant execute on function public.increment_play_count(bigint) to anon, authenticated;

notify pgrst, 'reload schema';

-- ---- Verify ------------------------------------------------------
select id, title, artist, play_count from public.songs order by play_count desc;
