-- Rapid or basal insulin (M18, spec §6.6, §7.1, §7.2, decisiones #152).
-- A record of only insulin says which insulin it was: 'rapid' (the one of
-- the meals) or 'basal'. The insulin of a counted meal or of a meal not
-- counted is always rapid, so 'basal' is only valid for 'insulin_only'.
--
-- Compatible with the published version: the new column has a default
-- ('rapid'), so its inserts (which do not send insulin_type) and every
-- record saved before are rapid, and create_meal sets 'rapid' when the
-- payload has none. Nothing the published version reads changes.

alter table public.meals
  add column insulin_type text not null default 'rapid'
    check (insulin_type in ('rapid', 'basal'));

-- Basal only for insulin alone. Never null: insulin_type is not null, so the
-- first comparison is true or false, and kind is not null too.
alter table public.meals
  add constraint meals_basal_only_insulin check (
    insulin_type = 'rapid' or kind = 'insulin_only'
  );

-- Privileges: authenticated already has insert and select on the whole table
-- (migration 20261112041133), which covers the new column; update stays
-- limited to deleted_at, so insulin_type cannot be changed after saving.
-- Nothing to grant here.

-- create_meal, as in migration 20261130034031, inserting insulin_type too.
-- jsonb_populate_record does not apply column defaults, so a payload without
-- insulin_type (the published version, or any counted meal) has it null
-- here, and it is set to 'rapid' with coalesce. The CHECKs above reject an
-- unknown value and a basal one of another kind than insulin_only.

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
