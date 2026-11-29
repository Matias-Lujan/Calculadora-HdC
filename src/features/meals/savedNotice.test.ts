import { describe, expect, it } from 'vitest'
import {
  deleteOfReplacedFailed,
  savedElsewhereText,
  savedNoticeFromState,
  savedNoticeState,
  type SavedNotice,
} from './savedNotice.ts'

// Invented data.

const notice: SavedNotice = {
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
