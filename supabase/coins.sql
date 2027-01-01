-- SEGC coins + badge shop (v3.4.0) — run once in Supabase SQL Editor.
-- Rates: post/shared +10, comment +1, like +2, correct answer +5, all in
-- one balance. Coins buy a وسام (bronze 100 / silver 300 / gold 700 /
-- diamond 1500 / legend 3000) shown beside the account everywhere.
-- The app works without this (local ledger); with it, balance + owned /
-- equipped badge mirror to the cloud for every student to see.
-- Existing RLS already allows a student to update only their own row.
alter table public.profiles
  add column if not exists coins integer not null default 0 check (coins >= 0),
  add column if not exists coins_updated_at timestamptz,
  add column if not exists owned_badges text[] not null default '{}',
  add column if not exists equipped_badge text
    check (equipped_badge is null or equipped_badge in
      ('bronze', 'silver', 'gold', 'diamond', 'legend'));

create index if not exists profiles_coins_idx
  on public.profiles (coins desc);

grant select, update on public.profiles to authenticated;
