-- ============================================================
-- Fix: "Could not find the 'album_id' column of 'songs' in the
-- schema cache"
-- ============================================================
-- Run in: Supabase Dashboard → your project → SQL Editor → New query
-- ============================================================

create table if not exists public.albums (
  id         bigint generated always as identity (start with 1000) primary key,
  title      text not null,
  artist     text not null,
  c1         text not null default '#8b5cf6',
  c2         text not null default '#ec4899',
  created_at timestamptz not null default now()
);

alter table public.songs
  add column if not exists album_id bigint references public.albums(id) on delete set null;

-- Force PostgREST to pick up the new column immediately
notify pgrst, 'reload schema';
