import { formatUserNumber, withUnitsWord } from '../../domain/dose/index.ts'
import type { Settings } from '../../lib/settings.ts'
import type { SettingsValues } from './types.ts'

/** What the dose alert explains, under its field (spec §6.8). */
export const DOSE_WARNING_INFO =
  'Si escribís más unidades de rápida que esto, la app te lo marca en el momento, debajo del campo. No te frena: es para que lo mires dos veces. La lenta no avisa.'

/** What the grams alert explains, under its field (spec §6.8). */
export const GRAMS_WARNING_INFO =
  'Si cargás más gramos que esto de un solo alimento, la app te lo marca en el momento. Sirve para detectar un error de tipeo.'

/**
 * The three values of "Dosis" (spec §6.8, UX-153, UX-154), in order: the
 * rows of the list and the fields of their sheet. Each has its label, the
 * rest of the name screen readers get for the field (the label alone does
 * not say what to type), the unit written inside the field and, for the
 * alerts, the note under it.
 */
export const DOSE_FIELDS: {
  name: keyof SettingsValues
  label: string
  accessibleNameRest: string
  suffix: string
  note: string | null
}[] = [
  {
    name: 'carb_ratio_g_per_unit',
    label: 'Ratio',
    accessibleNameRest: 'gramos de HC por unidad',
    suffix: 'g de HC',
    note: null,
  },
  {
    name: 'max_dose_warning_units',
    label: 'Alerta de dosis',
    accessibleNameRest: 'más de cuántas unidades',
    suffix: 'unidades',
    note: DOSE_WARNING_INFO,
  },
  {
    name: 'max_item_grams_warning',
    label: 'Alerta por alimento',
    accessibleNameRest: 'más de cuántos gramos',
    suffix: 'g',
    note: GRAMS_WARNING_INFO,
  },
]

/** What a row of "Dosis" shows; `missing` goes as "Completar", in warning. */
export type DoseRowValue = { text: string; missing: boolean }

/**
 * The saved values of "Dosis", in words (UX-153): "1 unidad cada 15 g",
 * "más de 15 unidades" ("Completar" while there is none) and "más de 500
 * g". Exact, without rounding, as they are typed (formatUserNumber).
 */
export function doseRowValues(
  saved: Pick<Settings, keyof SettingsValues>,
): Record<keyof SettingsValues, DoseRowValue> {
  const units = saved.max_dose_warning_units
  return {
    carb_ratio_g_per_unit: {
      text: `1 unidad cada ${formatUserNumber(saved.carb_ratio_g_per_unit)} g`,
      missing: false,
    },
    max_dose_warning_units:
      units === null
        ? { text: 'Completar', missing: true }
        : {
            text: `más de ${withUnitsWord(formatUserNumber(units))}`,
            missing: false,
          },
    max_item_grams_warning: {
      text: `más de ${formatUserNumber(saved.max_item_grams_warning)} g`,
      missing: false,
    },
  }
}

/**
 * The two rows of the range in "Gráfico" (UX-154): "80–170 mg/dL", with an
 * en dash and no spaces, and "menos de 70 mg/dL".
 */
export function rangeRowValues(
  saved: Pick<Settings, 'range_low_mgdl' | 'range_high_mgdl' | 'low_line_mgdl'>,
): { range: string; lowLine: string } {
  return {
    range: `${saved.range_low_mgdl}–${saved.range_high_mgdl} mg/dL`,
    lowLine: `menos de ${saved.low_line_mgdl} mg/dL`,
  }
}
