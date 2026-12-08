-- User preferences (plan M19, with M12; spec §7.1; decisions #173, #174):
-- the period the glucose chart opens with, whether it shows the period's
-- highest and lowest readings, the glucose range (the green band and the
-- line below which the curve turns red) and the name of each insulin.
-- Every column has a default or accepts null, so the published version
-- keeps working against it.

-- The glucose range: the existing rows keep what they see today (80 to 170,
-- red line at 70; user's decision, 2026-12-07), and a new account starts at
-- 70 to 180. Adding the columns with the old values as defaults fills the
-- existing rows without an update (an update would fire the updated_at
-- trigger); the defaults change to the new ones right after.
alter table public.user_settings
  add column chart_default_period text not null default '24'
    check (chart_default_period in ('6', '12', '24', 'day')),
  add column chart_show_extremes boolean not null default true,
  add column range_low_mgdl integer not null default 80
    check (range_low_mgdl between 40 and 300),
  add column range_high_mgdl integer not null default 170
    check (range_high_mgdl between 40 and 300),
  add column low_line_mgdl integer not null default 70
    check (low_line_mgdl between 40 and 300),
  -- The brand of each insulin as text (from the list or typed in "Other"),
  -- already trimmed; null means no brand ("Insulina rápida" / "lenta").
  add column rapid_insulin_name text
    check (
      rapid_insulin_name = btrim(rapid_insulin_name)
      and char_length(rapid_insulin_name) between 1 and 24
    ),
  add column basal_insulin_name text
    check (
      basal_insulin_name = btrim(basal_insulin_name)
      and char_length(basal_insulin_name) between 1 and 24
    ),
  add constraint user_settings_range_order
    check (range_low_mgdl < range_high_mgdl),
  add constraint user_settings_low_line_below_range
    check (low_line_mgdl <= range_low_mgdl);

alter table public.user_settings
  alter column range_low_mgdl set default 70,
  alter column range_high_mgdl set default 180;

-- Privileges: select on user_settings is granted on the whole table, so it
-- already covers the new columns. Update is granted per column, so the new
-- ones are added here. The existing policies ("update own", "select own")
-- already limit both to the user's own row.
grant update (
  chart_default_period,
  chart_show_extremes,
  range_low_mgdl,
  range_high_mgdl,
  low_line_mgdl,
  rapid_insulin_name,
  basal_insulin_name
)
  on table public.user_settings to authenticated;
