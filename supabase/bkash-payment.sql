alter table public.orders
  add column if not exists payment_status text not null default 'Unpaid',
  add column if not exists payment_trx_id text,
  add column if not exists payment_amount numeric(10,2),
  add column if not exists payment_submitted_at timestamptz,
  add column if not exists payment_confirmed_at timestamptz,
  add column if not exists delivery_file_path text;

alter table public.orders drop constraint if exists orders_payment_status_check;
alter table public.orders add constraint orders_payment_status_check
  check (payment_status in ('Unpaid','Pending','Confirmed','Rejected'));

create unique index if not exists orders_payment_trx_id_unique
  on public.orders (lower(payment_trx_id))
  where payment_trx_id is not null and length(trim(payment_trx_id)) > 0;
