import type { SettingsValues } from './types.ts'

/**
 * The ratio, written as a phrase of one line with its field in the middle
 * (spec §6.8, UX-71): "1 unidad cada [ 15 ] g de HC" (the card is "Tu
 * ratio"). The field is named with the whole phrase: the visible start
 * plus RATIO_LABEL_REST, which only screen readers get (the visible "g de
 * HC" after the field is hidden from them).
 */
export const RATIO_PHRASE_START = '1 unidad cada'
export const RATIO_LABEL_REST = 'cuántos gramos de HC'
export const RATIO_PHRASE_END = 'g de HC'

/** The ⓘ of the dose alert (spec §6.8). */
export const DOSE_WARNING_INFO =
  'Si la dosis calculada da más que esto, la app te avisa en el momento y te pide que confirmes antes de guardar la comida.'

/** The ⓘ of the grams alert (spec §6.8). */
export const GRAMS_WARNING_INFO =
  'Si cargás más gramos que esto de un solo alimento, la app te avisa en el momento y te pide que confirmes antes de guardar. Sirve para detectar un error de tipeo.'

/**
 * The two alerts, in order (the ratio goes apart), with their label (the
 * card is "Alertas"), the unit written inside the field (UX-71; screen
 * readers get it after the label) and their ⓘ.
 */
export const ALERT_FIELDS: {
  name: Exclude<keyof SettingsValues, 'carb_ratio_g_per_unit'>
  label: string
  suffix: string
  info: string
}[] = [
  {
    name: 'max_dose_warning_units',
    label: 'Dosis máxima',
    suffix: 'unidades',
    info: DOSE_WARNING_INFO,
  },
  {
    name: 'max_item_grams_warning',
    label: 'Gramos por alimento',
    suffix: 'g',
    info: GRAMS_WARNING_INFO,
  },
]
