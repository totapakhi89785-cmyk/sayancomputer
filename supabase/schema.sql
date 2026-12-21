-- Run this entire file in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.holders (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  holder_code text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  holder_id uuid not null references public.holders(id) on delete cascade,
  file_name text not null,
  storage_path text not null unique,
  mime_type text not null,
  file_size bigint not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.prices (
  id uuid primary key default gen_random_uuid(),
  service_name text not null,
  price numeric(10,2) not null default 0,
  unit text not null default 'per page',
  sort_order int not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  id int primary key default 1 check (id = 1),
  logo_path text,
  updated_at timestamptz not null default now()
);
insert into public.site_settings (id) values (1) on conflict (id) do nothing;

-- Private bucket. Never make this bucket public.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sayan-private', 'sayan-private', false, 26214400, array['application/pdf','application/vnd.openxmlformats-officedocument.presentationml.presentation','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do update set public = false;

alter table public.admin_users enable row level security;
alter table public.holders enable row level security;
alter table public.documents enable row level security;
alter table public.prices enable row level security;
alter table public.site_settings enable row level security;

-- No public table access. Server routes use the service role after verifying admin or holder password.
revoke all on public.admin_users, public.holders, public.documents, public.prices, public.site_settings from anon, authenticated;
grant select on public.prices, public.site_settings to anon, authenticated;
create policy "Public can read prices" on public.prices for select to anon, authenticated using (true);
create policy "Public can read site settings" on public.site_settings for select to anon, authenticated using (true);
