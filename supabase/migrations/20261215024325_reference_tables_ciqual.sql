-- Reference tables the user picks (plan M26; spec §7.1): the reference foods
-- can now come from Ciqual too, and each user chooses which tables the
-- search shows. Compatible with the published version: the CHECKs only
-- widen and the new column has a default, which also fills the existing rows.

alter table public.reference_foods
  drop constraint if exists reference_foods_reference_db_check,
  add constraint reference_foods_reference_db_check
    check (reference_db in ('usda_fdc', 'argenfoods', 'ciqual'));

-- In foods the column still accepts null (manual and photo foods).
alter table public.foods
  drop constraint if exists foods_reference_db_check,
  add constraint foods_reference_db_check
    check (reference_db in ('usda_fdc', 'argenfoods', 'ciqual'));

-- The tables the search shows; empty means none. 'argenfoods' is not offered.
alter table public.user_settings
  add column reference_tables text[] not null default '{usda_fdc,ciqual}'
    check (reference_tables <@ array['usda_fdc', 'ciqual']::text[]);

-- Privileges: select on user_settings is granted on the whole table, so it
-- already covers the new column. Update is granted per column; the existing
-- policies already limit it to the user's own row.
grant update (reference_tables) on table public.user_settings to authenticated;
