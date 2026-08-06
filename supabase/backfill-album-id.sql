-- ============================================================
-- Backfill: link existing public.songs rows to public.albums
-- ============================================================
-- Songs have no album title of their own, only an artist name, so
-- this creates one album per distinct artist (title = artist name)
-- and points every song with a matching artist + no album_id yet
-- at it. Safe to re-run: only touches rows where album_id is null
-- and only inserts albums that don't already exist for that artist.
-- ============================================================

-- 0. Make sure public.albums and songs.album_id exist first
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

-- 1. Create one album per artist that doesn't have one yet
insert into public.albums (title, artist)
select distinct s.artist, s.artist
from public.songs s
where s.album_id is null
  and not exists (
    select 1 from public.albums a where a.artist = s.artist
  );

-- 2. Point each unassigned song at its artist's album
update public.songs s
set album_id = a.id
from public.albums a
where s.album_id is null
  and a.artist = s.artist;

-- ---- Verify ------------------------------------------------------
select s.id, s.title, s.artist, s.album_id, a.title as album_title
from public.songs s
left join public.albums a on a.id = s.album_id
order by s.id;
