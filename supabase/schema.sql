-- ============================================================================
-- ONEADIE MODS — Supabase Database Schema, RLS, RPCs, Scheduling & Storage
-- Safe to run on both fresh databases and existing installations (idempotent).
-- ============================================================================

-- 1. Extensions
create extension if not exists pgcrypto;

-- 2. Mods Catalog Table
create table if not exists public.mods (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  short_description text not null,
  mc_version text not null default 'Fabric 1.21+',
  tags text[] not null default '{}',
  preview_url text not null,
  hover_preview_url text,
  youtube_url text,
  download_url text not null,
  no_ads_url text,
  virustotal_url text,
  sha256 text not null,
  file_size text,
  downloads bigint not null default 0 check (downloads >= 0),
  is_published boolean not null default false,
  publish_at timestamptz,
  show_teaser boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Idempotent column upgrades for existing databases
alter table public.mods add column if not exists publish_at timestamptz;
alter table public.mods add column if not exists show_teaser boolean not null default true;

create index if not exists mods_published_created_idx
  on public.mods (is_published, created_at desc);

create index if not exists mods_scheduled_idx
  on public.mods (is_published, publish_at);

create index if not exists mods_slug_idx
  on public.mods (slug);

create index if not exists mods_tags_gin_idx
  on public.mods using gin (tags);

-- Auto-update updated_at timestamp
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_mods_updated_at on public.mods;
create trigger trg_mods_updated_at
  before update on public.mods
  for each row
  execute function public.set_updated_at();

-- 3. Global Site Stats Table (Singleton row id = 1)
create table if not exists public.site_stats (
  id integer primary key default 1 check (id = 1),
  total_visitors bigint not null default 0 check (total_visitors >= 0),
  total_downloads bigint not null default 0 check (total_downloads >= 0),
  updated_at timestamptz not null default now()
);

insert into public.site_stats (id, total_visitors, total_downloads)
values (1, 0, 0)
on conflict (id) do nothing;

-- 4. Channel Support Settings Table (Singleton row id = 1)
create table if not exists public.support_settings (
  id integer primary key default 1 check (id = 1),
  headline text not null default 'Support the ONEADIE Channel',
  subtitle text not null default 'Every contribution directly funds custom Java mod development, server testing, and faster YouTube Shorts drops.',
  primary_tip_label text not null default 'Support via Card / Tip',
  primary_tip_url text,
  youtube_membership_url text,
  boosty_url text,
  usdt_trc20 text,
  ton_address text,
  btc_address text,
  eth_address text,
  updated_at timestamptz not null default now()
);

insert into public.support_settings (id)
values (1)
on conflict (id) do nothing;

drop trigger if exists trg_support_settings_updated_at on public.support_settings;
create trigger trg_support_settings_updated_at
  before update on public.support_settings
  for each row
  execute function public.set_updated_at();

-- ============================================================================
-- 5. Row Level Security (RLS) & Explicit Privileges
-- IMPORTANT: In Supabase Dashboard -> Authentication -> Sign In / Providers,
-- DISABLE "Enable Sign Ups" and manually create your single admin user!
-- ============================================================================

alter table public.mods enable row level security;
alter table public.site_stats enable row level security;
alter table public.support_settings enable row level security;

grant usage on schema public to anon, authenticated;

grant select on public.mods to anon, authenticated;
grant insert, update, delete on public.mods to authenticated;
revoke insert, update, delete on public.mods from anon;

grant select on public.site_stats to anon, authenticated;
revoke insert, update, delete on public.site_stats from anon, authenticated;

grant select on public.support_settings to anon, authenticated;
grant insert, update on public.support_settings to authenticated;
revoke insert, update, delete on public.support_settings from anon;

-- mods policies
drop policy if exists "Public can view published mods, admin sees all" on public.mods;
drop policy if exists "Authenticated admin can insert mods" on public.mods;
drop policy if exists "Authenticated admin can update mods" on public.mods;
drop policy if exists "Authenticated admin can delete mods" on public.mods;

create policy "Public can view published mods, admin sees all"
  on public.mods
  for select
  using (
    is_published = true
    or (publish_at is not null and publish_at <= now())
    or (select auth.role()) = 'authenticated'
  );

create policy "Authenticated admin can insert mods"
  on public.mods
  for insert
  with check ((select auth.role()) = 'authenticated');

create policy "Authenticated admin can update mods"
  on public.mods
  for update
  using ((select auth.role()) = 'authenticated')
  with check ((select auth.role()) = 'authenticated');

create policy "Authenticated admin can delete mods"
  on public.mods
  for delete
  using ((select auth.role()) = 'authenticated');

-- site_stats policy
drop policy if exists "Anyone can read site stats" on public.site_stats;

create policy "Anyone can read site stats"
  on public.site_stats
  for select
  using (true);

-- support_settings policies
drop policy if exists "Anyone can read support settings" on public.support_settings;
drop policy if exists "Authenticated admin can update support settings" on public.support_settings;
drop policy if exists "Authenticated admin can insert support settings" on public.support_settings;

create policy "Anyone can read support settings"
  on public.support_settings
  for select
  using (true);

create policy "Authenticated admin can insert support settings"
  on public.support_settings
  for insert
  with check ((select auth.role()) = 'authenticated');

create policy "Authenticated admin can update support settings"
  on public.support_settings
  for update
  using ((select auth.role()) = 'authenticated')
  with check ((select auth.role()) = 'authenticated');

-- ============================================================================
-- 6. Secure SECURITY DEFINER RPC Functions
-- ============================================================================

create or replace function public.increment_visitor()
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total_visitors bigint;
begin
  update public.site_stats
  set total_visitors = site_stats.total_visitors + 1,
      updated_at = now()
  where id = 1
  returning site_stats.total_visitors into v_total_visitors;

  return coalesce(v_total_visitors, 0);
end;
$$;

create or replace function public.increment_download(mod_id uuid)
returns table (mod_downloads bigint, total_downloads bigint)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_mod_downloads bigint;
  v_total_downloads bigint;
begin
  update public.mods
  set downloads = mods.downloads + 1,
      is_published = true
  where id = mod_id
    and (
      is_published = true
      or (publish_at is not null and publish_at <= now())
    )
  returning mods.downloads into v_mod_downloads;

  if not found then
    return;
  end if;

  update public.site_stats
  set total_downloads = site_stats.total_downloads + 1,
      updated_at = now()
  where id = 1
  returning site_stats.total_downloads into v_total_downloads;

  return query select v_mod_downloads, coalesce(v_total_downloads, 0);
end;
$$;

-- Automatically flips scheduled drafts to published once publish_at <= now()
create or replace function public.sync_scheduled_mods()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_updated integer;
begin
  update public.mods
  set is_published = true
  where is_published = false
    and publish_at is not null
    and publish_at <= now();

  get diagnostics v_updated = row_count;
  return coalesce(v_updated, 0);
end;
$$;

-- Returns ONLY public Coming Soon teaser metadata (hides download_url, no_ads_url, sha256)
create or replace function public.get_upcoming_mods()
returns table (
  id uuid,
  slug text,
  title text,
  short_description text,
  mc_version text,
  tags text[],
  preview_url text,
  hover_preview_url text,
  youtube_url text,
  publish_at timestamptz,
  created_at timestamptz
)
language sql
security definer
stable
set search_path = public
as $$
  select
    m.id,
    m.slug,
    m.title,
    m.short_description,
    m.mc_version,
    m.tags,
    m.preview_url,
    m.hover_preview_url,
    m.youtube_url,
    m.publish_at,
    m.created_at
  from public.mods m
  where m.is_published = false
    and m.show_teaser = true
    and m.publish_at is not null
    and m.publish_at > now()
  order by m.publish_at asc;
$$;

revoke all on function public.increment_visitor() from public;
grant execute on function public.increment_visitor() to anon, authenticated;

revoke all on function public.increment_download(uuid) from public;
grant execute on function public.increment_download(uuid) to anon, authenticated;

revoke all on function public.sync_scheduled_mods() from public;
grant execute on function public.sync_scheduled_mods() to anon, authenticated;

revoke all on function public.get_upcoming_mods() from public;
grant execute on function public.get_upcoming_mods() to anon, authenticated;

-- ============================================================================
-- 7. Supabase Storage Bucket & Policies (Cover Images, GIFs, Direct .jar Files)
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit)
values ('mod-assets', 'mod-assets', true, 52428800) -- 50 MB max per file
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit;

drop policy if exists "Public can read mod-assets" on storage.objects;
drop policy if exists "Authenticated admin can upload mod-assets" on storage.objects;
drop policy if exists "Authenticated admin can update mod-assets" on storage.objects;
drop policy if exists "Authenticated admin can delete mod-assets" on storage.objects;

create policy "Public can read mod-assets"
  on storage.objects
  for select
  using (bucket_id = 'mod-assets');

create policy "Authenticated admin can upload mod-assets"
  on storage.objects
  for insert
  with check (
    bucket_id = 'mod-assets'
    and (select auth.role()) = 'authenticated'
  );

create policy "Authenticated admin can update mod-assets"
  on storage.objects
  for update
  using (
    bucket_id = 'mod-assets'
    and (select auth.role()) = 'authenticated'
  )
  with check (
    bucket_id = 'mod-assets'
    and (select auth.role()) = 'authenticated'
  );

create policy "Authenticated admin can delete mod-assets"
  on storage.objects
  for delete
  using (
    bucket_id = 'mod-assets'
    and (select auth.role()) = 'authenticated'
  );

-- ============================================================================
-- 8. Admin Login Rate Limiting (5 failed attempts -> 10-minute IP lockout)
-- ============================================================================

create table if not exists public.admin_login_attempts (
  ip_hash text primary key,
  attempts integer not null default 0,
  first_attempt_at timestamptz not null default now(),
  locked_until timestamptz
);

alter table public.admin_login_attempts enable row level security;
revoke all on public.admin_login_attempts from public, anon, authenticated;

create or replace function public.get_admin_login_status(p_ip_hash text)
returns table (is_locked boolean, retry_after_seconds integer, attempts integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.admin_login_attempts%rowtype;
begin
  select * into v_row
  from public.admin_login_attempts
  where ip_hash = p_ip_hash;

  if not found then
    return query select false, 0, 0;
    return;
  end if;

  if v_row.locked_until is not null and v_row.locked_until > now() then
    return query select
      true,
      greatest(1, ceil(extract(epoch from (v_row.locked_until - now())))::integer),
      v_row.attempts;
    return;
  end if;

  -- Clean up expired lockouts or stale 10-minute attempt windows
  if (v_row.locked_until is not null and v_row.locked_until <= now())
     or v_row.first_attempt_at < now() - interval '10 minutes' then
    delete from public.admin_login_attempts where ip_hash = p_ip_hash;
    return query select false, 0, 0;
    return;
  end if;

  return query select false, 0, v_row.attempts;
end;
$$;

create or replace function public.record_admin_login_failure(p_ip_hash text)
returns table (is_locked boolean, retry_after_seconds integer, remaining_attempts integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.admin_login_attempts%rowtype;
  v_attempts integer;
  v_locked_until timestamptz;
begin
  select * into v_row
  from public.admin_login_attempts
  where ip_hash = p_ip_hash;

  if not found
     or (v_row.locked_until is not null and v_row.locked_until <= now())
     or v_row.first_attempt_at < now() - interval '10 minutes' then
    v_attempts := 1;
    v_locked_until := null;
    insert into public.admin_login_attempts (ip_hash, attempts, first_attempt_at, locked_until)
    values (p_ip_hash, v_attempts, now(), null)
    on conflict (ip_hash) do update
      set attempts = 1,
          first_attempt_at = now(),
          locked_until = null;
  else
    if v_row.locked_until is not null and v_row.locked_until > now() then
      return query select
        true,
        greatest(1, ceil(extract(epoch from (v_row.locked_until - now())))::integer),
        0;
      return;
    end if;

    v_attempts := v_row.attempts + 1;
    if v_attempts >= 5 then
      v_locked_until := now() + interval '10 minutes';
    else
      v_locked_until := null;
    end if;

    update public.admin_login_attempts
    set attempts = v_attempts,
        locked_until = v_locked_until
    where ip_hash = p_ip_hash;
  end if;

  if v_locked_until is not null then
    return query select true, 600, 0;
  else
    return query select false, 0, greatest(0, 5 - v_attempts);
  end if;
end;
$$;

create or replace function public.clear_admin_login_attempts(p_ip_hash text)
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.admin_login_attempts where ip_hash = p_ip_hash;
$$;

revoke all on function public.get_admin_login_status(text) from public;
grant execute on function public.get_admin_login_status(text) to anon, authenticated;

revoke all on function public.record_admin_login_failure(text) from public;
grant execute on function public.record_admin_login_failure(text) to anon, authenticated;

revoke all on function public.clear_admin_login_attempts(text) from public;
grant execute on function public.clear_admin_login_attempts(text) to anon, authenticated;
