-- More reference tables (plan M28; spec §7.1): USDA FNDDS, CoFID, CNF and BLS.
-- Compatible with the published version: it only widens the CHECKs. 'cnf' and
-- 'bls' are accepted before they have data. The default of reference_tables
-- ('{usda_fdc,ciqual}') and the existing rows do not change, so the new
-- tables start turned off (decisiones #218).
-- No "if exists" on purpose: if a constraint had another name, the push
-- fails instead of leaving the old CHECK in place.

alter table public.reference_foods
  drop constraint reference_foods_reference_db_check,
  add constraint reference_foods_reference_db_check
    check (reference_db in
      ('usda_fdc', 'argenfoods', 'ciqual', 'usda_fndds', 'cofid', 'cnf', 'bls'));

-- In foods the column still accepts null (manual and photo foods).
alter table public.foods
  drop constraint foods_reference_db_check,
  add constraint foods_reference_db_check
    check (reference_db in
      ('usda_fdc', 'argenfoods', 'ciqual', 'usda_fndds', 'cofid', 'cnf', 'bls'));

-- 'argenfoods' is still not offered.
alter table public.user_settings
  drop constraint user_settings_reference_tables_check,
  add constraint user_settings_reference_tables_check
    check (reference_tables <@
      array['usda_fdc', 'ciqual', 'usda_fndds', 'cofid', 'cnf', 'bls']::text[]);
