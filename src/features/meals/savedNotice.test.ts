import { describe, expect, it } from 'vitest'
import { CALC_VERSION } from '../../domain/dose/index.ts'
import {
  entryDeleteOfReplacedFailed,
  entryNoticePartText,
  entrySavedNoticeFromState,
  entrySavedNoticeOf,
  entrySavedNoticeState,
  entrySavedTitle,
  savedElsewhereText,
} from './savedNotice.ts'

// Invented data.

// Monday 16/11/2026, 13:05 in Buenos Aires.
const notice = { eatenAt: '2026-11-16T16:05:00.000Z' }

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
    replaces: null,
    clientKey: '00000000-0000-4000-8000-0000000000aa',
  }

  it('says each part in order: the meal, the rapid and the basal', () => {
    const notice = entrySavedNoticeOf(saved, { ids, replacedDeleted: null })
    expect(entrySavedTitle(notice)).toBe('Guardado')
    expect(notice.ids).toEqual(ids)
    expect(notice.parts.map((part) => entryNoticePartText(part))).toEqual([
      { before: '104,0 g de HC', strong: '', after: '' },
      { before: 'Insulina rápida ', strong: '7', after: '\u00a0unidades' },
      { before: 'Insulina lenta ', strong: '18', after: '\u00a0unidades' },
    ])
    // With a brand chosen, it replaces the type (#193).
    const names = { rapid_insulin_name: 'Fiasp', basal_insulin_name: null }
    expect(
      notice.parts.map((part) => entryNoticePartText(part, names))[1],
    ).toEqual({ before: 'Fiasp ', strong: '7', after: ' unidades' })
    expect(entryDeleteOfReplacedFailed(notice)).toBe(false)
  })

  it('a meal not counted, and one unit', () => {
    const notice = entrySavedNoticeOf(
      {
        ...saved,
        records: [
          { kind: 'unknown_carbs', notes: null },
          {
            kind: 'insulin_only',
            applied_dose_units: 1,
            insulin_type: 'rapid',
          },
        ],
      },
      { ids: ids.slice(0, 2), replacedDeleted: null },
    )
    expect(notice.parts.map((part) => entryNoticePartText(part))).toEqual([
      { before: 'Comida sin conteo', strong: '', after: '' },
      { before: 'Insulina rápida ', strong: '1', after: '\u00a0unidad' },
    ])
  })

  it('a correction says "Corregido", and warns if the old one stayed', () => {
    const replaces = '00000000-0000-4000-8000-0000000000bb'
    const notice = entrySavedNoticeOf(
      { ...saved, replaces },
      { ids, replacedDeleted: false },
    )
    expect(entrySavedTitle(notice)).toBe('Corregido')
    expect(notice.replaced).toBe(replaces)
    expect(entryDeleteOfReplacedFailed(notice)).toBe(true)
    expect(
      entryDeleteOfReplacedFailed({ ...notice, replacedDeleted: true }),
    ).toBe(false)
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

  it('says where it is when it is not of today', () => {
    const notice = entrySavedNoticeOf(saved, { ids, replacedDeleted: null })
    expect(
      savedElsewhereText(notice, new Date('2026-11-16T20:00:00Z')),
    ).toBeNull()
    expect(savedElsewhereText(notice, new Date('2026-11-18T20:00:00Z'))).toBe(
      'Está en el historial, el lunes 16/11.',
    )
  })
})
