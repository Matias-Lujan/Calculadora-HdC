import { describe, expect, it } from 'vitest'
import {
  DOSE_FIELDS,
  DOSE_WARNING_INFO,
  GRAMS_WARNING_INFO,
  doseRowValues,
  rangeRowValue,
  toggledTables,
} from './fields.ts'
import type { SettingsValues } from './types.ts'

const saved = {
  carb_ratio_g_per_unit: 15,
  max_dose_warning_units: 15,
  max_item_grams_warning: 500,
}

describe('the settings fields', () => {
  it('the three values of "Dosis", each once and in order', () => {
    const fields: Record<keyof SettingsValues, true> = {
      carb_ratio_g_per_unit: true,
      max_dose_warning_units: true,
      max_item_grams_warning: true,
    }
    expect(DOSE_FIELDS.map((field) => field.name)).toEqual(Object.keys(fields))
    expect(DOSE_FIELDS.map((field) => field.label)).toEqual([
      'Ratio',
      'Alerta de dosis',
      'Alerta por alimento',
    ])
  })

  it('units are written out, never "U"', () => {
    for (const { label, fieldLabel, suffix } of DOSE_FIELDS) {
      expect(label).not.toMatch(/\bU\b/)
      expect(fieldLabel).not.toMatch(/\bU\b/)
      expect(suffix).not.toMatch(/\bU\b/)
    }
  })

  it('a field whose label says "más de" tells screen readers how much of what', () => {
    for (const { fieldLabel, accessibleNameRest } of DOSE_FIELDS) {
      if (fieldLabel.endsWith('más de')) {
        expect(accessibleNameRest).toMatch(/^cuánt/)
      }
    }
  })

  it('each alert explains itself under its field, without asking to confirm', () => {
    expect(DOSE_FIELDS.map((field) => field.note)).toEqual([
      null,
      DOSE_WARNING_INFO,
      GRAMS_WARNING_INFO,
    ])
    for (const info of [DOSE_WARNING_INFO, GRAMS_WARNING_INFO]) {
      expect(info).not.toMatch(/confirm/)
    }
  })
})

describe('doseRowValues', () => {
  it('says the saved values in words', () => {
    expect(doseRowValues(saved)).toEqual({
      carb_ratio_g_per_unit: {
        text: '1 unidad cada 15 g de HC',
        missing: false,
      },
      max_dose_warning_units: {
        text: 'más de 15 unidades',
        missing: false,
      },
      max_item_grams_warning: { text: 'más de 500 g', missing: false },
    })
  })

  it('without a dose alert, asks to complete it', () => {
    expect(
      doseRowValues({ ...saved, max_dose_warning_units: null })
        .max_dose_warning_units,
    ).toEqual({ text: 'Completar', missing: true })
  })

  it('exact, with a decimal comma, and "unidad" for 1', () => {
    const values = doseRowValues({
      carb_ratio_g_per_unit: 12.5,
      max_dose_warning_units: 1,
      max_item_grams_warning: 0.25,
    })
    expect(values.carb_ratio_g_per_unit.text).toBe('1 unidad cada 12,5 g de HC')
    expect(values.max_dose_warning_units.text).toBe('más de 1 unidad')
    expect(values.max_item_grams_warning.text).toBe('más de 0,25 g')
  })
})

describe('rangeRowValue', () => {
  it('the range with an en dash and no spaces', () => {
    expect(rangeRowValue({ range_low_mgdl: 80, range_high_mgdl: 170 })).toBe(
      '80–170 mg/dL',
    )
  })
})

describe('toggledTables', () => {
  it('turns a table on, in the order of the tables', () => {
    expect(toggledTables(['ciqual'], 'usda_fdc')).toEqual([
      'usda_fdc',
      'ciqual',
    ])
  })

  it('turns a table off', () => {
    expect(toggledTables(['usda_fdc', 'ciqual'], 'usda_fdc')).toEqual([
      'ciqual',
    ])
  })

  it('turning off the last one gives none', () => {
    expect(toggledTables(['ciqual'], 'ciqual')).toEqual([])
  })

  it('with the four tables, keeps their order (M28)', () => {
    expect(toggledTables(['cofid', 'usda_fdc'], 'ciqual')).toEqual([
      'usda_fdc',
      'ciqual',
      'cofid',
    ])
    expect(
      toggledTables(['cofid', 'ciqual', 'usda_fdc'], 'usda_fndds'),
    ).toEqual(['usda_fdc', 'usda_fndds', 'ciqual', 'cofid'])
    expect(
      toggledTables(
        ['usda_fdc', 'usda_fndds', 'ciqual', 'cofid'],
        'usda_fndds',
      ),
    ).toEqual(['usda_fdc', 'ciqual', 'cofid'])
  })

  it('drops repeats and keeps the tables it does not know', () => {
    expect(
      toggledTables(['ciqual', 'other_table', 'ciqual'], 'usda_fdc'),
    ).toEqual(['usda_fdc', 'ciqual', 'other_table'])
    expect(
      toggledTables(['usda_fdc', 'usda_fdc', 'x', 'x'], 'usda_fdc'),
    ).toEqual(['x'])
  })
})
