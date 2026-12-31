-- SEGC v2.1.0 — username-only entry (no password). Run ONCE in Supabase
-- SQL Editor (project segc-omar). Also required: Authentication >
-- Providers > Anonymous sign-ins = ON (already enabled for VISION ELITE).
--
-- Design: each device silently gets an anonymous auth user (authenticated
-- role for RLS) and its own profiles row carrying the chosen username.
-- Entering an existing username adopts that public identity on the device.
-- Therefore one username must be allowed on several profile rows (one per
-- device), while posts/shared_items foreign keys to profiles(id) and
-- author_id = auth.uid() policies keep working unchanged.
--
-- 1) Username is no longer unique per row; keep a plain lookup index.
drop index if exists public.profiles_username_unique;
create index if not exists profiles_username_lookup
  on public.profiles (lower(username));

-- 2) Anonymous users must not get an auto SEGC profile from the trigger
--    (they have no email; the app inserts the row with the chosen name).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(new.is_anonymous, false) or coalesce(new.email, '') = '' then
    return new;
  end if;
  insert into public.profiles (id, username, name, email, university, level, dept_id, specialty, role, active)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'username',''), split_part(new.email,'@',1)),
    coalesce(nullif(new.raw_user_meta_data->>'name',''), split_part(new.email,'@',1)),
    coalesce(new.email,''),
    coalesce(nullif(new.raw_user_meta_data->>'university',''), 'general'),
    coalesce(nullif(new.raw_user_meta_data->>'level',''), '1L'),
    coalesce(nullif(new.raw_user_meta_data->>'dept_id',''), 'econ'),
    coalesce(nullif(new.raw_user_meta_data->>'specialty',''), 'جذع مشترك'),
    'student', true
  )
  on conflict (id) do nothing;
  return new;
end $$;

-- 3) Policies/grants the name-only flow relies on (idempotent re-assert):
--    profiles readable (username lookup), insert/update own row only.
drop policy if exists "profiles read" on public.profiles;
create policy "profiles read" on public.profiles for select using (true);
drop policy if exists "profiles insert own" on public.profiles;
create policy "profiles insert own" on public.profiles for insert
  with check (auth.uid() = id);
drop policy if exists "profiles update own or admin" on public.profiles;
create policy "profiles update own or admin" on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());
grant select, insert, update on public.profiles to authenticated;
grant select on public.profiles to anon;
