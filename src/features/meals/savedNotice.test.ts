import { describe, expect, it } from 'vitest'
import { CALC_VERSION } from '../../domain/dose/index.ts'
import {
  entrySavedNoticeFromState,
  entrySavedNoticeOf,
  entrySavedNoticeState,
  savedNoticeText,
} from './savedNotice.ts'

// Invented data.

// Monday 16/11/2026, 13:05 in Buenos Aires.
const notice = { eatenAt: '2026-11-16T16:05:00.000Z' }

describe('savedNoticeText', () => {
  it('a meal of today: only "Guardado"', () => {
    // 23:30 of the 16th in Buenos Aires, the last minutes of the day.
    expect(savedNoticeText(notice, new Date('2026-11-17T02:30:00Z'))).toEqual({
      text: 'Guardado',
      otherDay: false,
    })
  })

  it('another day, also yesterday: the weekday and the date', () => {
    // 00:30 of the 17th in Buenos Aires.
    const now = new Date('2026-11-17T03:30:00Z')
    expect(savedNoticeText(notice, now)).toEqual({
      text: 'Guardado el lunes 16/11',
      otherDay: true,
    })
    expect(
      savedNoticeText({ ...notice, eatenAt: '2026-11-20T15:00:00.000Z' }, now),
    ).toEqual({ text: 'Guardado el viernes 20/11', otherDay: true })
  })
})

describe('the notice of "Anotar" (M18)', () => {
  const ids = [
    '00000000-0000-4000-8000-000000000011',
    '00000000-0000-4000-8000-000000000012',
    '00000000-0000-4000-8000-000000000013',
  ]
  const saved = {
    records: [
      {
        meal: {
          carb_ratio_g_per_unit: 15,
          total_carbs_g: 104,
          calculated_dose_units: 6.9333,
          calc_version: CALC_VERSION,
        },
        items: [],
      },
      {
        kind: 'insulin_only' as const,
        applied_dose_units: 7,
        insulin_type: 'rapid' as const,
      },
      {
        kind: 'insulin_only' as const,
        applied_dose_units: 18,
        insulin_type: 'basal' as const,
      },
    ],
    // Monday 16/11/2026, 13:05 in Buenos Aires.
    eatenAt: '2026-11-16T16:05:00.123Z',
    replaces: [],
    clientKey: '00000000-0000-4000-8000-0000000000aa',
  }

  it('keeps each part in order: the meal, the rapid and the basal', () => {
    const notice = entrySavedNoticeOf(saved, { ids, replacedDeleted: null })
    expect(notice.ids).toEqual(ids)
    expect(notice.parts).toEqual([
      { kind: 'counted', totalCarbsG: 104 },
      { kind: 'insulin', insulinType: 'rapid', units: 7 },
      { kind: 'insulin', insulinType: 'basal', units: 18 },
    ])
  })

  it('a meal not counted', () => {
    const notice = entrySavedNoticeOf(
      { ...saved, records: [{ kind: 'unknown_carbs', notes: null }] },
      { ids: ids.slice(0, 1), replacedDeleted: null },
    )
    expect(notice.parts).toEqual([{ kind: 'unknown_carbs' }])
  })

  it('reads a state saved before M24, with the old correction', () => {
    const notice = entrySavedNoticeOf(saved, { ids, replacedDeleted: null })
    const old = {
      savedEntry: {
        ...notice,
        replaced: '00000000-0000-4000-8000-0000000000bb',
        replacedDeleted: false,
      },
    }
    expect(entrySavedNoticeFromState(old)).toEqual(notice)
  })

  it('travels in the navigation state, also after a reload', () => {
    const notice = entrySavedNoticeOf(saved, { ids, replacedDeleted: null })
    const state = JSON.parse(
      JSON.stringify(entrySavedNoticeState(notice)),
    ) as unknown
    expect(entrySavedNoticeFromState(state)).toEqual(notice)
    expect(entrySavedNoticeFromState(null)).toBeNull()
    expect(entrySavedNoticeFromState({ savedMeal: notice })).toBeNull()
    expect(
      entrySavedNoticeFromState({ savedEntry: { ...notice, parts: [] } }),
    ).toBeNull()
  })
})
