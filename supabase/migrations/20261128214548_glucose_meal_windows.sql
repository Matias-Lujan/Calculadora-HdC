-- Keeps the sensor readings around each meal (docs/decisiones.md #121, #123,
-- M11). The glucose-latest function used to delete every reading older than
-- 24 hours; now it calls this function, which deletes them except the ones
-- from 1 hour before to 4 hours after (both edges included) a meal of the
-- same user that is not deleted. No new table nor column: the readings stay
-- in glucose_readings and are never saved in the meal. Only reference: they
-- never enter the dose calculation (CLAUDE.md, rule 7).
--
-- A deleted meal (deleted_at set) stops keeping its window: correcting a meal
-- creates a new one and deletes the old one (#85), so only the new one counts.
-- Readings deleted before this migration do not come back.
--
-- The 1 h and 4 h live only here; whatever shows the readings of a meal has
-- to use the same ones. The condition is written over meals.eaten_at, so it
-- can use the partial index meals_user_eaten_at_idx (user_id, eaten_at desc
-- where deleted_at is null): no new index.

create function public.prune_glucose_readings(target_user uuid, cutoff timestamptz)
returns void
language sql
security invoker
set search_path = ''
as $$
  delete from public.glucose_readings as g
  where g.user_id = target_user
    and g.measured_at < cutoff
    and not exists (
      select 1
      from public.meals as m
      where m.user_id = g.user_id
        and m.deleted_at is null
        and m.eaten_at between g.measured_at - interval '4 hours'
                           and g.measured_at + interval '1 hour'
    );
$$;

-- Only the function calls it, with the secret key (service_role). Supabase
-- grants execute on new functions to anon and authenticated, so it is revoked
-- explicitly.
revoke execute on function public.prune_glucose_readings(uuid, timestamptz)
  from public, anon, authenticated;
grant execute on function public.prune_glucose_readings(uuid, timestamptz)
  to service_role;

-- security invoker: service_role needs to read the columns of meals the
-- condition uses (tables are not exposed automatically, and meals only
-- granted to authenticated). It already deletes and reads glucose_readings
-- (migration 20261127234822).
grant select (user_id, eaten_at, deleted_at) on table public.meals to service_role;
