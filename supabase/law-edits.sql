-- SEGC v2.6: community editing of ملخص القوانين والرموز.
-- Any name-only logged-in student (silent anonymous auth, authenticated role)
-- can insert an edit; everyone can read; edits are append-only (no update or
-- delete policy), so the original law is always recoverable by a revert row.
create table if not exists public.law_edits (
  id uuid primary key default gen_random_uuid(),
  module_id text not null,
  law_key text not null,
  kind text not null default 'edit' check (kind in ('edit', 'revert', 'report')),
  payload jsonb not null default '{}'::jsonb,
  editor_id uuid not null,
  editor_username text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists law_edits_module_idx
  on public.law_edits (module_id, law_key, created_at);
alter table public.law_edits enable row level security;
drop policy if exists "law_edits read" on public.law_edits;
create policy "law_edits read" on public.law_edits
  for select using (true);
drop policy if exists "law_edits insert own" on public.law_edits;
create policy "law_edits insert own" on public.law_edits
  for insert with check (auth.uid() = editor_id);
grant select on public.law_edits to anon, authenticated;
grant insert on public.law_edits to authenticated;
