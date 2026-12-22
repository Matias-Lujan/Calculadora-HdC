import { describe, expect, it } from 'vitest'
import {
  CHART_GAP_MS,
  CHART_HOUR_CLEARANCE,
  CHART_WINDOW_MS,
  HOUR_MS,
  chartBridges,
  chartDescription,
  chartExtremes,
  chartGuides,
  chartHours,
  chartPoints,
  chartSegments,
  chartTime,
  chartTop,
  chartX,
  chartY,
  chartMeals,
  chartWorkouts,
  groupWorkoutButtons,
  workoutAt,
  widenSpan,
  mealMarkName,
  groupMarks,
  MEAL_WINDOW_MS,
  mealChartDescription,
  mealGlucoseSummary,
  mealGlucoseTiming,
  mealWindow,
  missingStretches,
  mealNear,
  monotonePath,
  monotoneY,
  nearestIndex,
  periodWindowMs,
  pickAt,
  savedReachLatest,
  showsDayList,
  withLatest,
  DEFAULT_GLUCOSE_RANGE,
  glucoseRange,
  type ChartPoint,
  type ChartXY,
} from './glucoseChart.ts'

// Invented readings. 15:20 UTC is 12:20 in Argentina.
const NOW = Date.parse('2026-11-27T15:20:00.000Z')
const MINUTE = 60 * 1000
const iso = (time: number) => new Date(time).toISOString()
const point = (minutesAgo: number, mgdl: number): ChartPoint => ({
  time: NOW - minutesAgo * MINUTE,
  mgdl,
})

describe('chartPoints', () => {
  it('keeps only the readings of the window, oldest first', () => {
    const start = NOW - CHART_WINDOW_MS
    const readings = [
      { measured_at: iso(NOW), mgdl: 120 },
      { measured_at: iso(start - 1), mgdl: 90 },
      { measured_at: iso(start), mgdl: 100 },
      { measured_at: iso(NOW + 1), mgdl: 130 },
      { measured_at: iso(NOW - 60 * MINUTE), mgdl: 110 },
    ]
    expect(chartPoints(readings, NOW, CHART_WINDOW_MS)).toEqual([
      { time: start, mgdl: 100 },
      { time: NOW - 60 * MINUTE, mgdl: 110 },
      { time: NOW, mgdl: 120 },
    ])
  })

  it('accepts the offset of PostgREST', () => {
    const readings = [{ measured_at: '2026-11-27T15:00:00+00:00', mgdl: 99 }]
    expect(chartPoints(readings, NOW, CHART_WINDOW_MS)).toEqual([
      { time: Date.parse('2026-11-27T15:00:00Z'), mgdl: 99 },
    ])
  })
})

describe('chartX', () => {
  it('goes from 0 at the start of the window to the width at now', () => {
    expect(chartX(NOW - CHART_WINDOW_MS, NOW, 300, CHART_WINDOW_MS)).toBe(0)
    expect(chartX(NOW, NOW, 300, CHART_WINDOW_MS)).toBe(300)
    expect(chartX(NOW - CHART_WINDOW_MS / 2, NOW, 300, CHART_WINDOW_MS)).toBe(
      150,
    )
  })
})

describe('chartY', () => {
  it('is upside down: the bottom of the scale at the height, the top at 0', () => {
    expect(chartY(40, 300, 200)).toBe(200)
    expect(chartY(300, 300, 200)).toBe(0)
    expect(chartY(170, 300, 200)).toBe(100)
    expect(chartY(180, 300, 200)).toBeLessThan(chartY(70, 300, 200))
  })

  it('a value below the bottom stays on it', () => {
    expect(chartY(20, 300, 200)).toBe(200)
  })
})

describe('chartTop', () => {
  it('is 300 without readings or with all of them lower', () => {
    expect(chartTop([])).toBe(300)
    expect(chartTop([point(5, 299)])).toBe(300)
    expect(chartTop([point(5, 300)])).toBe(300)
  })

  it('a higher reading rounds up to a multiple of 50', () => {
    expect(chartTop([point(5, 310)])).toBe(350)
    expect(chartTop([point(5, 350)])).toBe(350)
    expect(chartTop([point(5, 351), point(10, 100)])).toBe(400)
    expect(chartTop([point(5, 500)])).toBe(500)
  })
})

describe('chartSegments', () => {
  it('without readings, no pieces', () => {
    expect(chartSegments([])).toEqual([])
  })

  it('exactly 30 minutes between readings does not cut the line', () => {
    const points = [point(60, 100), point(30, 110), point(0, 120)]
    expect(chartSegments(points)).toEqual([points])
  })

  it('more than 30 minutes cuts it', () => {
    const a = point(61, 100)
    const b = { time: a.time + CHART_GAP_MS + MINUTE, mgdl: 110 }
    const c = { time: b.time + 15 * MINUTE, mgdl: 120 }
    expect(chartSegments([a, b, c])).toEqual([[a], [b, c]])
  })

  it('one more millisecond than 30 minutes cuts it too', () => {
    const a = point(60, 100)
    const b = { time: a.time + CHART_GAP_MS + 1, mgdl: 110 }
    expect(chartSegments([a, b])).toEqual([[a], [b]])
  })
})

describe('withLatest', () => {
  const saved = [
    { measured_at: iso(NOW - 30 * MINUTE), mgdl: 100 },
    { measured_at: iso(NOW - 15 * MINUTE), mgdl: 110 },
  ]

  it('adds the live reading when it is newer than the last saved one', () => {
    const latest = { measured_at: iso(NOW - 2 * MINUTE), mgdl: 115 }
    expect(withLatest(saved, latest, NOW)).toEqual([...saved, latest])
  })

  it('does not add it when it is the same time or older', () => {
    expect(
      withLatest(
        saved,
        { measured_at: iso(NOW - 15 * MINUTE), mgdl: 111 },
        NOW,
      ),
    ).toEqual(saved)
    expect(
      withLatest(
        saved,
        { measured_at: iso(NOW - 20 * MINUTE), mgdl: 105 },
        NOW,
      ),
    ).toEqual(saved)
  })

  it('adds it without saved readings', () => {
    const latest = { measured_at: iso(NOW - MINUTE), mgdl: 98 }
    expect(withLatest([], latest, NOW)).toEqual([latest])
  })

  it('does not add one outside the window', () => {
    const ahead = { measured_at: iso(NOW + MINUTE), mgdl: 98 }
    expect(withLatest([], ahead, NOW)).toEqual([])
    const old = { measured_at: iso(NOW - CHART_WINDOW_MS - 1), mgdl: 98 }
    expect(withLatest([], old, NOW)).toEqual([])
  })

  it('without a live reading (none, or not loaded), only the saved ones', () => {
    expect(withLatest(saved, null, NOW)).toEqual(saved)
    expect(withLatest(saved, undefined, NOW)).toEqual(saved)
  })

  it('adds it exactly 30 minutes after the last saved one', () => {
    const at = NOW - 15 * MINUTE + CHART_GAP_MS
    const latest = { measured_at: iso(at), mgdl: 120 }
    expect(withLatest(saved, latest, at)).toEqual([...saved, latest])
  })

  it('does not add it while the saved ones do not reach it (M20): no gap up to it', () => {
    const lateSaved = [
      { measured_at: iso(NOW - 3 * 60 * MINUTE), mgdl: 100 },
      { measured_at: iso(NOW - 2 * 60 * MINUTE - 45 * MINUTE), mgdl: 110 },
    ]
    const latest = { measured_at: iso(NOW - MINUTE), mgdl: 140 }
    expect(withLatest(lateSaved, latest, NOW)).toEqual(lateSaved)
    // One millisecond more than 30 minutes is already too far.
    const past = NOW - 15 * MINUTE + CHART_GAP_MS + 1
    const justPast = { measured_at: iso(past), mgdl: 120 }
    expect(withLatest(saved, justPast, past)).toEqual(saved)
  })
})

describe('showsDayList (UX-238, UX-249)', () => {
  const recent = { measured_at: iso(NOW - 10 * MINUTE), mgdl: 110 }
  const old = { measured_at: iso(NOW - CHART_WINDOW_MS - 1), mgdl: 110 }
  const base = {
    saved: [],
    savedFailed: false,
    latest: null,
    notConfigured: false,
  }

  it.each([
    ['without readings', {}, true],
    ['with a saved reading', { saved: [recent] }, false],
    ['with only the one of the sensor', { latest: recent }, false],
    ['with one of the sensor of more than 24 hours', { latest: old }, true],
    ['with saved ones of more than 24 hours', { saved: [old] }, true],
    [
      'without readings, while the sensor has not answered',
      { latest: undefined },
      true,
    ],
    [
      'with a saved reading, while the sensor has not answered',
      { saved: [recent], latest: undefined },
      false,
    ],
    [
      'with saved readings and the sensor disconnected',
      { saved: [recent], latest: undefined, notConfigured: true },
      false,
    ],
    ['while the saved ones load', { saved: undefined }, false],
    [
      'while the saved ones load, without a sensor',
      { saved: undefined, notConfigured: true },
      false,
    ],
    [
      'when the saved ones failed, without a sensor',
      { saved: undefined, savedFailed: true, notConfigured: true },
      true,
    ],
    [
      'when the saved ones failed, with a sensor',
      { saved: undefined, savedFailed: true },
      false,
    ],
  ])('%s', (_name, readings, expected) => {
    expect(showsDayList({ ...base, ...readings }, NOW)).toBe(expected)
  })
})

describe('savedReachLatest', () => {
  const saved = [
    { measured_at: iso(NOW - 45 * MINUTE), mgdl: 100 },
    { measured_at: iso(NOW - 30 * MINUTE), mgdl: 110 },
  ]

  it('reaches a live reading at most 30 minutes after the newest saved one', () => {
    expect(
      savedReachLatest(
        saved,
        { measured_at: iso(NOW - MINUTE), mgdl: 120 },
        NOW,
      ),
    ).toBe(true)
    expect(
      savedReachLatest(saved, { measured_at: iso(NOW), mgdl: 120 }, NOW),
    ).toBe(true)
  })

  it('does not reach one more than 30 minutes after it', () => {
    const later = NOW + 1
    expect(
      savedReachLatest(saved, { measured_at: iso(later), mgdl: 120 }, later),
    ).toBe(false)
  })

  it('without saved readings it never reaches one inside the window', () => {
    expect(
      savedReachLatest([], { measured_at: iso(NOW - MINUTE), mgdl: 120 }, NOW),
    ).toBe(false)
  })

  it('reaches a live reading that is older than or as old as the newest saved one', () => {
    expect(
      savedReachLatest(
        saved,
        { measured_at: iso(NOW - 30 * MINUTE), mgdl: 110 },
        NOW,
      ),
    ).toBe(true)
    expect(
      savedReachLatest(
        saved,
        { measured_at: iso(NOW - 40 * MINUTE), mgdl: 105 },
        NOW,
      ),
    ).toBe(true)
  })

  it('a live reading outside the 24 hours has nothing to reach, nor a missing one', () => {
    const old = { measured_at: iso(NOW - CHART_WINDOW_MS - 1), mgdl: 98 }
    const ahead = { measured_at: iso(NOW + MINUTE), mgdl: 98 }
    expect(savedReachLatest([], old, NOW)).toBe(true)
    expect(savedReachLatest(saved, ahead, NOW)).toBe(true)
    expect(savedReachLatest([], null, NOW)).toBe(true)
    expect(savedReachLatest([], undefined, NOW)).toBe(true)
  })
})

describe('chartMeals', () => {
  const meal = (id: string, eaten_at: string) => ({ id, eaten_at })

  it('keeps the meals inside the window, oldest first, with their time', () => {
    const start = NOW - CHART_WINDOW_MS
    expect(
      chartMeals(
        [
          meal('a', iso(NOW - 60 * MINUTE)),
          meal('b', iso(start - 1)),
          meal('c', iso(start)),
          meal('d', iso(NOW + MINUTE)),
          meal('e', '2026-11-27T15:20:00+00:00'),
        ],
        NOW,
        CHART_WINDOW_MS,
        NOW,
      ).map(({ id, time }) => ({ id, time })),
    ).toEqual([
      { id: 'c', time: start },
      { id: 'a', time: NOW - 60 * MINUTE },
      { id: 'e', time: NOW },
    ])
  })

  it('a window that goes on after now still leaves out the meals after now', () => {
    const end = NOW + 3 * HOUR_MS
    expect(
      chartMeals(
        [meal('a', iso(NOW - MINUTE)), meal('b', iso(NOW + MINUTE))],
        end,
        MEAL_WINDOW_MS,
        NOW,
      ).map(({ id }) => id),
    ).toEqual(['a'])
  })
})

describe('mealMarkName (M17)', () => {
  const at = '2026-11-27T15:20:00+00:00'

  it('a counted meal: its foods in the order they were entered', () => {
    expect(
      mealMarkName({
        kind: 'counted',
        id: 'a',
        eaten_at: at,
        meal_items: [
          { position: 1, food_name: 'Puré de prueba' },
          { position: 0, food_name: 'Milanesa de prueba' },
        ],
      }),
    ).toBe('Milanesa de prueba, Puré de prueba')
  })

  it('insulin alone: its type and the units, without trailing zeros', () => {
    const insulin = (units: number, type: 'rapid' | 'basal' = 'rapid') =>
      mealMarkName({
        kind: 'insulin_only',
        id: 'b',
        eaten_at: at,
        applied_dose_units: units,
        insulin_type: type,
      })
    expect(insulin(4)).toBe('Insulina r\u00e1pida, 4\u00a0unidades')
    expect(insulin(1)).toBe('Insulina r\u00e1pida, 1\u00a0unidad')
    expect(insulin(2.5)).toBe('Insulina r\u00e1pida, 2,5\u00a0unidades')
    expect(insulin(20, 'basal')).toBe('Insulina lenta, 20\u00a0unidades')
  })

  it('a meal not counted: its description, or "Comida sin conteo"', () => {
    expect(
      mealMarkName({
        kind: 'unknown_carbs',
        id: 'c',
        eaten_at: at,
        notes: 'Empanadas de prueba',
      }),
    ).toBe('Empanadas de prueba')
    expect(
      mealMarkName({
        kind: 'unknown_carbs',
        id: 'c',
        eaten_at: at,
        notes: null,
      }),
    ).toBe('Comida sin conteo')
  })
})

describe('chartWorkouts (UX-138)', () => {
  const WIDTH = 240
  const START = NOW - CHART_WINDOW_MS
  const workout = (id: string, from: number, to: number) => ({
    external_id: id,
    started_at: iso(from),
    ended_at: iso(to),
  })
  const spans = (workouts: ReturnType<typeof workout>[]) =>
    chartWorkouts(workouts, NOW, CHART_WINDOW_MS, WIDTH).map(
      ({ workout: { external_id }, from, to }) => ({ external_id, from, to }),
    )

  it('places each workout of the window from its start to its end', () => {
    // 6 hours of 24: a quarter of the width.
    expect(
      spans([workout('a', START + 6 * HOUR_MS, START + 12 * HOUR_MS)]),
    ).toEqual([{ external_id: 'a', from: 60, to: 120 }])
  })

  it('cuts at the edges a workout that started before the window or goes on after it', () => {
    expect(
      spans([
        workout('before', START - HOUR_MS, START + 3 * HOUR_MS),
        workout('after', NOW - 3 * HOUR_MS, NOW + HOUR_MS),
      ]),
    ).toEqual([
      { external_id: 'before', from: 0, to: 30 },
      { external_id: 'after', from: 210, to: 240 },
    ])
  })

  it('leaves out the ones that only touch the window or are outside it', () => {
    expect(
      spans([
        workout('ended-at-start', START - HOUR_MS, START),
        workout('starts-at-end', NOW, NOW + HOUR_MS),
        workout('old', START - 3 * HOUR_MS, START - 2 * HOUR_MS),
      ]),
    ).toEqual([])
  })

  it('keeps two that overlap, both', () => {
    expect(
      spans([
        workout('a', START + 6 * HOUR_MS, START + 9 * HOUR_MS),
        workout('b', START + 8 * HOUR_MS, START + 10 * HOUR_MS),
      ]).map(({ external_id }) => external_id),
    ).toEqual(['a', 'b'])
  })
})

describe('widenSpan', () => {
  it('leaves alone a span wide enough', () => {
    expect(widenSpan({ from: 10, to: 20 }, 6, 100)).toEqual({
      from: 10,
      to: 20,
    })
  })

  it('a narrower one grows around its middle', () => {
    expect(widenSpan({ from: 50, to: 51 }, 6, 100)).toEqual({
      from: 47.5,
      to: 53.5,
    })
    expect(widenSpan({ from: 50, to: 50 }, 3, 100)).toEqual({
      from: 48.5,
      to: 51.5,
    })
  })

  it('without going out of the plot', () => {
    expect(widenSpan({ from: 0, to: 1 }, 6, 100)).toEqual({ from: 0, to: 6 })
    expect(widenSpan({ from: 99, to: 100 }, 6, 100)).toEqual({
      from: 94,
      to: 100,
    })
  })
})

describe('chartHours', () => {
  // A narrow plot, in px (a screen of about 334 px; the chart draws in real
  // px, so any width works).
  const WIDTH = 274
  const AT = (iso: string) => Date.parse(iso)
  const labels = (now: number, windowMs: number) =>
    chartHours(now, windowMs, WIDTH).map((hour) => hour.label)

  it('24 h at 12:20: 18, 00 and 06 in Argentina time; 12 h keeps only its line', () => {
    // 12 h is 20 minutes before now, under 4 units from "ahora".
    expect(chartHours(NOW, CHART_WINDOW_MS, WIDTH)).toEqual([
      { time: AT('2026-11-26T21:00:00Z'), label: '18 h', midnight: false },
      { time: AT('2026-11-27T03:00:00Z'), label: '00 h', midnight: true },
      { time: AT('2026-11-27T09:00:00Z'), label: '06 h', midnight: false },
      { time: AT('2026-11-27T15:00:00Z'), label: null, midnight: false },
    ])
  })

  it('24 h at 22:40: 18 h is written (a fifth of the period cut it before)', () => {
    // 4 h 40 min before now: 274 × 4.67 / 24 ≈ 53 units from the edge.
    expect(labels(AT('2026-11-28T01:40:00Z'), CHART_WINDOW_MS)).toEqual([
      '00 h',
      '06 h',
      '12 h',
      '18 h',
    ])
  })

  it('an hour closer than CHART_HOUR_CLEARANCE to the edge keeps only its line', () => {
    // At 21:56, 18 h is 3 h 56 min before now: about 45 units, where its
    // text would touch "ahora".
    const late = AT('2026-11-28T00:56:00Z')
    expect(labels(late, CHART_WINDOW_MS)).toEqual([
      '00 h',
      '06 h',
      '12 h',
      null,
    ])
    const eighteen = chartHours(late, CHART_WINDOW_MS, WIDTH).at(-1)
    expect(eighteen?.time).toBe(AT('2026-11-27T21:00:00Z'))
    expect(
      WIDTH - chartX(AT('2026-11-27T21:00:00Z'), late, WIDTH, CHART_WINDOW_MS),
    ).toBeLessThan(CHART_HOUR_CLEARANCE)
  })

  it('an hour right at the start is inside; one at now is left for "ahora"', () => {
    const atSix = AT('2026-11-27T09:00:00Z')
    const hours = chartHours(atSix, CHART_WINDOW_MS, WIDTH)
    expect(hours.at(0)).toEqual({
      time: atSix - CHART_WINDOW_MS,
      label: '06 h',
      midnight: false,
    })
    expect(hours.map((hour) => hour.label)).toEqual([
      '06 h',
      '12 h',
      '18 h',
      '00 h',
    ])
  })

  it('3 and 6 h: every hour; 12 h: every 3', () => {
    // 12 h, 20 minutes before now, is about 30 units from the edge in 3 h.
    expect(labels(NOW, 3 * HOUR_MS)).toEqual(['10 h', '11 h', null])
    expect(labels(NOW, 6 * HOUR_MS)).toEqual([
      '07 h',
      '08 h',
      '09 h',
      '10 h',
      '11 h',
      null,
    ])
    expect(labels(NOW, 12 * HOUR_MS)).toEqual(['03 h', '06 h', '09 h', null])
  })

  it('the 5 hours of a meal, without the time of now at the end: every hour, all written', () => {
    // A meal at 13:05 in Argentina: from 12:05 to 17:05.
    const end = AT('2026-11-27T20:05:00Z')
    expect(
      chartHours(end, MEAL_WINDOW_MS, WIDTH, 0).map((hour) => hour.label),
    ).toEqual(['13 h', '14 h', '15 h', '16 h', '17 h'])
    // With the clearance of the chart of the last hours, 17 h would lose it.
    expect(chartHours(end, MEAL_WINDOW_MS, WIDTH).at(-1)?.label).toBeNull()
  })
})

describe('chartPoints with a shorter period', () => {
  it('keeps only the readings of the period', () => {
    const readings = [
      { measured_at: iso(NOW - 4 * HOUR_MS), mgdl: 90 },
      { measured_at: iso(NOW - 3 * HOUR_MS), mgdl: 100 },
      { measured_at: iso(NOW - HOUR_MS), mgdl: 110 },
    ]
    expect(chartPoints(readings, NOW, 3 * HOUR_MS)).toEqual([
      { time: NOW - 3 * HOUR_MS, mgdl: 100 },
      { time: NOW - HOUR_MS, mgdl: 110 },
    ])
  })
})

describe('chartX and chartTime with a shorter period', () => {
  it('the start of 3 h is at 0', () => {
    expect(chartX(NOW - 3 * HOUR_MS, NOW, 300, 3 * HOUR_MS)).toBe(0)
    expect(chartX(NOW - 90 * MINUTE, NOW, 300, 3 * HOUR_MS)).toBe(150)
  })

  it('chartTime goes back from a place to its time', () => {
    expect(chartTime(150, NOW, 300, 3 * HOUR_MS)).toBe(NOW - 90 * MINUTE)
    expect(chartTime(0, NOW, 300, CHART_WINDOW_MS)).toBe(NOW - CHART_WINDOW_MS)
    expect(chartTime(300, NOW, 300, CHART_WINDOW_MS)).toBe(NOW)
  })

  it('a tap out of the drawing stays inside the window', () => {
    expect(chartTime(-20, NOW, 300, 6 * HOUR_MS)).toBe(NOW - 6 * HOUR_MS)
    expect(chartTime(340, NOW, 300, 6 * HOUR_MS)).toBe(NOW)
  })
})

describe('chartY with another bottom', () => {
  it('chartY with its bottom', () => {
    expect(chartY(60, 190, 40, 60)).toBe(40)
    expect(chartY(190, 190, 40, 60)).toBe(0)
    expect(chartY(50, 190, 40, 60)).toBe(40)
  })
})

describe('chartGuides', () => {
  it('from 100 to the top, every 50, without 50', () => {
    expect(chartGuides(300)).toEqual([100, 150, 200, 250, 300])
    expect(chartGuides(350)).toEqual([100, 150, 200, 250, 300, 350])
    expect(chartGuides(400)).toEqual([100, 150, 200, 250, 300, 350, 400])
  })

  it('every 100 in the small chart of Hoy (UX-54)', () => {
    expect(chartGuides(300, 100)).toEqual([100, 200, 300])
    expect(chartGuides(350, 100)).toEqual([100, 200, 300])
    expect(chartGuides(400, 100)).toEqual([100, 200, 300, 400])
  })
})

describe('chartBridges', () => {
  it('only the gaps of more than one hour', () => {
    const a = point(200, 100)
    const b = { time: a.time + HOUR_MS + 1, mgdl: 110 }
    const c = { time: b.time + HOUR_MS, mgdl: 120 }
    const d = { time: c.time + 45 * MINUTE, mgdl: 130 }
    expect(chartBridges([a, b, c, d])).toEqual([{ from: a, to: b }])
  })

  it('without readings or with one, none', () => {
    expect(chartBridges([])).toEqual([])
    expect(chartBridges([point(0, 100)])).toEqual([])
  })
})

describe('nearestIndex and pickAt', () => {
  const points = [point(60, 100), point(45, 110), point(0, 150)]

  it('without readings, nothing', () => {
    expect(nearestIndex([], NOW)).toBeNull()
    expect(pickAt([], NOW)).toBeNull()
  })

  it('a tap right on a reading picks it', () => {
    expect(pickAt(points, NOW - 45 * MINUTE)).toEqual({
      kind: 'reading',
      index: 1,
      point: points[1],
    })
  })

  it('between two readings, the closest; on a tie, the newer', () => {
    expect(nearestIndex(points, NOW - 50 * MINUTE)).toBe(1)
    expect(nearestIndex(points, NOW - 56 * MINUTE)).toBe(0)
    // 22.5 minutes from both.
    expect(nearestIndex(points, NOW - 22.5 * MINUTE)).toBe(2)
  })

  it('exactly 30 minutes from the closest still picks it', () => {
    const apart = [point(120, 100), point(0, 150)]
    expect(pickAt(apart, NOW - 90 * MINUTE)).toMatchObject({
      kind: 'reading',
      index: 0,
    })
  })

  it('in a gap, the two readings at its ends', () => {
    const apart = [point(120, 100), point(0, 150)]
    expect(pickAt(apart, NOW - 60 * MINUTE)).toEqual({
      kind: 'gap',
      before: apart[0],
      after: apart[1],
    })
  })

  it('before the first or after the last reading, one end is missing', () => {
    const one = [point(120, 100)]
    expect(pickAt(one, NOW - 200 * MINUTE)).toEqual({
      kind: 'gap',
      before: null,
      after: one[0],
    })
    expect(pickAt(one, NOW)).toEqual({
      kind: 'gap',
      before: one[0],
      after: null,
    })
  })
})

describe('mealNear', () => {
  const marks = [NOW - 120 * MINUTE, NOW - 100 * MINUTE]

  it('a meal up to 15 minutes before or after', () => {
    expect(mealNear(marks, NOW - 135 * MINUTE)).toBe(marks[0])
    expect(mealNear(marks, NOW - 85 * MINUTE)).toBe(marks[1])
  })

  it('the closest of two', () => {
    expect(mealNear(marks, NOW - 108 * MINUTE)).toBe(marks[1])
    expect(mealNear(marks, NOW - 112 * MINUTE)).toBe(marks[0])
  })

  it('farther than 15 minutes, or without meals, none', () => {
    expect(mealNear(marks, NOW - 136 * MINUTE)).toBeNull()
    expect(mealNear([], NOW)).toBeNull()
  })
})

describe('chartExtremes', () => {
  it('the lowest and the highest', () => {
    const points = [
      point(60, 140),
      point(45, 65),
      point(30, 210),
      point(0, 120),
    ]
    expect(chartExtremes(points)).toEqual({
      lowest: points[1],
      highest: points[2],
    })
  })

  it('on a tie, the newer one', () => {
    const points = [point(60, 80), point(45, 200), point(30, 80), point(0, 200)]
    expect(chartExtremes(points)).toEqual({
      lowest: points[2],
      highest: points[3],
    })
  })

  it('with one reading, all of them equal or none, nothing', () => {
    expect(chartExtremes([])).toBeNull()
    expect(chartExtremes([point(0, 100)])).toBeNull()
    expect(chartExtremes([point(15, 100), point(0, 100)])).toBeNull()
  })
})

describe('groupMarks', () => {
  it('marks far apart stay at their places, one each', () => {
    expect(groupMarks([50, 100, 200], 32, 40, 300)).toEqual([
      { x: 50, members: [0] },
      { x: 100, members: [1] },
      { x: 200, members: [2] },
    ])
  })

  it('exactly 32 px apart do not go together; closer, they do, at their average', () => {
    expect(groupMarks([100, 132], 32, 40, 300)).toEqual([
      { x: 100, members: [0] },
      { x: 132, members: [1] },
    ])
    expect(groupMarks([100, 120], 32, 40, 300)).toEqual([
      { x: 110, members: [0, 1] },
    ])
  })

  it('a chain of close marks ends in one, and a group close to the next takes it too', () => {
    // 100 and 125 make 112.5, 27.5 from 140: then the three go together.
    const [only, ...rest] = groupMarks([100, 125, 140], 32, 40, 300)
    expect(rest).toEqual([])
    expect(only?.members).toEqual([0, 1, 2])
    expect(only?.x).toBeCloseTo(365 / 3)
    // 160 is 47.5 from 112.5: it stays alone.
    expect(
      groupMarks([100, 125, 160], 32, 40, 300).map((group) => group.members),
    ).toEqual([[0, 1], [2]])
  })

  it('they stay between the edges, and two pushed together there are one', () => {
    expect(groupMarks([20], 32, 40, 300)).toEqual([{ x: 40, members: [0] }])
    expect(groupMarks([310], 32, 40, 300)).toEqual([{ x: 300, members: [0] }])
    // 0 and 45 are 45 apart, but at the edge they are 40 and 45.
    expect(groupMarks([0, 45], 32, 40, 300)).toEqual([
      { x: 40, members: [0, 1] },
    ])
  })

  it('a wider mark needs more room and stays further inside (UX-179)', () => {
    // Index 1 alone is wider by 10 on each side: 40 apart is not enough.
    const wide = (members: readonly number[]) => (members.includes(1) ? 10 : 0)
    expect(
      groupMarks([100, 140], 32, 40, 300, wide).map((group) => group.members),
    ).toEqual([[0, 1]])
    expect(groupMarks([100, 142], 32, 40, 300, wide)).toEqual([
      { x: 100, members: [0] },
      { x: 142, members: [1] },
    ])
    expect(groupMarks([0, 310], 32, 40, 300, wide)).toEqual([
      { x: 40, members: [0] },
      { x: 290, members: [1] },
    ])
  })

  it('without meals, nothing', () => {
    expect(groupMarks([], 32, 40, 300)).toEqual([])
  })
})

describe('chartDescription', () => {
  it('says the period, how many readings, the lowest and the highest, and the meals', () => {
    expect(
      chartDescription(
        [point(30, 140), point(15, 95), point(0, 210)],
        2,
        CHART_WINDOW_MS,
      ),
    ).toBe(
      'Glucosa de las últimas 24 horas: 3 lecturas, entre 95 y 210 mg/dL, 2 comidas guardadas.',
    )
    expect(chartDescription([point(0, 100)], 1, 6 * HOUR_MS)).toBe(
      'Glucosa de las últimas 6 horas: 1 lectura, de 100 mg/dL, 1 comida guardada.',
    )
  })

  it('without readings nor meals', () => {
    expect(chartDescription([], 0, 3 * HOUR_MS)).toBe(
      'Glucosa de las últimas 3 horas: sin lecturas, sin comidas guardadas.',
    )
  })
})

/** The cubic pieces of a path: start, two controls and end of each one. */
function cubics(d: string): ChartXY[][] {
  const numbers = (text: string) => text.split(',').map(Number)
  const [move, ...rest] = d.split('C')
  const [sx = NaN, sy = NaN] = numbers((move ?? '').slice(1))
  let start: ChartXY = { x: sx, y: sy }
  return rest.map((piece) => {
    const [ax, ay, bx, by, ex, ey] = numbers(piece)
    const curve = [
      start,
      { x: ax ?? NaN, y: ay ?? NaN },
      { x: bx ?? NaN, y: by ?? NaN },
      { x: ex ?? NaN, y: ey ?? NaN },
    ]
    start = curve[3] ?? start
    return curve
  })
}

/** Where a cubic piece is at t, from 0 to 1. */
function at(curve: ChartXY[], t: number): ChartXY {
  const [p0, p1, p2, p3] = curve as [ChartXY, ChartXY, ChartXY, ChartXY]
  const u = 1 - t
  const mix = (a: number, b: number, c: number, e: number) =>
    u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * e
  return { x: mix(p0.x, p1.x, p2.x, p3.x), y: mix(p0.y, p1.y, p2.y, p3.y) }
}

describe('monotonePath', () => {
  it('is empty without points and only a move with one', () => {
    expect(monotonePath([])).toBe('')
    expect(monotonePath([{ x: 10, y: 20 }])).toBe('M10,20')
  })

  it('is a straight line with two points', () => {
    expect(
      monotonePath([
        { x: 0, y: 100 },
        { x: 30, y: 40 },
      ]),
    ).toBe('M0,100L30,40')
  })

  it('goes through every point, left to right', () => {
    const points = [
      { x: 0, y: 200 },
      { x: 10, y: 150 },
      { x: 20, y: 160 },
      { x: 30, y: 90 },
    ]
    const curves = cubics(monotonePath(points))
    expect(curves).toHaveLength(3)
    curves.forEach((curve, i) => {
      expect(curve[0]).toEqual(points[i])
      expect(curve[3]).toEqual(points[i + 1])
    })
  })

  it('never goes over nor under the readings in a rise, a plateau and a fall', () => {
    // In px: a smaller y is higher. Uneven steps, as the readings come.
    const points = [
      { x: 0, y: 200 },
      { x: 12, y: 180 },
      { x: 20, y: 60 },
      { x: 35, y: 60 },
      { x: 40, y: 62 },
      { x: 55, y: 60 },
      { x: 60, y: 190 },
      { x: 90, y: 200 },
    ]
    const curves = cubics(monotonePath(points))
    expect(curves).toHaveLength(points.length - 1)
    curves.forEach((curve) => {
      const [from, , , to] = curve as [ChartXY, ChartXY, ChartXY, ChartXY]
      const low = Math.min(from.y, to.y)
      const high = Math.max(from.y, to.y)
      for (let step = 0; step <= 50; step++) {
        const point = at(curve, step / 50)
        expect(point.y).toBeGreaterThanOrEqual(low - 1e-9)
        expect(point.y).toBeLessThanOrEqual(high + 1e-9)
        expect(point.x).toBeGreaterThanOrEqual(from.x - 1e-9)
        expect(point.x).toBeLessThanOrEqual(to.x + 1e-9)
      }
    })
    // Flat between two equal readings.
    const plateau = curves[2] as ChartXY[]
    expect(plateau.every((point) => point.y === 60)).toBe(true)
  })

  it('has no NaN with two readings at the same time', () => {
    const d = monotonePath([
      { x: 0, y: 100 },
      { x: 10, y: 80 },
      { x: 10, y: 80 },
      { x: 20, y: 90 },
    ])
    expect(d).not.toContain('NaN')
    expect(d).not.toContain('Infinity')
  })
})

describe('monotoneY', () => {
  // In px: a smaller y is higher. Uneven steps, as the readings come.
  const points = [
    { x: 0, y: 200 },
    { x: 12, y: 180 },
    { x: 20, y: 60 },
    { x: 35, y: 60 },
    { x: 40, y: 62 },
    { x: 55, y: 60 },
    { x: 60, y: 190 },
    { x: 90, y: 200 },
  ]

  it('is null without points and outside the piece', () => {
    expect(monotoneY([], 0)).toBeNull()
    expect(monotoneY(points, -0.5)).toBeNull()
    expect(monotoneY(points, 90.5)).toBeNull()
    expect(monotoneY([{ x: 10, y: 20 }], 11)).toBeNull()
  })

  it('is the reading with one point', () => {
    expect(monotoneY([{ x: 10, y: 20 }], 10)).toBe(20)
  })

  it('matches the readings at their places', () => {
    points.forEach((p) => {
      expect(monotoneY(points, p.x)).toBeCloseTo(p.y, 9)
    })
  })

  it('is on the drawn curve, between the two readings at its sides', () => {
    const curves = cubics(monotonePath(points))
    curves.forEach((curve, i) => {
      const from = points[i] as ChartXY
      const to = points[i + 1] as ChartXY
      for (let step = 0; step <= 20; step++) {
        const drawn = at(curve, step / 20)
        const y = monotoneY(points, drawn.x)
        expect(y).not.toBeNull()
        expect(y).toBeCloseTo(drawn.y, 9)
        expect(y).toBeGreaterThanOrEqual(Math.min(from.y, to.y) - 1e-9)
        expect(y).toBeLessThanOrEqual(Math.max(from.y, to.y) + 1e-9)
      }
    })
  })

  it('is the straight line with two points, never out of it', () => {
    const two = [
      { x: 0, y: 100 },
      { x: 30, y: 40 },
    ]
    expect(monotoneY(two, 15)).toBeCloseTo(70, 9)
    for (let x = 0; x <= 30; x += 0.5) {
      const y = monotoneY(two, x)
      expect(y).toBeGreaterThanOrEqual(40)
      expect(y).toBeLessThanOrEqual(100)
    }
  })

  it('has no NaN with two readings at the same time', () => {
    const y = monotoneY(
      [
        { x: 0, y: 100 },
        { x: 10, y: 80 },
        { x: 10, y: 80 },
        { x: 20, y: 90 },
      ],
      10,
    )
    expect(y).toBe(80)
  })
})

// "Glucosa antes y después" (UX-56): a meal at 13:05 in Argentina.
const MEAL = Date.parse('2026-11-27T16:05:00.000Z')
const afterMeal = (minutesAfterMeal: number, mgdl: number): ChartPoint => ({
  time: MEAL + minutesAfterMeal * MINUTE,
  mgdl,
})

describe('mealWindow and mealGlucoseTiming', () => {
  it('from 1 hour before to 4 hours after', () => {
    expect(mealWindow(MEAL)).toEqual({
      start: MEAL - HOUR_MS,
      end: MEAL + 4 * HOUR_MS,
    })
    expect(MEAL_WINDOW_MS).toBe(5 * HOUR_MS)
  })

  it('future before its time, recent until 4 hours after, complete from then', () => {
    expect(mealGlucoseTiming(MEAL, MEAL - 1)).toBe('future')
    expect(mealGlucoseTiming(MEAL, MEAL)).toBe('recent')
    expect(mealGlucoseTiming(MEAL, MEAL + 4 * HOUR_MS - 1)).toBe('recent')
    expect(mealGlucoseTiming(MEAL, MEAL + 4 * HOUR_MS)).toBe('complete')
    expect(mealGlucoseTiming(MEAL, MEAL + 48 * HOUR_MS)).toBe('complete')
  })
})

describe('mealGlucoseSummary', () => {
  it('the reading at the meal, the highest, and no low over 70', () => {
    expect(
      mealGlucoseSummary(
        [
          afterMeal(-30, 120),
          afterMeal(-3, 112),
          afterMeal(75, 197),
          afterMeal(180, 105),
        ],
        MEAL,
        70,
      ),
    ).toEqual({
      only: null,
      atMeal: afterMeal(-3, 112),
      highest: afterMeal(75, 197),
      low: null,
    })
  })

  it('at the meal: 15 minutes away still counts, 16 does not', () => {
    expect(mealGlucoseSummary([afterMeal(15, 100)], MEAL, 70).atMeal).toEqual(
      afterMeal(15, 100),
    )
    expect(mealGlucoseSummary([afterMeal(-15, 100)], MEAL, 70).atMeal).toEqual(
      afterMeal(-15, 100),
    )
    expect(mealGlucoseSummary([afterMeal(16, 100)], MEAL, 70).atMeal).toBeNull()
  })

  it('at the meal, on a tie, the newer one', () => {
    expect(
      mealGlucoseSummary([afterMeal(-5, 100), afterMeal(5, 110)], MEAL, 70)
        .atMeal,
    ).toEqual(afterMeal(5, 110))
  })

  it('the lowest only under 70 (69 yes, 70 no), and the newer on a tie', () => {
    expect(
      mealGlucoseSummary(
        [afterMeal(0, 100), afterMeal(60, 69), afterMeal(90, 69)],
        MEAL,
        70,
      ).low,
    ).toEqual(afterMeal(90, 69))
    expect(
      mealGlucoseSummary([afterMeal(0, 100), afterMeal(60, 70)], MEAL, 70).low,
    ).toBeNull()
  })

  it('the highest, on a tie, the newer one; with one reading, that one, also as the only one', () => {
    expect(
      mealGlucoseSummary([afterMeal(30, 150), afterMeal(60, 150)], MEAL, 70)
        .highest,
    ).toEqual(afterMeal(60, 150))
    expect(mealGlucoseSummary([afterMeal(30, 62)], MEAL, 70)).toEqual({
      only: afterMeal(30, 62),
      atMeal: null,
      highest: afterMeal(30, 62),
      low: afterMeal(30, 62),
    })
  })

  it('without readings, nothing', () => {
    expect(mealGlucoseSummary([], MEAL, 70)).toEqual({
      only: null,
      atMeal: null,
      highest: null,
      low: null,
    })
  })

  it("the lowest follows the user's red line", () => {
    expect(
      mealGlucoseSummary([afterMeal(0, 100), afterMeal(60, 66)], MEAL, 65).low,
    ).toBeNull()
    expect(
      mealGlucoseSummary([afterMeal(0, 100), afterMeal(60, 64)], MEAL, 65).low,
    ).toEqual(afterMeal(60, 64))
  })
})

describe('missingStretches', () => {
  const { start, end } = mealWindow(MEAL)

  it('a reading every 15 minutes misses nothing', () => {
    const points = Array.from({ length: 21 }, (_, i) =>
      afterMeal(-60 + i * 15, 100),
    )
    expect(missingStretches(points, start, end)).toEqual([])
  })

  it('more than 30 minutes between two readings is a stretch; exactly 30 is not', () => {
    expect(
      missingStretches(
        [
          afterMeal(-60, 100),
          afterMeal(-30, 100),
          afterMeal(65, 100),
          afterMeal(240, 100),
        ],
        start,
        end,
      ),
    ).toEqual([
      { from: MEAL - 30 * MINUTE, to: MEAL + 65 * MINUTE, open: false },
      { from: MEAL + 65 * MINUTE, to: MEAL + 240 * MINUTE, open: false },
    ])
  })

  it('the start and the end of the window count too', () => {
    expect(
      missingStretches([afterMeal(0, 100), afterMeal(15, 100)], start, end),
    ).toEqual([
      { from: start, to: MEAL, open: false },
      { from: MEAL + 15 * MINUTE, to: end, open: false },
    ])
    // 30 minutes from the start, and 30 to the end, are not.
    expect(
      missingStretches(
        [afterMeal(-30, 100), afterMeal(0, 100), afterMeal(210, 100)],
        start,
        end,
      ),
    ).toEqual([{ from: MEAL, to: MEAL + 210 * MINUTE, open: false }])
  })

  it('for a recent meal, up to now', () => {
    const now = MEAL + 90 * MINUTE
    expect(
      missingStretches(
        [
          afterMeal(-60, 100),
          afterMeal(-45, 100),
          afterMeal(-30, 100),
          afterMeal(-15, 100),
          afterMeal(0, 100),
          afterMeal(80, 100),
        ],
        start,
        now,
      ),
    ).toEqual([{ from: MEAL, to: MEAL + 80 * MINUTE, open: false }])
  })

  it('for a recent meal without readings lately, the last one is open', () => {
    const now = MEAL + 150 * MINUTE
    expect(
      missingStretches(
        [afterMeal(-60, 100), afterMeal(-45, 100), afterMeal(-30, 100)],
        start,
        now,
        true,
      ),
    ).toEqual([{ from: MEAL - 30 * MINUTE, to: now, open: true }])
    // Only the one that gets to now: one in the middle is closed.
    expect(
      missingStretches(
        [afterMeal(-60, 100), afterMeal(30, 100), afterMeal(45, 100)],
        start,
        MEAL + 50 * MINUTE,
        true,
      ),
    ).toEqual([
      { from: MEAL - 60 * MINUTE, to: MEAL + 30 * MINUTE, open: false },
    ])
  })

  it('without readings, none: the chart does not show', () => {
    expect(missingStretches([], start, end)).toEqual([])
  })
})

describe('mealChartDescription', () => {
  const { start, end } = mealWindow(MEAL)

  it('the window, how many readings, the lowest and the highest, and at the meal', () => {
    expect(
      mealChartDescription(
        [afterMeal(-30, 98), afterMeal(0, 112), afterMeal(75, 197)],
        start,
        end,
        afterMeal(0, 112),
      ),
    ).toBe(
      'Glucosa de 12:05 a 17:05: 3 lecturas, entre 98 y 197 mg/dL. Al comer, 112.',
    )
  })

  it('one reading, without one at the meal', () => {
    expect(mealChartDescription([afterMeal(60, 140)], start, end, null)).toBe(
      'Glucosa de 12:05 a 17:05: 1 lectura, de 140 mg/dL.',
    )
  })

  it('without readings', () => {
    expect(mealChartDescription([], start, end, null)).toBe(
      'Glucosa de 12:05 a 17:05: sin lecturas.',
    )
  })
})

describe('periodWindowMs', () => {
  it('the hours are the hours', () => {
    expect(periodWindowMs(6, 0)).toBe(6 * HOUR_MS)
    expect(periodWindowMs(24, 0)).toBe(CHART_WINDOW_MS)
  })

  it('the day starts at 00:00 in Argentina', () => {
    // 15:20 in Argentina (UTC−3): 15 h 20 min since midnight.
    expect(periodWindowMs('day', Date.parse('2026-11-27T18:20:00Z'))).toBe(
      15 * HOUR_MS + 20 * 60 * 1000,
    )
    // 23:59 in Argentina is still the same day, though UTC is the next one.
    expect(periodWindowMs('day', Date.parse('2026-11-28T02:59:00Z'))).toBe(
      23 * HOUR_MS + 59 * 60 * 1000,
    )
  })

  it('right at 00:00 it is a minute, never 0', () => {
    expect(periodWindowMs('day', Date.parse('2026-11-27T03:00:00Z'))).toBe(
      60 * 1000,
    )
  })
})

describe('chartDescription of the day', () => {
  it('says today, not the hours', () => {
    expect(chartDescription([], 0, 5.5 * HOUR_MS, true)).toBe(
      'Glucosa de hoy: sin lecturas, sin comidas guardadas.',
    )
  })
})

describe('glucoseRange', () => {
  it('takes the band of the settings, or the old one while they load; the red line is always 70', () => {
    expect(glucoseRange(undefined)).toEqual({ low: 80, high: 170, lowLine: 70 })
    expect(glucoseRange(undefined)).toBe(DEFAULT_GLUCOSE_RANGE)
    expect(
      glucoseRange({
        range_low_mgdl: 70,
        range_high_mgdl: 180,
      }),
    ).toEqual({ low: 70, high: 180, lowLine: 70 })
  })
})

describe('groupWorkoutButtons (UX-139)', () => {
  it('gives each ribbon a button at least 44 px wide, centered on it', () => {
    expect(
      groupWorkoutButtons(
        [
          { from: 100, to: 110 },
          { from: 200, to: 300 },
        ],
        44,
        400,
      ),
    ).toEqual([
      { left: 83, width: 44, members: [0] },
      { left: 200, width: 100, members: [1] },
    ])
  })

  it('groups two short ribbons less than 44 px apart, in order of start', () => {
    expect(
      groupWorkoutButtons(
        [
          { from: 140, to: 146 },
          { from: 100, to: 106 },
        ],
        44,
        400,
      ),
    ).toEqual([{ left: 81, width: 84, members: [1, 0] }])
    // Exactly 44 px apart: the areas only touch at an edge, two buttons.
    expect(
      groupWorkoutButtons(
        [
          { from: 100, to: 106 },
          { from: 144, to: 150 },
        ],
        44,
        400,
      ).map((button) => button.members),
    ).toEqual([[0], [1]])
  })

  it('groups overlapping ribbons, also a long one over a short one', () => {
    expect(
      groupWorkoutButtons(
        [
          { from: 100, to: 200 },
          { from: 150, to: 156 },
          { from: 190, to: 260 },
        ],
        44,
        400,
      ),
    ).toEqual([{ left: 100, width: 160, members: [0, 1, 2] }])
  })

  it('keeps every button inside the plot', () => {
    expect(
      groupWorkoutButtons(
        [
          { from: 0, to: 3 },
          { from: 397, to: 400 },
        ],
        44,
        400,
      ),
    ).toEqual([
      { left: 0, width: 44, members: [0] },
      { left: 356, width: 44, members: [1] },
    ])
    expect(groupWorkoutButtons([], 44, 400)).toEqual([])
  })
})

describe('workoutAt (UX-140)', () => {
  const workout = (id: string, from: number, to: number) => ({
    id,
    started_at: iso(NOW - from * MINUTE),
    ended_at: iso(NOW - to * MINUTE),
  })
  const run = workout('run', 60, 20)

  it('finds the workout that holds the time, its start and end included', () => {
    expect(workoutAt([run], NOW - 40 * MINUTE)?.id).toBe('run')
    expect(workoutAt([run], NOW - 60 * MINUTE)?.id).toBe('run')
    expect(workoutAt([run], NOW - 20 * MINUTE)?.id).toBe('run')
  })

  it('is null outside every workout and without workouts', () => {
    expect(workoutAt([run], NOW - 61 * MINUTE)).toBeNull()
    expect(workoutAt([run], NOW - 19 * MINUTE)).toBeNull()
    expect(workoutAt([], NOW)).toBeNull()
  })

  it('of two that overlap, takes the one that started last', () => {
    const walk = workout('walk', 30, 10)
    expect(workoutAt([walk, run], NOW - 25 * MINUTE)?.id).toBe('walk')
    expect(workoutAt([run, walk], NOW - 25 * MINUTE)?.id).toBe('walk')
  })
})

describe('chartDescription with workouts (UX-140)', () => {
  it('adds how many workouts, only if there is any', () => {
    expect(chartDescription([point(0, 100)], 1, 6 * HOUR_MS, false, 1)).toBe(
      'Glucosa de las últimas 6 horas: 1 lectura, de 100 mg/dL, 1 comida guardada, 1 ejercicio.',
    )
    expect(chartDescription([], 0, 6 * HOUR_MS, false, 2)).toBe(
      'Glucosa de las últimas 6 horas: sin lecturas, sin comidas guardadas, 2 ejercicios.',
    )
    expect(chartDescription([], 0, 6 * HOUR_MS, false, 0)).toBe(
      'Glucosa de las últimas 6 horas: sin lecturas, sin comidas guardadas.',
    )
  })
})
