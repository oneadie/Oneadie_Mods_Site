-- ============================================================================
-- ONEADIE MODS — Supabase Database Schema, RLS, RPCs & Storage Setup
-- Run this entire script in the Supabase SQL Editor.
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
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists mods_published_created_idx
  on public.mods (is_published, created_at desc);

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

-- ============================================================================
-- 4. Row Level Security (RLS)
-- IMPORTANT: In Supabase Dashboard -> Authentication -> Sign In / Providers,
-- DISABLE "Enable Sign Ups" and manually create your single admin user!
-- ============================================================================

alter table public.mods enable row level security;
alter table public.site_stats enable row level security;

-- Explicit table privileges (prevents "permission denied for table mods" on strict DBs)
grant usage on schema public to anon, authenticated;

grant select on public.mods to anon, authenticated;
grant insert, update, delete on public.mods to authenticated;
revoke insert, update, delete on public.mods from anon;

grant select on public.site_stats to anon, authenticated;
revoke insert, update, delete on public.site_stats from anon, authenticated;

-- Clean up existing policies if re-running script
drop policy if exists "Public can view published mods, admin sees all" on public.mods;
drop policy if exists "Authenticated admin can insert mods" on public.mods;
drop policy if exists "Authenticated admin can update mods" on public.mods;
drop policy if exists "Authenticated admin can delete mods" on public.mods;

-- mods: public can SELECT published mods; authenticated admin can SELECT all (including drafts)
create policy "Public can view published mods, admin sees all"
  on public.mods
  for select
  using (
    is_published = true
    or (select auth.role()) = 'authenticated'
  );

-- mods: strictly authenticated admin for INSERT, UPDATE, DELETE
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

-- site_stats: SELECT allowed for everyone, NO direct INSERT/UPDATE/DELETE
drop policy if exists "Anyone can read site stats" on public.site_stats;

create policy "Anyone can read site stats"
  on public.site_stats
  for select
  using (true);

-- ============================================================================
-- 5. Secure SECURITY DEFINER RPC Functions for Counters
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
  set downloads = mods.downloads + 1
  where id = mod_id
    and is_published = true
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

revoke all on function public.increment_visitor() from public;
grant execute on function public.increment_visitor() to anon, authenticated;

revoke all on function public.increment_download(uuid) from public;
grant execute on function public.increment_download(uuid) to anon, authenticated;

-- ============================================================================
-- 6. Supabase Storage Bucket & Policies (Cover Images, GIFs, Direct .jar Files)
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
