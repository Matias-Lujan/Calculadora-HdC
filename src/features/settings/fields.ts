import { formatUserNumber, withUnitsWord } from '../../domain/dose/index.ts'
import {
  REFERENCE_TABLES,
  isReferenceTable,
  type ReferenceTable,
} from '../../lib/referenceTables.ts'
import type { Settings } from '../../lib/settings.ts'
import type { SettingsValues } from './types.ts'

/** What the dose alert explains, under its field (spec §6.8, UX-175). */
export const DOSE_WARNING_INFO =
  'Si anotás más rápida que esto, la app te lo marca debajo del campo. No te frena. La lenta no avisa.'

/** What the grams alert explains, under its field (spec §6.8, UX-175). */
export const GRAMS_WARNING_INFO =
  'Si anotás más gramos de un alimento que esto, la app te lo marca debajo del campo. No te frena.'

/** One of the three values of "Dosis": its row and its sheet. */
export type DoseField = {
  name: keyof SettingsValues
  /** The label of the row and the title of its sheet. */
  label: string
  /** The label of the field, left of it in the sheet. */
  fieldLabel: string
  /** The rest of the name screen readers get, when the label is not enough. */
  accessibleNameRest: string | null
  /** The unit written inside the field. */
  suffix: string
  /** Under the field, for the alerts: what it does. */
  note: string | null
}

/**
 * The three values of "Dosis" (spec §6.8, UX-173 to UX-175), in order: the
 * rows of the list, each opening its own sheet with its one field.
 */
export const DOSE_FIELDS: DoseField[] = [
  {
    name: 'carb_ratio_g_per_unit',
    label: 'Ratio',
    fieldLabel: 'Gramos de HC por unidad',
    accessibleNameRest: null,
    suffix: 'g',
    note: null,
  },
  {
    name: 'max_dose_warning_units',
    label: 'Alerta de dosis',
    fieldLabel: 'Avisar con más de',
    accessibleNameRest: 'cuántas unidades',
    suffix: 'unidades',
    note: DOSE_WARNING_INFO,
  },
  {
    name: 'max_item_grams_warning',
    label: 'Alerta por alimento',
    fieldLabel: 'Avisar con más de',
    accessibleNameRest: 'cuántos gramos',
    suffix: 'g',
    note: GRAMS_WARNING_INFO,
  },
]

/** What a row of "Dosis" shows; `missing` goes as "Completar", in warning. */
export type DoseRowValue = { text: string; missing: boolean }

/**
 * The saved values of "Dosis", in words (UX-173): "1 unidad cada 15 g de HC",
 * "más de 15 unidades" ("Completar" while there is none) and "más de 500
 * g". Exact, without rounding, as they are typed (formatUserNumber).
 */
export function doseRowValues(
  saved: Pick<Settings, keyof SettingsValues>,
): Record<keyof SettingsValues, DoseRowValue> {
  const units = saved.max_dose_warning_units
  return {
    carb_ratio_g_per_unit: {
      text: `1 unidad cada ${formatUserNumber(saved.carb_ratio_g_per_unit)} g de HC`,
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
 * The row of the range in "Gráfico" (UX-174): "80–170 mg/dL", with an en
 * dash and no spaces.
 */
export function rangeRowValue(
  saved: Pick<Settings, 'range_low_mgdl' | 'range_high_mgdl'>,
): string {
  return `${saved.range_low_mgdl}–${saved.range_high_mgdl} mg/dL`
}

/**
 * The tables on after touching the switch of `id` (M26): it turns on if it
 * was off and off if it was on. The known tables go in the order of
 * REFERENCE_TABLES, without repeats; tables this version does not know are
 * kept as they were (a newer version may have turned them on, decisiones
 * #217). It can give none.
 */
export function toggledTables(
  current: readonly string[],
  id: ReferenceTable,
): string[] {
  const wasOn = current.includes(id)
  const unknown = [...new Set(current.filter((t) => !isReferenceTable(t)))]
  const known = REFERENCE_TABLES.filter((table) =>
    table === id ? !wasOn : current.includes(table),
  )
  return [...known, ...unknown]
}
