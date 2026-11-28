-- Manual check of prune_glucose_readings (docs/decisiones.md #123, M11) in
-- dev, from the SQL editor of the dashboard (role postgres). Everything runs
-- inside a transaction that ends in rollback: it creates two made-up users,
-- their meals and readings, calls the function as service_role (as
-- glucose-latest does) and compares what is left with what should be.
-- Nothing stays in the database. Never run it in prod.
--
-- Expected result: every row of the first select with ok = true, and the
-- explain of the delete. With so few rows the planner may choose a seq scan;
-- what matters is that the subquery over meals filters by user_id and
-- eaten_at with deleted_at is null (the partial index meals_user_eaten_at_idx
-- can serve it).

begin;

-- Two made-up users. The trigger on_auth_user_created creates their settings,
-- which also go away with the rollback.
insert into auth.users (id, aud, role, email)
values
  ('00000000-0000-4000-8000-0000000000a1', 'authenticated', 'authenticated', 'prune-a@example.invalid'),
  ('00000000-0000-4000-8000-0000000000b1', 'authenticated', 'authenticated', 'prune-b@example.invalid');

-- Meals. T1 alone; T2 deleted; T3 of the other user; T4 alive and T4 + 3 h
-- deleted, overlapping.
insert into public.meals
  (user_id, eaten_at, carb_ratio_g_per_unit, total_carbs_g, calculated_dose_units, calc_version, deleted_at)
values
  ('00000000-0000-4000-8000-0000000000a1', '2026-01-01 12:00:00+00', 10, 0, 0, 'prune-check', null),
  ('00000000-0000-4000-8000-0000000000a1', '2026-02-01 12:00:00+00', 10, 0, 0, 'prune-check', '2026-02-01 13:00:00+00'),
  ('00000000-0000-4000-8000-0000000000b1', '2026-03-01 12:00:00+00', 10, 0, 0, 'prune-check', null),
  ('00000000-0000-4000-8000-0000000000a1', '2026-04-01 12:00:00+00', 10, 0, 0, 'prune-check', null),
  ('00000000-0000-4000-8000-0000000000a1', '2026-04-01 15:00:00+00', 10, 0, 0, 'prune-check', '2026-04-01 16:00:00+00');

-- Readings and whether each one has to survive the call with cutoff 2026-06-01
-- for user A.
create temporary table expected (
  user_id uuid,
  measured_at timestamptz,
  kept boolean,
  why text
) on commit drop;

insert into expected values
  ('00000000-0000-4000-8000-0000000000a1', '2026-01-01 11:00:00+00', true,  'T1 - 1 h (edge)'),
  ('00000000-0000-4000-8000-0000000000a1', '2026-01-01 16:00:00+00', true,  'T1 + 4 h (edge)'),
  ('00000000-0000-4000-8000-0000000000a1', '2026-01-01 10:59:59+00', false, 'T1 - 1 h - 1 s'),
  ('00000000-0000-4000-8000-0000000000a1', '2026-01-01 16:00:01+00', false, 'T1 + 4 h + 1 s'),
  ('00000000-0000-4000-8000-0000000000a1', '2026-01-01 14:00:00+00', true,  'T1 + 2 h'),
  ('00000000-0000-4000-8000-0000000000a1', '2026-02-01 13:00:00+00', false, 'deleted meal T2 + 1 h'),
  ('00000000-0000-4000-8000-0000000000a1', '2026-03-01 13:00:00+00', false, 'meal of the other user T3 + 1 h'),
  ('00000000-0000-4000-8000-0000000000a1', '2026-04-01 14:00:00+00', true,  'overlap: T4 + 2 h, inside the alive meal'),
  ('00000000-0000-4000-8000-0000000000a1', '2026-04-01 16:30:00+00', false, 'overlap: T4 + 4 h 30 m, only the deleted meal'),
  ('00000000-0000-4000-8000-0000000000a1', '2026-04-01 18:00:00+00', false, 'overlap: T4 + 6 h, only the deleted meal'),
  ('00000000-0000-4000-8000-0000000000a1', '2026-07-01 12:00:00+00', true,  'newer than the cutoff'),
  ('00000000-0000-4000-8000-0000000000b1', '2026-01-01 08:00:00+00', true,  'old reading of the other user');

insert into public.glucose_readings (user_id, measured_at, mgdl)
select user_id, measured_at, 100 from expected;

-- The call, as the function makes it.
set local role service_role;
select public.prune_glucose_readings('00000000-0000-4000-8000-0000000000a1', '2026-06-01 00:00:00+00');
reset role;

select
  e.why,
  e.kept as should_be_kept,
  (g.measured_at is not null) as is_kept,
  (e.kept = (g.measured_at is not null)) as ok
from expected as e
left join public.glucose_readings as g
  on g.user_id = e.user_id and g.measured_at = e.measured_at
order by e.user_id, e.measured_at;

explain
delete from public.glucose_readings as g
where g.user_id = '00000000-0000-4000-8000-0000000000a1'
  and g.measured_at < '2026-06-01 00:00:00+00'
  and not exists (
    select 1
    from public.meals as m
    where m.user_id = g.user_id
      and m.deleted_at is null
      and m.eaten_at between g.measured_at - interval '4 hours'
                         and g.measured_at + interval '1 hour'
  );

rollback;
