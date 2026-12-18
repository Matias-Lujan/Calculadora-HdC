-- The Nightscout site each user connects (M27, spec §7.1, §9.8): the site
-- address and the key (optional), encrypted together with AES-256-GCM by the
-- glucose-latest function with the same LIBRE_CREDENTIALS_KEY secret, and
-- 'nightscout:<user_id>' as associated data, so a row copied to another user
-- (or to libre_accounts) does not decrypt. One row per user; no row means the
-- user has not connected a Nightscout site.

create table public.nightscout_accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  -- Both in base64.
  iv text not null,
  ciphertext text not null,
  -- Up to when the history is already stored, like libre_sessions; null
  -- means it was never synced.
  graph_synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger nightscout_accounts_set_updated_at
  before update on public.nightscout_accounts
  for each row execute function public.set_updated_at();

-- RLS on, with no policies on purpose: no user can read or write a row,
-- not even their own (it holds the site address and its key, even if
-- encrypted). Only the glucose-latest function uses the table, with the
-- secret key (service_role, which bypasses RLS).
alter table public.nightscout_accounts enable row level security;

-- Explicit privileges (tables are not exposed automatically).
revoke all on table public.nightscout_accounts from anon, authenticated, service_role;
grant select, insert, update, delete on table public.nightscout_accounts to service_role;
