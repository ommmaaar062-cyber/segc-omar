-- SEGC coins (v3.3.0) — run once in Supabase SQL Editor.
-- Adds a synced coin balance to profiles so the leaderboard can show
-- every student's real balance (publishing + correct-answer coins).
-- The app works without this (local ledger + publishing-derived board);
-- with it, balances mirror to the cloud. Existing RLS already allows
-- a student to update only their own profile row.
alter table public.profiles
  add column if not exists coins integer not null default 0 check (coins >= 0),
  add column if not exists coins_updated_at timestamptz;

create index if not exists profiles_coins_idx
  on public.profiles (coins desc);

grant select, update on public.profiles to authenticated;
