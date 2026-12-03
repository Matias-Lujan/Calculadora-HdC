import { describe, expect, it } from 'vitest'
import {
  deleteOfReplacedFailed,
  otherSavedText,
  savedElsewhereText,
  savedNoticeOf,
  savedNoticeFromState,
  savedNoticeState,
  type SavedNotice,
} from './savedNotice.ts'

// Invented data.

const notice: SavedNotice = {
  kind: 'counted',
  id: '00000000-0000-4000-8000-000000000001',
  // Monday 16/11/2026, 13:05 in Buenos Aires.
  eatenAt: '2026-11-16T16:05:00.000Z',
  totalCarbsG: 128.25,
  appliedDoseUnits: 8.55,
  replaced: null,
  replacedDeleted: null,
}

describe('the notice in the navigation state (UX-59)', () => {
  it('is read back as it was, also after a reload', () => {
    const state = JSON.parse(
      JSON.stringify(savedNoticeState(notice)),
    ) as unknown
    expect(savedNoticeFromState(state)).toEqual(notice)
    const corrected = {
      ...notice,
      replaced: '00000000-0000-4000-8000-000000000002',
      replacedDeleted: false,
    }
    expect(savedNoticeFromState(savedNoticeState(corrected))).toEqual(corrected)
  })

  it('a notice of before the other kinds is of a counted meal', () => {
    const { kind: _, ...old } = notice
    expect(savedNoticeFromState({ savedMeal: old })).toEqual(notice)
  })

  it('reads back the other kinds (M17)', () => {
    const others: SavedNotice[] = [
      {
        kind: 'insulin_only',
        id: 'a',
        eatenAt: notice.eatenAt,
        appliedDoseUnits: 4,
        insulinType: 'basal',
      },
      {
        kind: 'unknown_carbs',
        id: 'b',
        eatenAt: notice.eatenAt,
        appliedDoseUnits: null,
      },
      {
        kind: 'unknown_carbs',
        id: 'c',
        eatenAt: notice.eatenAt,
        appliedDoseUnits: 0,
      },
    ]
    for (const other of others) {
      const state = JSON.parse(
        JSON.stringify(savedNoticeState(other)),
      ) as unknown
      expect(savedNoticeFromState(state)).toEqual(other)
    }
    expect(
      savedNoticeFromState({
        savedMeal: {
          kind: 'insulin_only',
          id: 'a',
          eatenAt: notice.eatenAt,
          appliedDoseUnits: 0,
        },
      }),
    ).toBeNull()
    expect(
      savedNoticeFromState({
        savedMeal: {
          kind: 'other',
          id: 'a',
          eatenAt: notice.eatenAt,
          appliedDoseUnits: 1,
        },
      }),
    ).toBeNull()
  })

  it('anything else is not one', () => {
    for (const state of [
      null,
      undefined,
      { fromHistory: true },
      { savedMeal: null },
      { savedMeal: { ...notice, eatenAt: 'hoy' } },
      { savedMeal: { ...notice, totalCarbsG: -1 } },
      { savedMeal: { ...notice, appliedDoseUnits: '8,55' } },
      { savedMeal: { ...notice, replacedDeleted: undefined } },
    ]) {
      expect(savedNoticeFromState(state)).toBeNull()
    }
  })
})

describe('savedNoticeOf', () => {
  const result = { id: 'saved', replacedDeleted: null }

  it('a counted meal: its total, its dose and what it corrected', () => {
    expect(
      savedNoticeOf(
        {
          record: {
            meal: {
              eaten_at: notice.eatenAt,
              carb_ratio_g_per_unit: 10,
              total_carbs_g: 128.25,
              calculated_dose_units: 12.825,
              applied_dose_units: 8.55,
              calc_version: 'test',
            },
            items: [],
          },
          replaces: 'old',
          clientKey: 'k',
        },
        { id: 'saved', replacedDeleted: true },
      ),
    ).toEqual({
      ...notice,
      id: 'saved',
      replaced: 'old',
      replacedDeleted: true,
    })
  })

  it('insulin alone and a meal not counted: the dose and the time', () => {
    expect(
      savedNoticeOf(
        {
          record: {
            kind: 'insulin_only',
            eaten_at: notice.eatenAt,
            applied_dose_units: 4,
            insulin_type: 'basal',
          },
          replaces: null,
          clientKey: 'k',
        },
        result,
      ),
    ).toEqual({
      kind: 'insulin_only',
      id: 'saved',
      eatenAt: notice.eatenAt,
      appliedDoseUnits: 4,
      insulinType: 'basal',
    })
    expect(
      savedNoticeOf(
        {
          record: {
            kind: 'unknown_carbs',
            eaten_at: notice.eatenAt,
            applied_dose_units: null,
            notes: 'Empanadas de prueba',
          },
          replaces: null,
          clientKey: 'k',
        },
        result,
      ),
    ).toEqual({
      kind: 'unknown_carbs',
      id: 'saved',
      eatenAt: notice.eatenAt,
      appliedDoseUnits: null,
    })
  })
})

describe('otherSavedText', () => {
  const base = { id: 'a', eatenAt: notice.eatenAt }

  it('insulin alone: the units, without trailing zeros', () => {
    expect(
      otherSavedText({
        ...base,
        kind: 'insulin_only',
        appliedDoseUnits: 4,
        insulinType: 'rapid',
      }),
    ).toBe('Guardado · Insulina rápida · 4\u00a0unidades')
    expect(
      otherSavedText({
        ...base,
        kind: 'insulin_only',
        appliedDoseUnits: 1,
        insulinType: 'rapid',
      }),
    ).toBe('Guardado · Insulina rápida · 1\u00a0unidad')
    expect(
      otherSavedText({
        ...base,
        kind: 'insulin_only',
        appliedDoseUnits: 2.5,
        insulinType: 'rapid',
      }),
    ).toBe('Guardado · Insulina rápida · 2,5\u00a0unidades')
  })

  it('basal insulin alone (M18)', () => {
    expect(
      otherSavedText({
        ...base,
        kind: 'insulin_only',
        appliedDoseUnits: 20,
        insulinType: 'basal',
      }),
    ).toBe('Guardado · Insulina lenta · 20 unidades')
  })

  it('a notice of insulin alone from before M18 reads back as rapid', () => {
    const old = {
      kind: 'insulin_only',
      id: 'a',
      eatenAt: notice.eatenAt,
      appliedDoseUnits: 4,
    }
    expect(savedNoticeFromState({ savedMeal: old })).toEqual({
      ...old,
      insulinType: 'rapid',
    })
    expect(
      savedNoticeFromState({ savedMeal: { ...old, insulinType: 'other' } }),
    ).toBeNull()
  })

  it('a meal not counted, with or without a dose (0 is a dose)', () => {
    expect(
      otherSavedText({
        ...base,
        kind: 'unknown_carbs',
        appliedDoseUnits: null,
      }),
    ).toBe('Guardado · Comida sin conteo')
    expect(
      otherSavedText({ ...base, kind: 'unknown_carbs', appliedDoseUnits: 4 }),
    ).toBe('Guardado · Comida sin conteo · 4\u00a0unidades')
    expect(
      otherSavedText({ ...base, kind: 'unknown_carbs', appliedDoseUnits: 0 }),
    ).toBe('Guardado · Comida sin conteo · 0\u00a0unidades')
  })
})

describe('deleteOfReplacedFailed', () => {
  it('only a correction whose corrected meal was not deleted', () => {
    expect(deleteOfReplacedFailed(notice)).toBe(false)
    const correction = { ...notice, replaced: 'x' }
    expect(
      deleteOfReplacedFailed({ ...correction, replacedDeleted: true }),
    ).toBe(false)
    expect(
      deleteOfReplacedFailed({ ...correction, replacedDeleted: false }),
    ).toBe(true)
  })
})

describe('savedElsewhereText', () => {
  it('a meal of today is in "Comidas de hoy": nothing', () => {
    expect(
      savedElsewhereText(notice, new Date('2026-11-17T02:30:00Z')),
    ).toBeNull()
  })

  it('another day: where it is in the history', () => {
    // 00:30 of the 17th in Buenos Aires.
    const now = new Date('2026-11-17T03:30:00Z')
    expect(savedElsewhereText(notice, now)).toBe(
      'Está en el historial, el lunes 16/11.',
    )
    expect(
      savedElsewhereText(
        { ...notice, eatenAt: '2026-11-20T15:00:00.000Z' },
        now,
      ),
    ).toBe('Está en el historial, el viernes 20/11.')
  })
})
