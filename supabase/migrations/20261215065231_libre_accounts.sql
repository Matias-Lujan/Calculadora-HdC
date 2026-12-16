-- The LibreLink account each user connects (spec §7.1, §9.8): the email and
-- the password, encrypted together with AES-256-GCM by the glucose-latest
-- function, with the user_id as associated data, so a row copied to another
-- user does not decrypt. The key is only in the LIBRE_CREDENTIALS_KEY secret.
-- One row per user; no row means the user has not connected an account.

create table public.libre_accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  -- Both in base64.
  iv text not null,
  ciphertext text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger libre_accounts_set_updated_at
  before update on public.libre_accounts
  for each row execute function public.set_updated_at();

-- RLS on, with no policies on purpose: no user can read or write a row,
-- not even their own (it holds their LibreLink credentials, even if
-- encrypted). Only the glucose-latest function uses the table, with the
-- secret key (service_role, which bypasses RLS).
alter table public.libre_accounts enable row level security;

-- Explicit privileges (tables are not exposed automatically).
revoke all on table public.libre_accounts from anon, authenticated, service_role;
grant select, insert, update, delete on table public.libre_accounts to service_role;

-- Connecting or disconnecting an account deletes the user's LibreLinkUp
-- session, so the next sync logs in with the new credentials (or none).
grant delete on table public.libre_sessions to service_role;
