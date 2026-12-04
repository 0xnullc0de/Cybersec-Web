-- Security Hardening Migration: Lock down Supabase RLS & Public Views
-- Run this in your Supabase SQL Editor (Project -> SQL Editor -> New Query).

-- 1. Lock down til_notes: re-enable RLS and revoke direct anon/authenticated access
--    so locked note content, password_hash, and unlock_password cannot be queried or tampered with.
alter table public.til_notes enable row level security;

revoke all on public.til_notes from anon, authenticated;
grant all on public.til_notes to service_role;

-- Recreate safe public view (owned by postgres, masks locked content and excludes password fields)
drop view if exists public.til_notes_public;
create view public.til_notes_public
with (security_invoker = false) as
select
  id,
  slug,
  title,
  category,
  date,
  tags,
  read_time,
  summary,
  coalesce(is_locked, false) as is_locked,
  case when not coalesce(is_locked, false) then content else null end as content,
  image_urls,
  display_order,
  notion_page_id,
  notion_last_edited_time,
  created_at,
  updated_at
from public.til_notes;

revoke all on public.til_notes_public from anon, authenticated;
grant select on public.til_notes_public to anon, authenticated, service_role;

-- 2. Lock down tools: enable RLS, allow public read-only SELECT, restrict writes to service_role
alter table public.tools enable row level security;

revoke all on public.tools from anon, authenticated;
grant select on public.tools to anon, authenticated;
grant all on public.tools to service_role;

drop policy if exists "Public read tools" on public.tools;
create policy "Public read tools"
  on public.tools
  for select
  to anon, authenticated
  using (true);

-- 3. Ensure certificates only allow public SELECT and service_role writes
alter table public.certificates enable row level security;

revoke insert, update, delete on public.certificates from anon, authenticated;
grant select on public.certificates to anon, authenticated;
grant all on public.certificates to service_role;

drop policy if exists "Public read certificates" on public.certificates;
create policy "Public read certificates"
  on public.certificates
  for select
  to anon, authenticated
  using (true);

-- 4. Update writeups_public view so active/unretired writeups also redact
--    pdf_path, image_paths, summary, initial_access_vector, and priv_esc_vector.
--    Uses security_invoker = false so anon can query the safe view while direct access to public.writeups stays blocked.
drop view if exists public.writeups_public;
create view public.writeups_public
with (security_invoker = false) as
select
  id,
  slug,
  title,
  platform,
  difficulty,
  os,
  tags,
  date_published,
  retirement_date,
  (not coalesce(is_pro_lab, false) and (is_retired or (retirement_date is not null and retirement_date <= now()))) as is_retired,
  coalesce(is_pro_lab, false) as is_pro_lab,
  points,
  ip_address,
  featured,
  case when (not coalesce(is_pro_lab, false) and (is_retired or (retirement_date is not null and retirement_date <= now())))
    then summary else '' end as summary,
  case when (not coalesce(is_pro_lab, false) and (is_retired or (retirement_date is not null and retirement_date <= now())))
    then initial_access_vector else '' end as initial_access_vector,
  case when (not coalesce(is_pro_lab, false) and (is_retired or (retirement_date is not null and retirement_date <= now())))
    then priv_esc_vector else '' end as priv_esc_vector,
  preview_content,
  case when (not coalesce(is_pro_lab, false) and (is_retired or (retirement_date is not null and retirement_date <= now())))
    then full_content else null end as full_content,
  case when (not coalesce(is_pro_lab, false) and (is_retired or (retirement_date is not null and retirement_date <= now())))
    then pdf_path else null end as pdf_path,
  case when (not coalesce(is_pro_lab, false) and (is_retired or (retirement_date is not null and retirement_date <= now())))
    then image_paths else '{}'::text[] end as image_paths,
  created_at,
  updated_at
from public.writeups;

revoke all on public.writeups from anon, authenticated;
revoke all on public.writeups_public from anon, authenticated;
grant select on public.writeups_public to anon, authenticated, service_role;
grant all on public.writeups to service_role;
