import type { ComponentType } from 'react'
import type { GlucoseRange } from '../../lib/glucoseRange.ts'
import type { Settings } from '../../lib/settings.ts'

/**
 * The three dose values users can update (spec §7.3); each sheet of "Dosis"
 * saves only its own (UX-175). The dose threshold is never saved as null.
 * The settings row (Settings) and its schema live in lib/settings.ts.
 */
export type SettingsValues = {
  carb_ratio_g_per_unit: number
  max_dose_warning_units: number
  max_item_grams_warning: number
}

/**
 * How the chart looks (UX-162, UX-163): each one is saved alone, as soon
 * as it is touched (UX-165).
 */
export type ChartSettingsValues = Pick<
  Settings,
  'chart_default_period' | 'chart_show_extremes'
>

/**
 * The user's range (UX-164, UX-176), saved with "Guardar" (UX-165): the
 * band, and the red line always at 70 (it is not a setting).
 */
export type RangeSettingsValues = Pick<
  Settings,
  'range_low_mgdl' | 'range_high_mgdl' | 'low_line_mgdl'
>

/**
 * The brand of each insulin (UX-160): each one is saved alone, as soon as
 * it is chosen (UX-165).
 */
export type InsulinSettingsValues = Pick<
  Settings,
  'rapid_insulin_name' | 'basal_insulin_name'
>

/**
 * The food tables of the meal search (M26): saved as soon as a switch is
 * touched, the whole list.
 */
export type TableSettingsValues = Pick<Settings, 'reference_tables'>

/**
 * What a save sends: only the dose value of the sheet, the column of the
 * chart, of the insulins or of the tables that changed, or the numbers of
 * a range sheet.
 */
export type SettingsUpdate =
  | Partial<SettingsValues>
  | Partial<ChartSettingsValues>
  | Partial<RangeSettingsValues>
  | Partial<InsulinSettingsValues>
  | Partial<TableSettingsValues>

/**
 * The chart of example of "Rango objetivo" (UX-164, UX-176): the chart is
 * of features/meals, so the router gives it to Configuración.
 */
export type RangeSample = ComponentType<{ range: GlucoseRange }>

/**
 * "ahora", "hace 3 min" or "hace más de una hora" for the time of a
 * reading, at `now` (spec §6.9): the text is of features/meals, so the
 * router gives it to "Sensor de glucosa" (UX-200).
 */
export type ReadingAgo = (measuredAt: string, now: number) => string
