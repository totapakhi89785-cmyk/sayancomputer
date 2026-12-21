-- Secure server-side storage for the encrypted Google OAuth refresh token.
create table if not exists public.google_drive_tokens (
  id text primary key check (id = 'primary'),
  encrypted_refresh_token text not null,
  connected_email text,
  updated_at timestamptz not null default now()
);
alter table public.google_drive_tokens enable row level security;
revoke all on public.google_drive_tokens from anon, authenticated;
grant all privileges on public.google_drive_tokens to service_role;
