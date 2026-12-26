-- A food that is cooked can be noted weighed cooked or weighed raw (UX-255,
-- spec §7.1, §8.2). Weighed raw, its carbs per 100 g are used as they are and
-- no cooking factor is stored.
--
-- Compatible with the published version: the new column has a default
-- ('cooked'), which is how every item saved before was weighed, and
-- create_meal sets 'cooked' when an item does not say it. For cooked items
-- the replaced CHECKs ask for the same as before.

alter table public.meal_items
  add column weighed_as text not null default 'cooked'
    check (weighed_as in ('cooked', 'raw'));

-- A CHECK that gives null passes. food_state, weighed_as and carbs_per_100g
-- are not null, so the first two are always true or false. The third is null
-- only for a cooked item without a factor, which the second one rejects.
alter table public.meal_items
  drop constraint meal_items_factor_matches_state,
  drop constraint meal_items_effective_carbs,
  add constraint meal_items_raw_only_if_cooked_food
    check (weighed_as = 'cooked' or food_state = 'raw_cooked'),
  -- The factor is stored only when it was used.
  add constraint meal_items_factor_matches_state
    check (
      (food_state = 'raw_cooked' and weighed_as = 'cooked')
      = (cooking_factor is not null)
    ),
  add constraint meal_items_effective_carbs
    check (
      abs(effective_carbs_per_100g - case
        when food_state = 'raw_cooked' and weighed_as = 'cooked'
          then carbs_per_100g / cooking_factor
        else carbs_per_100g
      end) <= 0.001
    );

-- RLS and privileges: the policies of meal_items and its grants (insert and
-- select on the whole table, migration 20261112041133) cover the new column,
-- and there is no update. Nothing to grant here.

-- create_meal, as in migration 20261201151415, inserting weighed_as too.
-- jsonb_populate_recordset does not apply column defaults, so an item without
-- weighed_as has it null here, and it is set to 'cooked' with coalesce.

create or replace function public.create_meal(payload jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  new_meal public.meals;
  meal_kind text;
  items_carbs numeric;
  new_meal_id uuid;
begin
  if jsonb_typeof(payload -> 'meal') is distinct from 'object' then
    raise exception 'create_meal: the payload has no meal';
  end if;

  new_meal := jsonb_populate_record(null::public.meals, payload -> 'meal');
  meal_kind := coalesce(new_meal.kind, 'counted');

  if meal_kind = 'counted' then
    if jsonb_typeof(payload -> 'items') is distinct from 'array'
      or jsonb_array_length(payload -> 'items') = 0 then
      raise exception 'create_meal: a meal needs at least one item';
    end if;

    select sum(item.carbs_g)
      into items_carbs
      from jsonb_populate_recordset(null::public.meal_items, payload -> 'items') as item;

    -- "is not true" also rejects a missing (null) value.
    if (abs(new_meal.total_carbs_g - items_carbs) <= 0.001) is not true then
      raise exception 'create_meal: total_carbs_g is not the sum of the items';
    end if;
    if (abs(new_meal.calculated_dose_units
        - new_meal.total_carbs_g / new_meal.carb_ratio_g_per_unit) <= 0.001) is not true then
      raise exception 'create_meal: calculated_dose_units is not total_carbs_g / ratio';
    end if;
  else
    -- No items, or an empty list. Anything else is rejected.
    if coalesce(payload -> 'items', '[]'::jsonb)
      not in ('[]'::jsonb, 'null'::jsonb) then
      raise exception 'create_meal: only a counted meal has items';
    end if;
  end if;

  insert into public.meals (
    kind,
    insulin_type,
    eaten_at,
    carb_ratio_g_per_unit,
    total_carbs_g,
    calculated_dose_units,
    applied_dose_units,
    calc_version,
    notes,
    client_key
  )
  values (
    meal_kind,
    coalesce(new_meal.insulin_type, 'rapid'),
    new_meal.eaten_at,
    new_meal.carb_ratio_g_per_unit,
    new_meal.total_carbs_g,
    new_meal.calculated_dose_units,
    new_meal.applied_dose_units,
    new_meal.calc_version,
    new_meal.notes,
    new_meal.client_key
  )
  on conflict (user_id, client_key) do nothing
  returning id into new_meal_id;

  -- Only with a key that already exists (a null key never conflicts).
  if new_meal_id is null then
    select meal.id
      into new_meal_id
      from public.meals as meal
      where meal.user_id = (select auth.uid())
        and meal.client_key = new_meal.client_key;
    if new_meal_id is null then
      raise exception 'create_meal: the meal with that key was not found';
    end if;
    return new_meal_id;
  end if;

  if meal_kind <> 'counted' then
    return new_meal_id;
  end if;

  insert into public.meal_items (
    meal_id,
    food_id,
    position,
    food_name,
    food_brand,
    food_source,
    food_state,
    quantity_mode,
    units,
    unit_weight_g,
    grams,
    carbs_per_100g,
    weighed_as,
    cooking_factor,
    effective_carbs_per_100g,
    carbs_g
  )
  select
    new_meal_id,
    item.food_id,
    item.position,
    item.food_name,
    item.food_brand,
    item.food_source,
    item.food_state,
    item.quantity_mode,
    item.units,
    item.unit_weight_g,
    item.grams,
    item.carbs_per_100g,
    coalesce(item.weighed_as, 'cooked'),
    item.cooking_factor,
    item.effective_carbs_per_100g,
    item.carbs_g
  from jsonb_populate_recordset(null::public.meal_items, payload -> 'items') as item;

  return new_meal_id;
end;
$$;

-- create or replace keeps the privileges, but they are stated again: only
-- signed-in users can call it.
revoke execute on function public.create_meal(jsonb) from public, anon;
grant execute on function public.create_meal(jsonb) to authenticated;
