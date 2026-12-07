-- Exercise from the Apple Watch (M22, spec §7.1, §9.9, decisions #171, #173).
-- A shortcut of the iPhone's Shortcuts app sends each workout to the
-- record-workout function, with the user's personal key in a header. Only
-- reference: never used by the dose calculation (CLAUDE.md, rule 7).

-- The workouts of a user, one row per workout of the Health app. The
-- function writes them with the secret key; the user only reads their own.
create table public.workouts (
  user_id uuid not null references auth.users (id) on delete cascade,
  -- The workout's identifier in the Health app: the same workout arrives
  -- several times, and the last one is kept (upsert).
  external_id text not null check (char_length(external_id) between 1 and 100),
  activity_type text not null check (char_length(activity_type) between 1 and 100),
  started_at timestamptz not null,
  ended_at timestamptz not null,
  active_kcal double precision check (active_kcal >= 0),
  -- Every other field the shortcut sends, as it arrives (distance, heart
  -- rate, source...). The function limits its size.
  details jsonb not null default '{}' check (jsonb_typeof(details) = 'object'),
  created_at timestamptz not null default now(),
  primary key (user_id, external_id),
  check (ended_at >= started_at)
);

create index workouts_user_started_at_idx
  on public.workouts (user_id, started_at);

alter table public.workouts enable row level security;

create policy "workouts: select own"
  on public.workouts
  for select
  to authenticated
  using (user_id = (select auth.uid()));

-- Explicit privileges (tables are not exposed automatically). The user only
-- reads; the function (service_role, which bypasses RLS) inserts and updates
-- (the upsert). Nobody deletes a workout.
revoke all on table public.workouts from anon, authenticated, service_role;
grant select on table public.workouts to authenticated;
grant select, insert, update on table public.workouts to service_role;

-- The personal key of each user for the shortcut (sent in the
-- x-workout-key header). Kept in clear: only its owner sees it, and the
-- function looks the user up by it. Regenerating it deletes the row and
-- inserts a new one (regenerate_workout_key): there is no update.
create table public.workout_keys (
  user_id uuid primary key references auth.users (id) on delete cascade,
  key uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now()
);

alter table public.workout_keys enable row level security;

create policy "workout_keys: select own"
  on public.workout_keys
  for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "workout_keys: insert own"
  on public.workout_keys
  for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "workout_keys: delete own"
  on public.workout_keys
  for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- The user inserts only user_id (the key comes from the default), reads and
-- deletes their own row. The function only reads user_id and key.
revoke all on table public.workout_keys from anon, authenticated, service_role;
grant select, delete on table public.workout_keys to authenticated;
grant insert (user_id) on table public.workout_keys to authenticated;
grant select (user_id, key) on table public.workout_keys to service_role;

-- Creates or replaces the caller's key and returns the new one. security
-- invoker: it runs with the user's privileges and policies.
create function public.regenerate_workout_key()
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  new_key uuid;
begin
  delete from public.workout_keys where user_id = (select auth.uid());
  insert into public.workout_keys (user_id)
    values ((select auth.uid()))
    returning key into new_key;
  return new_key;
end;
$$;

revoke execute on function public.regenerate_workout_key() from public, anon;
grant execute on function public.regenerate_workout_key() to authenticated;
