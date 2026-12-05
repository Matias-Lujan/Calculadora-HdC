-- Save a whole entry in one call (M18, "Anotar", spec §6.6, §7.2): what was
-- eaten (a counted meal or one not counted), the rapid insulin and the
-- basal insulin, each one optional, as separate records of meals. All of
-- them are saved in a single transaction (all or nothing), each one with
-- create_meal, so every check of create_meal and of the table applies.
--
-- Payload: { eaten_at, client_key, records: [{ meal, items }, ...] }, with
-- 1 to 3 records, at most one of each part (meal, rapid, basal). The
-- eaten_at of the payload replaces the one of every record, so all of them
-- share the same instant (that is how a meal and its insulin are linked).
-- The key of each record is derived from the key of the entry and its part
-- (md5(client_key || ':' || part)::uuid): a retry of the same entry returns
-- the same ids and creates nothing new. The meal part never has an applied
-- dose: its insulin is the rapid record.
--
-- Compatible with the published version: it is a new function, and
-- create_meal does not change.

create function public.create_entry(payload jsonb)
returns uuid[]
language plpgsql
security invoker
set search_path = ''
as $$
declare
  entry_eaten_at timestamptz;
  entry_key uuid;
  rec jsonb;
  part text;
  parts text[] := '{}';
  ids uuid[] := '{}';
begin
  if payload ->> 'eaten_at' is null then
    raise exception 'create_entry: the payload has no eaten_at';
  end if;
  if payload ->> 'client_key' is null then
    raise exception 'create_entry: the payload has no client_key';
  end if;
  entry_eaten_at := (payload ->> 'eaten_at')::timestamptz;
  entry_key := (payload ->> 'client_key')::uuid;

  if jsonb_typeof(payload -> 'records') is distinct from 'array'
    or jsonb_array_length(payload -> 'records') not between 1 and 3 then
    raise exception 'create_entry: an entry has 1 to 3 records';
  end if;

  for rec in
    select record.value
      from jsonb_array_elements(payload -> 'records')
        with ordinality as record(value, position)
      order by record.position
  loop
    if jsonb_typeof(rec -> 'meal') is distinct from 'object' then
      raise exception 'create_entry: a record has no meal';
    end if;

    part := case
      when rec -> 'meal' ->> 'kind' = 'insulin_only'
        then coalesce(rec -> 'meal' ->> 'insulin_type', 'rapid')
      else 'meal'
    end;

    if part = any (parts) then
      raise exception 'create_entry: only one record of each part';
    end if;
    if part = 'meal' and rec -> 'meal' ->> 'applied_dose_units' is not null then
      raise exception 'create_entry: the meal of an entry has no applied dose';
    end if;
    parts := parts || part;

    ids := ids || public.create_meal(
      jsonb_set(
        jsonb_set(rec, '{meal,eaten_at}', to_jsonb(entry_eaten_at)),
        '{meal,client_key}',
        to_jsonb(md5(entry_key::text || ':' || part)::uuid)
      )
    );
  end loop;

  return ids;
end;
$$;

-- Only signed-in users can call it.
revoke execute on function public.create_entry(jsonb) from public, anon;
grant execute on function public.create_entry(jsonb) to authenticated;
