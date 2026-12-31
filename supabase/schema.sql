-- SEGC standalone platform — Supabase schema
-- Run this whole file in Supabase Dashboard > SQL Editor > New query > Run.
-- Then create a public Storage bucket named: segc-files
-- (Dashboard > Storage > New bucket > name "segc-files" > Public bucket ON)
--
-- ENTRY IS USERNAME ONLY (v2.1.0: no password, no email for students):
-- Each device silently gets an anonymous Supabase session and its own
-- profiles row with the chosen username; entering an existing username
-- adopts that public identity. REQUIRED Auth setting: Dashboard >
-- Authentication > Providers > Anonymous sign-ins = ON.
-- Do NOT enable Google or any other provider for this app.

create extension if not exists pgcrypto;

-- ============ Profiles (student accounts) ============
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null default '',
  name text not null default '',
  email text not null default '',
  university text default '',
  level text default '1L',
  dept_id text default 'econ',
  specialty text default 'جذع مشترك',
  avatar text default '',
  role text not null default 'student' check (role in ('student','admin')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ============ Catalog (admin-managed; app also ships a seeded catalog) ============
create table if not exists public.universities (
  id uuid primary key default gen_random_uuid(),
  name text not null, faculty text default '', academic_year text default '',
  created_at timestamptz not null default now()
);
create table if not exists public.departments (
  id text primary key, name text not null, icon text default ''
);
create table if not exists public.specialties (
  id uuid primary key default gen_random_uuid(),
  dept_id text references public.departments(id), name text not null,
  university_id uuid references public.universities(id)
);
create table if not exists public.academic_levels (
  id text primary key, name text not null, semesters text[] not null default '{}'
);
create table if not exists public.modules (
  id text primary key,
  name text not null, level text not null, semester text not null,
  dept_id text, specialty text default '', type text default 'أساسي',
  university_id uuid references public.universities(id),
  created_at timestamptz not null default now()
);
create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id text references public.modules(id) on delete cascade,
  title text not null, summary text default '', content text default '',
  created_at timestamptz not null default now()
);
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  module_id text references public.modules(id) on delete cascade,
  text text not null, options jsonb not null, correct_index int not null check (correct_index between 0 and 3),
  explanation text default '', chapter text default '', difficulty text default 'متوسط',
  created_at timestamptz not null default now()
);

-- ============ Student activity ============
create table if not exists public.attempts (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.profiles(id) on delete cascade,
  module_id text, module_name text default '',
  total int not null, correct int not null, score20 numeric not null,
  seconds int default 0, mode text default '',
  created_at timestamptz not null default now()
);
create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null, author text not null, year text default '', publisher text default '',
  language text default 'العربية', dept_id text, specialty text default '',
  description text default '', cover_url text default '', link text default '',
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
create table if not exists public.files (
  id uuid primary key default gen_random_uuid(),
  title text not null, description text default '', kind text default 'ملف',
  file_name text default '', url text default '', module_id text default '', module_name text default '',
  university text default '', dept_id text default '', specialty text default '',
  level text default '', semester text default '',
  publisher_id uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.profiles(id) on delete cascade,
  kind text default 'نقاش', title text not null, body text not null,
  university text default '', dept_id text default '', specialty text default '',
  level text default '', semester text default '', module_id text default '', module_name text default '',
  created_at timestamptz not null default now()
);
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references public.posts(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete cascade,
  body text not null, created_at timestamptz not null default now()
);
create table if not exists public.likes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references public.posts(id) on delete cascade,
  student_id uuid references public.profiles(id) on delete cascade,
  unique (post_id, student_id)
);
create table if not exists public.saved_items (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.profiles(id) on delete cascade,
  item_type text not null, item_id text not null, title text default '',
  unique (student_id, item_type, item_id)
);
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references public.posts(id) on delete cascade,
  title text default '', reported_by uuid references public.profiles(id),
  status text default 'جديد', created_at timestamptz not null default now()
);
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.profiles(id) on delete cascade,
  title text not null, body text default '', is_read boolean default false,
  created_at timestamptz not null default now()
);


-- ============ Shared student files & lessons («ملفات ودروس الطلبة») ============
create table if not exists public.shared_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  kind text not null default 'محاضرة'
    check (kind in ('محاضرة','ملخص','تمرين','موضوع امتحان','حل','كتاب','أخرى')),
  description text default '', body text default '',
  file_name text default '', mime text default '', size bigint default 0,
  url text default '', storage_path text default '',
  module_id text default '', module_name text default '',
  university text default '', dept_id text default '', specialty text default '',
  level text default '', semester text default '',
  publisher_id uuid not null references public.profiles(id) on delete cascade,
  publisher_username text default '', publisher_name text default '',
  created_at timestamptz not null default now()
);
create table if not exists public.shared_likes (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.shared_items(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  unique (item_id, student_id)
);
create table if not exists public.shared_comments (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.shared_items(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  author_username text default '', author_name text default '',
  body text not null, created_at timestamptz not null default now()
);
create table if not exists public.shared_reports (
  id uuid primary key default gen_random_uuid(),
  item_id uuid references public.shared_items(id) on delete cascade,
  title text default '', reported_by uuid references public.profiles(id),
  status text default 'جديد', created_at timestamptz not null default now()
);
create index if not exists shared_items_created_idx on public.shared_items (created_at desc);
create index if not exists shared_items_dept_idx on public.shared_items (dept_id, specialty, module_id);

-- ============ Row Level Security ============
alter table public.profiles enable row level security;
alter table public.universities enable row level security;
alter table public.departments enable row level security;
alter table public.specialties enable row level security;
alter table public.academic_levels enable row level security;
alter table public.modules enable row level security;
alter table public.lessons enable row level security;
alter table public.questions enable row level security;
alter table public.attempts enable row level security;
alter table public.books enable row level security;
alter table public.files enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.likes enable row level security;
alter table public.saved_items enable row level security;
alter table public.reports enable row level security;
alter table public.notifications enable row level security;
alter table public.shared_items enable row level security;
alter table public.shared_likes enable row level security;
alter table public.shared_comments enable row level security;
alter table public.shared_reports enable row level security;

-- Username column for projects created before username login + uniqueness
alter table public.profiles add column if not exists username text not null default '';
update public.profiles
  set username = lower(split_part(email, '@', 1))
  where (username is null or username = '') and email <> '';
-- v2.1.0 name-only: one username may have a profile row per device.
drop index if exists public.profiles_username_unique;
create index if not exists profiles_username_lookup
  on public.profiles (lower(username));

create or replace function public.is_admin()
returns boolean language sql stable security definer as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and active);
$$;

-- Profiles: users read/update their own; admins manage all; public read of basic profile for community names
drop policy if exists "profiles read" on public.profiles;
create policy "profiles read" on public.profiles for select using (true);
drop policy if exists "profiles insert own" on public.profiles;
create policy "profiles insert own" on public.profiles for insert with check (auth.uid() = id);
drop policy if exists "profiles update own or admin" on public.profiles;
create policy "profiles update own or admin" on public.profiles for update using (auth.uid() = id or public.is_admin());
drop policy if exists "profiles delete admin" on public.profiles;
create policy "profiles delete admin" on public.profiles for delete using (public.is_admin());

-- Catalog: everyone reads, admins write
do $$
declare tbl text;
begin
  foreach tbl in array array['universities','departments','specialties','academic_levels','modules','lessons','questions','books']
  loop
    execute format('drop policy if exists "%s read" on public.%I', tbl, tbl);
    execute format('create policy "%s read" on public.%I for select using (true)', tbl, tbl);
    execute format('drop policy if exists "%s admin write" on public.%I', tbl, tbl);
    execute format('create policy "%s admin write" on public.%I for all using (public.is_admin()) with check (public.is_admin())', tbl, tbl);
  end loop;
end $$;

-- Books/files/posts: students can also publish
drop policy if exists "books student insert" on public.books;
create policy "books student insert" on public.books for insert with check (auth.uid() is not null);

drop policy if exists "files read" on public.files;
create policy "files read" on public.files for select using (true);
drop policy if exists "files insert own" on public.files;
create policy "files insert own" on public.files for insert with check (auth.uid() = publisher_id);
drop policy if exists "files delete own or admin" on public.files;
create policy "files delete own or admin" on public.files for delete using (auth.uid() = publisher_id or public.is_admin());

drop policy if exists "posts read" on public.posts;
create policy "posts read" on public.posts for select using (true);
drop policy if exists "posts insert own" on public.posts;
create policy "posts insert own" on public.posts for insert with check (auth.uid() = author_id);
drop policy if exists "posts delete own or admin" on public.posts;
create policy "posts delete own or admin" on public.posts for delete using (auth.uid() = author_id or public.is_admin());

drop policy if exists "comments read" on public.comments;
create policy "comments read" on public.comments for select using (true);
drop policy if exists "comments insert own" on public.comments;
create policy "comments insert own" on public.comments for insert with check (auth.uid() = author_id);
drop policy if exists "comments delete own or admin" on public.comments;
create policy "comments delete own or admin" on public.comments for delete using (auth.uid() = author_id or public.is_admin());

drop policy if exists "likes read" on public.likes;
create policy "likes read" on public.likes for select using (true);
drop policy if exists "likes own" on public.likes;
create policy "likes own" on public.likes for all using (auth.uid() = student_id) with check (auth.uid() = student_id);

-- Private per-student data
drop policy if exists "attempts own" on public.attempts;
create policy "attempts own" on public.attempts for all
  using (auth.uid() = student_id or public.is_admin())
  with check (auth.uid() = student_id);
drop policy if exists "saved own" on public.saved_items;
create policy "saved own" on public.saved_items for all
  using (auth.uid() = student_id) with check (auth.uid() = student_id);
drop policy if exists "notifications own" on public.notifications;
create policy "notifications own" on public.notifications for all
  using (auth.uid() = student_id or public.is_admin())
  with check (public.is_admin());

drop policy if exists "reports insert" on public.reports;
create policy "reports insert" on public.reports for insert with check (auth.uid() is not null);
drop policy if exists "reports admin" on public.reports;
create policy "reports admin" on public.reports for all using (public.is_admin()) with check (public.is_admin());


-- Shared files & lessons: signed-in students read all, publish as themselves,
-- delete only their own (admins delete any). Likes/comments/saves/reports alike.
drop policy if exists "shared read" on public.shared_items;
create policy "shared read" on public.shared_items for select
  using (auth.uid() is not null);
drop policy if exists "shared insert own" on public.shared_items;
create policy "shared insert own" on public.shared_items for insert
  with check (auth.uid() = publisher_id);
drop policy if exists "shared update own or admin" on public.shared_items;
create policy "shared update own or admin" on public.shared_items for update
  using (auth.uid() = publisher_id or public.is_admin())
  with check (auth.uid() = publisher_id or public.is_admin());
drop policy if exists "shared delete own or admin" on public.shared_items;
create policy "shared delete own or admin" on public.shared_items for delete
  using (auth.uid() = publisher_id or public.is_admin());

drop policy if exists "shared likes read" on public.shared_likes;
create policy "shared likes read" on public.shared_likes for select
  using (auth.uid() is not null);
drop policy if exists "shared likes own" on public.shared_likes;
create policy "shared likes own" on public.shared_likes for all
  using (auth.uid() = student_id) with check (auth.uid() = student_id);

drop policy if exists "shared comments read" on public.shared_comments;
create policy "shared comments read" on public.shared_comments for select
  using (auth.uid() is not null);
drop policy if exists "shared comments insert own" on public.shared_comments;
create policy "shared comments insert own" on public.shared_comments for insert
  with check (auth.uid() = author_id);
drop policy if exists "shared comments delete own or admin" on public.shared_comments;
create policy "shared comments delete own or admin" on public.shared_comments for delete
  using (auth.uid() = author_id or public.is_admin());

drop policy if exists "shared reports insert" on public.shared_reports;
create policy "shared reports insert" on public.shared_reports for insert
  with check (auth.uid() is not null);
drop policy if exists "shared reports admin" on public.shared_reports;
create policy "shared reports admin" on public.shared_reports for all
  using (public.is_admin()) with check (public.is_admin());

-- Storage policies for bucket "segc-files" (create the bucket first, public)
insert into storage.buckets (id, name, public) values ('segc-files','segc-files', true)
  on conflict (id) do update set public = true;
drop policy if exists "segc files public read" on storage.objects;
create policy "segc files public read" on storage.objects for select
  using (bucket_id = 'segc-files');
drop policy if exists "segc files student upload" on storage.objects;
create policy "segc files student upload" on storage.objects for insert
  with check (bucket_id = 'segc-files' and auth.uid() is not null);
drop policy if exists "segc files admin delete" on storage.objects;
create policy "segc files delete own or admin" on storage.objects for delete
  using (bucket_id = 'segc-files'
    and (public.is_admin() or (storage.foldername(name))[1] = auth.uid()::text));

-- Make yourself admin after registering (replace with YOUR username):
-- update public.profiles set role = 'admin' where lower(username) = 'omar';

-- Realtime (optional; app also refetches on focus): enable replication for
-- shared_items / shared_likes / shared_comments in Dashboard > Database >
-- Replication, or run:
-- alter publication supabase_realtime add table public.shared_items;
-- alter publication supabase_realtime add table public.shared_likes;
-- alter publication supabase_realtime add table public.shared_comments;

-- ============ Table privileges (required: RLS policies alone are not enough) ============
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on public.profiles, public.shared_items, public.shared_likes, public.shared_comments to anon;
grant usage, select on all sequences in schema public to anon, authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant usage, select on sequences to anon, authenticated;

-- ============ Auto-create profile for every auth user + backfill ============
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(new.is_anonymous, false) or coalesce(new.email, '') = '' then
    return new; -- name-only anonymous user: app inserts the chosen-name row
  end if;
  insert into public.profiles (id, username, name, email, university, level, dept_id, specialty, role, active)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'username',''), split_part(new.email,'@',1)),
    coalesce(nullif(new.raw_user_meta_data->>'name',''), split_part(new.email,'@',1)),
    coalesce(new.email,''),
    coalesce(nullif(new.raw_user_meta_data->>'university',''), 'general'),
    coalesce(nullif(new.raw_user_meta_data->>'level',''), '1L'),
    coalesce(nullif(new.raw_user_meta_data->>'dept_id',''), 'economics'),
    coalesce(nullif(new.raw_user_meta_data->>'specialty',''), 'جذع مشترك'),
    'student', true
  )
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
insert into public.profiles (id, username, name, email, university, level, dept_id, specialty, role, active)
select u.id,
  coalesce(nullif(u.raw_user_meta_data->>'username',''), split_part(u.email,'@',1)),
  coalesce(nullif(u.raw_user_meta_data->>'name',''), split_part(u.email,'@',1)),
  coalesce(u.email,''), 'general', '1L', 'economics', 'جذع مشترك', 'student', true
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id)
on conflict (id) do nothing;

-- ============ Student posts v1.4.0 (additive; run once in SQL Editor) ============
-- Owner edit of own post (admins any):
drop policy if exists "posts update own or admin" on public.posts;
create policy "posts update own or admin" on public.posts for update
  using (auth.uid() = author_id or public.is_admin())
  with check (auth.uid() = author_id or public.is_admin());
-- Comment delete: comment author, post owner, or admin:
drop policy if exists "comments delete own or admin" on public.comments;
create policy "comments delete own or admin" on public.comments for delete
  using (auth.uid() = author_id or public.is_admin()
    or exists (select 1 from public.posts p where p.id = post_id and p.author_id = auth.uid()));
grant select, insert, update, delete on public.posts, public.comments, public.likes, public.reports to authenticated;

-- ============ v2.1.0 username-only entry (see supabase/name-only.sql) ============
-- Existing deployments: run supabase/name-only.sql once. Fresh installs
-- from this file already include the lookup index + anon-safe trigger;
-- just enable Anonymous sign-ins in Authentication > Providers.

-- ============ v2.6.0 community law editing (see supabase/law-edits.sql) ============
-- Existing deployments: run supabase/law-edits.sql once.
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
