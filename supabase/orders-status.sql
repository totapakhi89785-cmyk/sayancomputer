-- Allow the Completed status used by the Admin Panel.
-- Run this once in the Supabase SQL Editor if it has not already been applied.
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('New','Pending','Confirmed','Working','Ready','Completed','Delivered','Cancelled'));
