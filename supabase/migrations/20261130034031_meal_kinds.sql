-- Three kinds of record in meals (M17, spec §6.6, §7.1, §7.2):
-- - 'counted': a meal with its foods, its carbs and the calculated dose, as
--   until now. The only kind with items and with calculation values.
-- - 'insulin_only': only an insulin dose, without food. It has no ratio,
--   total, calculated dose nor calc_version, and the applied dose is
--   required and greater than 0. No description.
-- - 'unknown_carbs': something eaten without counting it. No calculation
--   values either; the applied dose is optional, and `notes` holds an
--   optional description of what was eaten (1 to 500 characters).
--
-- Compatible with the published version: the new column has a default
-- ('counted'), so its inserts (which do not send kind) keep being counted
-- meals, and the four columns that become nullable stay required for a
-- counted meal by meals_kind_fields. The published version reads meals
-- with a meal_items!inner embed, so records without items do not reach it.
-- meals_dose_matches_ratio is unchanged: with the calculation values null
-- it is null, and a CHECK only rejects false.

alter table public.meals
  add column kind text not null default 'counted'
    check (kind in ('counted', 'insulin_only', 'unknown_carbs')),
  alter column carb_ratio_g_per_unit drop not null,
  alter column total_carbs_g drop not null,
  alter column calculated_dose_units drop not null,
  alter column calc_version drop not null;

-- Which columns each kind has. Every branch is true or false, never null:
-- "is not null" is never null, and each comparison runs only after a
-- non-null check of its column (false and null is false). A counted meal
-- keeps notes free, as before.
alter table public.meals
  add constraint meals_kind_fields check (
    case kind
      when 'counted' then
        carb_ratio_g_per_unit is not null
        and total_carbs_g is not null
        and calculated_dose_units is not null
        and calc_version is not null
      when 'insulin_only' then
        carb_ratio_g_per_unit is null
        and total_carbs_g is null
        and calculated_dose_units is null
        and calc_version is null
        and applied_dose_units is not null
        and applied_dose_units > 0
        and notes is null
      else
        carb_ratio_g_per_unit is null
        and total_carbs_g is null
        and calculated_dose_units is null
        and calc_version is null
        and (notes is null or char_length(notes) between 1 and 500)
    end
  );

-- Privileges: authenticated already has insert and select on the whole table
-- (migration 20261112041133), which covers the new column; update stays
-- limited to deleted_at, so kind and notes cannot be changed after saving.
-- Nothing to grant here.

-- create_meal, as in migration 20261127030023, by kind. A payload without
-- kind (the published version) is a counted meal: jsonb_populate_record
-- does not apply column defaults, so the missing kind is null here and is
-- set with coalesce. A counted meal is checked as before (at least one
-- item, the total is the sum of the items, the dose is total / ratio); the
-- other kinds have no items, and meals_kind_fields checks their columns.
-- The insert, the key and "on conflict do nothing" work as before for every
-- kind.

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
