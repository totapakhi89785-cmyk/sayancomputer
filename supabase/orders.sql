create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  customer_name text not null,
  phone text not null,
  service text not null,
  details text not null,
  file_path text,
  quoted_price numeric(10,2),
  status text not null default 'New' check (status in ('New','Pending','Confirmed','Working','Ready','Delivered','Cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.orders enable row level security;
revoke all on public.orders from anon, authenticated;
grant all privileges on public.orders to service_role;