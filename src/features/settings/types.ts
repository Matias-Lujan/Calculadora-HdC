import type { ComponentType } from 'react'
import type { GlucoseRange } from '../../lib/glucoseRange.ts'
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
 * The user's range (UX-144, UX-156): each sheet saves only its own
 * numbers, with "Guardar" (UX-145).
 */
export type RangeSettingsValues = Pick<
  Settings,
  'range_low_mgdl' | 'range_high_mgdl' | 'low_line_mgdl'
>

/**
 * The brand of each insulin (UX-140): each one is saved alone, as soon as
 * it is chosen (UX-145).
 */
export type InsulinSettingsValues = Pick<
  Settings,
  'rapid_insulin_name' | 'basal_insulin_name'
>

/**
 * What a save sends: the three of the form together, only the column of
 * the chart or of the insulins that changed, or the three of the range.
 */
export type SettingsUpdate =
  | SettingsValues
  | Partial<ChartSettingsValues>
  | Partial<RangeSettingsValues>
  | Partial<InsulinSettingsValues>

/**
 * The chart of example of "Rango objetivo" and "Glucosa baja" (UX-144,
 * UX-156): the chart is of
 * features/meals, so the router gives it to Configuración.
 */
export type RangeSample = ComponentType<{ range: GlucoseRange }>
