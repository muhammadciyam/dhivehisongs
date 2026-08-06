-- ============================================================
-- Audiophile — Site Settings
-- ============================================================
-- Backs the "Site Settings" panel on the new Admin page: branding
-- and homepage hero content (site name, headline, subtext, stats),
-- editable by admins and shown to every visitor.
--
-- Depends on public.is_admin(), defined in songs-table.sql — run
-- that first if you haven't already.
--
-- Safe to re-run: uses IF NOT EXISTS / ON CONFLICT / DROP POLICY IF
-- EXISTS throughout.
--
-- HOW TO RUN: Supabase Dashboard → your project → SQL Editor →
-- New query → paste this whole file → Run.
-- ============================================================

-- Single row, id fixed at 1 — the app always reads/writes id = 1,
-- never inserts a new row.
create table if not exists public.site_settings (
  id int primary key default 1,
  site_name text not null default 'Audiophile',
  hero_title text not null default 'Your World, Amplified.',
  hero_subtitle text not null default 'Millions of songs. Free.',
  stat1_value text not null default '10M+',
  stat1_label text not null default 'Songs',
  stat2_value text not null default '500K',
  stat2_label text not null default 'Playlists',
  stat3_value text not null default 'Zero',
  stat3_label text not null default 'Ads',
  updated_at timestamptz not null default now(),
  constraint site_settings_singleton check (id = 1)
);

insert into public.site_settings (id) values (1) on conflict (id) do nothing;

alter table public.site_settings enable row level security;

drop policy if exists "Site settings are viewable by everyone" on public.site_settings;
create policy "Site settings are viewable by everyone"
  on public.site_settings for select
  using (true);

drop policy if exists "Only admins can update site settings" on public.site_settings;
create policy "Only admins can update site settings"
  on public.site_settings for update
  using (public.is_admin())
  with check (public.is_admin());

-- Force PostgREST to pick up the new table immediately.
notify pgrst, 'reload schema';

-- ---- Verify ------------------------------------------------------
select * from public.site_settings;
