-- ============================================================
-- Audiophile — Admin role management
-- ============================================================
-- Uploaded songs, artists, albums, user playlists, and site settings
-- are all persisted in Supabase — see songs-table.sql,
-- artists-albums-playlists.sql, and site-settings.sql. Run THIS file
-- first: those files' RLS policies check for an admin role that only
-- means something once at least one user actually has it.
--
-- The Admin page/nav item (Upload Song + Site Settings) is gated on
--   app_metadata.role === "admin"
-- (see userFromAuthUser() in js/app.js). app_metadata is NOT settable
-- from the client SDK (signUp/updateUser only touch user_metadata) —
-- by design, so a user can never grant themselves admin. It can only
-- be set here, in the Supabase SQL Editor, or via the Admin API.
--
-- Hiding the Admin nav link client-side (as js/app.js does) keeps
-- honest users from stumbling into it — it is NOT the security
-- boundary. That's the other files' RLS policies, which check this
-- same role from the server side and can't be bypassed from the
-- browser.
--
-- HOW TO RUN:
--   Supabase Dashboard → your project → SQL Editor → New query.
--   (Not psql, not any other DB tool — the dashboard's SQL Editor
--   runs as a role that's allowed to touch the `auth` schema.)
--   Paste ONE numbered section at a time and click Run.
-- ============================================================

-- 0. Run this FIRST. If your email isn't in this list, the account
--    doesn't exist yet — sign up in the app once, then re-run this.
select id, email, created_at
from auth.users
order by created_at desc;


-- 1. Grant admin to a user by email.
--    Merges into existing app_metadata instead of overwriting it,
--    so Supabase's own fields (provider, providers, etc.) survive.
--    Reports how many rows changed so a typo'd email is obvious.
do $$
declare
  target_email text := 'you@example.com';  -- <-- change this
  rows_changed int;
begin
  update auth.users
  set raw_app_meta_data =
    coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('role', 'admin')
  where email = target_email;

  get diagnostics rows_changed = row_count;

  if rows_changed = 0 then
    raise notice 'No user found with email %. Check the email against the list from step 0 (sign up in the app first if it is missing).', target_email;
  else
    raise notice 'Granted admin to % (% row updated).', target_email, rows_changed;
  end if;
end $$;


-- 2. Revoke admin from a user by email.
do $$
declare
  target_email text := 'you@example.com';  -- <-- change this
  rows_changed int;
begin
  update auth.users
  set raw_app_meta_data = raw_app_meta_data - 'role'
  where email = target_email;

  get diagnostics rows_changed = row_count;

  if rows_changed = 0 then
    raise notice 'No user found with email %.', target_email;
  else
    raise notice 'Revoked admin from % (% row updated).', target_email, rows_changed;
  end if;
end $$;


-- 3. List every user and whether they're currently an admin.
--    Run this any time to confirm the current state.
select
  id,
  email,
  created_at,
  raw_user_meta_data ->> 'name' as name,
  raw_app_meta_data  ->> 'role' as role
from auth.users
order by created_at desc;
