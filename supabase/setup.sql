-- =====================================================================
-- BENFORA: database + file storage setup for accounts and Report History
-- Paste this whole file into Supabase > SQL Editor > New query > Run.
-- Safe to run again: it updates things that already exist instead of failing.
-- =====================================================================

-- 1. THE REPORTS TABLE: one row per saved report (the file itself lives in Storage)
create table if not exists public.reports (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null default auth.uid()                -- who owns it (filled in automatically)
                     references auth.users (id) on delete cascade,  -- deleting an account deletes its reports
  file_name          text not null check (char_length(file_name) between 1 and 255),  -- name shown in History
  original_file_name text,                                          -- the spreadsheet the user scanned
  storage_path       text not null unique,                          -- where the file sits in Storage
  size_bytes         bigint  not null default 0 check (size_bytes >= 0),
  rows_scanned       integer not null default 0,
  rows_flagged       integer not null default 0,
  created_at         timestamptz not null default now()             -- the "date cleaned"
);

-- Makes "my reports, newest first" fast even with many users
create index if not exists reports_user_created_idx on public.reports (user_id, created_at desc);

-- 2. ROW-LEVEL SECURITY: every query is filtered to the signed-in user's own rows
alter table public.reports enable row level security;

drop policy if exists "Users can view their own reports" on public.reports;
create policy "Users can view their own reports"
  on public.reports for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can add their own reports" on public.reports;
create policy "Users can add their own reports"
  on public.reports for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and storage_path like (select auth.uid())::text || '/%'      -- can only point at a file in their own folder
  );

drop policy if exists "Users can delete their own reports" on public.reports;
create policy "Users can delete their own reports"
  on public.reports for delete to authenticated
  using ((select auth.uid()) = user_id);
-- (No update policy on purpose: saved reports can't be edited, only deleted.)

-- 3. WHO MAY USE THE TABLE AT ALL. Logged-out visitors get nothing.
--    (New Supabase projects need this line; on older projects it's harmless.)
revoke all on table public.reports from anon;
grant select, insert, delete on table public.reports to authenticated;

-- 4. A PRIVATE STORAGE BUCKET for the Excel files (not public: no file has a public link)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'reports', 'reports', false,
  52428800,                                                          -- 50 MB per file
  array['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']  -- .xlsx only
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 5. STORAGE SECURITY: each user has a folder named after their user ID,
--    and can only upload to, download from, or delete inside that folder.
drop policy if exists "Users can read their own report files" on storage.objects;
create policy "Users can read their own report files"
  on storage.objects for select to authenticated
  using (bucket_id = 'reports' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Users can upload their own report files" on storage.objects;
create policy "Users can upload their own report files"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'reports' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Users can delete their own report files" on storage.objects;
create policy "Users can delete their own report files"
  on storage.objects for delete to authenticated
  using (bucket_id = 'reports' and (storage.foldername(name))[1] = (select auth.uid())::text);
