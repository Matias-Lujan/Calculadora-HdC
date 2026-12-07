import type { SettingsValues } from './types.ts'

/**
 * The ratio, written as a phrase of one line with its field in the middle
 * (spec §6.8, UX-71): "1 unidad cada [ 15 ] g de HC" (inside "Para la
 * dosis", UX-146, without a title of its own). The field is named with the
 * whole phrase: the visible start plus RATIO_LABEL_REST, which only screen
 * readers get (the visible "g de HC" after the field is hidden from them).
 */
export const RATIO_PHRASE_START = '1 unidad cada'
export const RATIO_LABEL_REST = 'cuántos gramos de HC'
export const RATIO_PHRASE_END = 'g de HC'

/** The ⓘ of the dose alert (spec §6.8, UX-139). */
export const DOSE_WARNING_INFO =
  'Si escribís más unidades de rápida que esto, la app te lo marca en el momento, debajo del campo. No te frena: es para que lo mires dos veces. La lenta no avisa.'

/** The ⓘ of the grams alert (spec §6.8, UX-139). */
export const GRAMS_WARNING_INFO =
  'Si cargás más gramos que esto de un solo alimento, la app te lo marca en el momento. Sirve para detectar un error de tipeo.'

/**
 * The two alerts, in order (the ratio goes apart), written as one phrase
 * read straight through (UX-139): "Avisar si la rápida pasa de [ 15
 * unidades ] o un alimento de [ 500 g ]". Each has its visible label, the
 * unit written inside the field, the whole name screen readers get (the
 * visible half alone does not say what it is) and its ⓘ.
 */
export const ALERT_FIELDS: {
  name: Exclude<keyof SettingsValues, 'carb_ratio_g_per_unit'>
  label: string
  accessibleName: string
  suffix: string
  info: string
}[] = [
  {
    name: 'max_dose_warning_units',
    label: 'Avisar si la rápida pasa de',
    accessibleName: 'Avisar si la rápida pasa de cuántas unidades',
    suffix: 'unidades',
    info: DOSE_WARNING_INFO,
  },
  {
    name: 'max_item_grams_warning',
    label: 'o un alimento de',
    accessibleName: 'Avisar si un alimento pasa de cuántos gramos',
    suffix: 'g',
    info: GRAMS_WARNING_INFO,
  },
]
