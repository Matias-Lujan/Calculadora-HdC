import { describe, expect, it } from 'vitest'
import {
  ALERT_FIELDS,
  DOSE_WARNING_INFO,
  GRAMS_WARNING_INFO,
  RATIO_LABEL_REST,
  RATIO_PHRASE_END,
  RATIO_PHRASE_START,
} from './fields.ts'
import type { SettingsValues } from './types.ts'

describe('the settings fields', () => {
  it('the ratio goes apart, then the two alerts, each once and in order', () => {
    const alerts: Record<
      Exclude<keyof SettingsValues, 'carb_ratio_g_per_unit'>,
      true
    > = {
      max_dose_warning_units: true,
      max_item_grams_warning: true,
    }
    expect(ALERT_FIELDS.map((field) => field.name)).toEqual(Object.keys(alerts))
  })

  it('the alerts read as one phrase, with the unit in the field and without "U"', () => {
    expect(
      ALERT_FIELDS.map(({ label, suffix }) => `${label} [ ] ${suffix}`).join(
        ' ',
      ),
    ).toBe('Avisar si la rápida pasa de [ ] unidades o un alimento de [ ] g')
    for (const { label, suffix } of ALERT_FIELDS) {
      expect(label).not.toMatch(/\bU\b/)
      expect(suffix).not.toMatch(/\bU\b/)
    }
  })

  it('screen readers get the whole name of each alert, not only its half', () => {
    expect(ALERT_FIELDS.map((field) => field.accessibleName)).toEqual([
      'Avisar si la rápida pasa de cuántas unidades',
      'Avisar si un alimento pasa de cuántos gramos',
    ])
  })

  it('each alert has its own ⓘ', () => {
    expect(ALERT_FIELDS.map((field) => field.info)).toEqual([
      DOSE_WARNING_INFO,
      GRAMS_WARNING_INFO,
    ])
    expect(DOSE_WARNING_INFO).not.toBe(GRAMS_WARNING_INFO)
  })

  it('the ⓘ of the alerts say they mark it right away, without asking to confirm', () => {
    expect(DOSE_WARNING_INFO).toBe(
      'Si escribís más unidades de rápida que esto, la app te lo marca en el momento, debajo del campo. No te frena: es para que lo mires dos veces. La lenta no avisa.',
    )
    expect(GRAMS_WARNING_INFO).toBe(
      'Si cargás más gramos que esto de un solo alimento, la app te lo marca en el momento. Sirve para detectar un error de tipeo.',
    )
    for (const info of [DOSE_WARNING_INFO, GRAMS_WARNING_INFO]) {
      expect(info).not.toMatch(/confirm/)
    }
  })

  it('the ratio is a phrase, and its field is named with all of it', () => {
    expect(`${RATIO_PHRASE_START} [ 15 ] ${RATIO_PHRASE_END}`).toBe(
      '1 unidad cada [ 15 ] g de HC',
    )
    // The accessible name starts with the visible text (WCAG 2.5.3).
    expect(`${RATIO_PHRASE_START} ${RATIO_LABEL_REST}`).toBe(
      '1 unidad cada cuántos gramos de HC',
    )
  })
})
