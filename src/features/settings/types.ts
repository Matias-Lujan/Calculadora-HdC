import type { Settings } from '../../lib/settings.ts'

/**
 * What the form saves: only the three columns users can update (spec §7.3).
 * The dose threshold is required in the form, so it is never saved as null.
 * The settings row (Settings) and its schema live in lib/settings.ts.
 */
export type SettingsValues = {
  carb_ratio_g_per_unit: number
  max_dose_warning_units: number
  max_item_grams_warning: number
}

/**
 * How the chart looks (UX-142, UX-143): each one is saved alone, as soon
 * as it is touched (UX-145).
 */
export type ChartSettingsValues = Pick<
  Settings,
  'chart_default_period' | 'chart_show_extremes'
>

/**
 * What a save sends: the three of the form together, or only the column of
 * the chart that changed.
 */
export type SettingsUpdate = SettingsValues | Partial<ChartSettingsValues>
