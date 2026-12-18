-- The Dexcom Share account each user connects (M27, spec §7.1, §9.8): the
-- account (user name, password and server), encrypted together with
-- AES-256-GCM by the glucose-latest function with the same
-- LIBRE_CREDENTIALS_KEY secret, and 'dexcom:<user_id>' as associated data, so
-- a row copied to another user (or to another sensor table) does not decrypt.
-- The Dexcom session lives in the same row. One row per user; no row means the
-- user has not connected a Dexcom account.

create table public.dexcom_accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  -- Both in base64.
  iv text not null,
  ciphertext text not null,
  -- The current Dexcom session, reused until Dexcom rejects it; null means
  -- there is none yet.
  session_id text,
  -- After a failed login or a lock, no new login before this time, and its
  -- code, like libre_sessions.
  login_after timestamptz,
  login_error text,
  -- Up to when the history is already stored, like libre_sessions; null
  -- means it was never synced.
  graph_synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger dexcom_accounts_set_updated_at
  before update on public.dexcom_accounts
  for each row execute function public.set_updated_at();

-- RLS on, with no policies on purpose: no user can read or write a row,
-- not even their own (it holds the account and its password, even if
-- encrypted, and the session). Only the glucose-latest function uses the
-- table, with the secret key (service_role, which bypasses RLS).
alter table public.dexcom_accounts enable row level security;

-- Explicit privileges (tables are not exposed automatically).
revoke all on table public.dexcom_accounts from anon, authenticated, service_role;
grant select, insert, update, delete on table public.dexcom_accounts to service_role;
