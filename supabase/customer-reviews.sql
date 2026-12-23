-- Verified customer reviews for Sayan Computer
-- Run this once in Supabase SQL Editor.
create table if not exists public.customer_reviews (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  customer_name text not null,
  rating smallint not null check (rating between 1 and 5),
  review text not null check (char_length(review) between 5 and 600),
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.customer_reviews enable row level security;
