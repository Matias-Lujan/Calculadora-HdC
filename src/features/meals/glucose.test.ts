import { describe, expect, it } from 'vitest'
import {
  GLUCOSE_STALE_MINUTES,
  glucoseAgoSpoken,
  glucoseAgoText,
  glucoseLevel,
  glucoseLevelText,
  glucoseHeaderLabel,
  glucoseHeaderParts,
  headerLevel,
  glucoseRetryText,
  isStaleReading,
  mealGlucoseCompletesText,
  mealGroupLabel,
  mealMarkLabel,
  mealMarkText,
  mealWorkoutsText,
  missingReadingsText,
  minutesSince,
  trendLabel,
  workoutMarkLabel,
  workoutSpanText,
} from './glucose.ts'
import { DEFAULT_GLUCOSE_RANGE, type GlucoseRange } from './glucoseChart.ts'

const RANGE = DEFAULT_GLUCOSE_RANGE

const MEASURED = '2026-11-27T15:00:00.000Z'
const AT = Date.parse(MEASURED)

describe('minutesSince', () => {
  it.each([
    [0, 0],
    [59_999, 0],
    [60_000, 1],
    [5 * 60_000 + 30_000, 5],
    [90 * 60_000, 90],
  ])('%i ms después son %i min (piso)', (ms, minutes) => {
    expect(minutesSince(MEASURED, AT + ms)).toBe(minutes)
  })

  it('nunca es negativo (un reloj atrasado da 0)', () => {
    expect(minutesSince(MEASURED, AT - 5 * 60_000)).toBe(0)
  })

  it('una fecha rota da 0', () => {
    expect(minutesSince('no es fecha', AT)).toBe(0)
  })
})

describe('glucoseAgoText', () => {
  it.each([
    [0, 'ahora'],
    [1, 'hace 1 min'],
    [15, 'hace 15 min'],
    [59, 'hace 59 min'],
    [60, 'hace más de una hora'],
    [600, 'hace más de una hora'],
  ])('%i min dice %j', (minutes, text) => {
    expect(glucoseAgoText(minutes)).toBe(text)
  })
})

describe('glucoseLevel', () => {
  it('cambia en cada borde (80 a 170, línea roja en 70)', () => {
    const cases = [
      [69, 'low', 'debajo de 70'],
      [70, 'out', 'debajo de 80'],
      [79, 'out', 'debajo de 80'],
      [80, 'in', 'entre 80 y 170'],
      [170, 'in', 'entre 80 y 170'],
      [171, 'out', 'arriba de 170'],
      [250, 'out', 'arriba de 170'],
      [251, 'very-high', 'arriba de 250'],
    ] as const
    for (const [mgdl, level, text] of cases) {
      expect(glucoseLevel(mgdl, RANGE)).toBe(level)
      expect(glucoseLevelText(level, mgdl, RANGE)).toBe(text)
    }
  })

  it('sigue al rango del usuario (70 a 180, línea roja en 65)', () => {
    const range: GlucoseRange = { low: 70, high: 180, lowLine: 65 }
    const cases = [
      [64, 'low', 'debajo de 65'],
      [65, 'out', 'debajo de 70'],
      [66, 'out', 'debajo de 70'],
      [70, 'in', 'entre 70 y 180'],
      [175, 'in', 'entre 70 y 180'],
      [180, 'in', 'entre 70 y 180'],
      [181, 'out', 'arriba de 180'],
      [251, 'very-high', 'arriba de 250'],
    ] as const
    for (const [mgdl, level, text] of cases) {
      expect(glucoseLevel(mgdl, range)).toBe(level)
      expect(glucoseLevelText(level, mgdl, range)).toBe(text)
    }
  })

  it('con la línea roja en el borde de abajo de la franja, no hay "fuera" abajo', () => {
    const range: GlucoseRange = { low: 70, high: 180, lowLine: 70 }
    expect(glucoseLevel(69, range)).toBe('low')
    expect(glucoseLevel(70, range)).toBe('in')
  })

  it('más de 250 es siempre muy alta, aunque la franja llegue más arriba', () => {
    const range: GlucoseRange = { low: 100, high: 280, lowLine: 70 }
    expect(glucoseLevel(250, range)).toBe('in')
    expect(glucoseLevel(251, range)).toBe('very-high')
  })
})

describe('isStaleReading', () => {
  it('es vieja recién después de 15 min', () => {
    expect(GLUCOSE_STALE_MINUTES).toBe(15)
    expect(isStaleReading(15)).toBe(false)
    expect(isStaleReading(16)).toBe(true)
    expect(isStaleReading(0)).toBe(false)
  })
})

describe('trendLabel', () => {
  it('dice la tendencia con palabras', () => {
    expect(
      (
        ['falling_fast', 'falling', 'steady', 'rising', 'rising_fast'] as const
      ).map(trendLabel),
    ).toEqual([
      'bajando rápido',
      'bajando',
      'estable',
      'subiendo',
      'subiendo rápido',
    ])
  })
})

describe('glucoseRetryText', () => {
  it('da la hora de Buenos Aires, con segundos', () => {
    // 18:20:05 UTC son las 15:20:05 en Buenos Aires (UTC-3).
    expect(glucoseRetryText('2026-11-27T18:20:05.000Z')).toBe(
      'Se vuelve a probar a las 15:20:05',
    )
  })

  it('pasada la medianoche UTC sigue en el día anterior, con 24 h', () => {
    expect(glucoseRetryText('2026-11-28T02:05:00.000Z')).toBe(
      'Se vuelve a probar a las 23:05:00',
    )
    expect(glucoseRetryText('2026-11-28T03:00:09.000Z')).toBe(
      'Se vuelve a probar a las 00:00:09',
    )
  })

  it('una fecha rota no da texto', () => {
    expect(glucoseRetryText('no es fecha')).toBeNull()
  })
})

// "Glucosa antes y después" and the marks of the meals (UX-56, UX-57).
// 16:05 UTC is 13:05 in Argentina.
describe('the texts of the glucose of a meal', () => {
  const MEAL = Date.parse('2026-11-27T16:05:00.000Z')
  const MINUTE = 60_000

  it('when it is complete', () => {
    expect(mealGlucoseCompletesText(MEAL + 240 * MINUTE)).toBe(
      'Se completa a las 17:05.',
    )
  })

  it('the stretches without readings: none, one or more', () => {
    expect(missingReadingsText([])).toBeNull()
    expect(
      missingReadingsText([
        { from: MEAL + 65 * MINUTE, to: MEAL + 115 * MINUTE, open: false },
      ]),
    ).toBe('Faltan lecturas entre las 14:10 y las 15:00.')
    expect(
      missingReadingsText([
        { from: MEAL + 90 * MINUTE, to: MEAL + 150 * MINUTE, open: true },
      ]),
    ).toBe('Faltan lecturas desde las 14:35.')
    expect(
      missingReadingsText([
        { from: MEAL, to: MEAL + 40 * MINUTE, open: false },
        { from: MEAL + 60 * MINUTE, to: MEAL + 100 * MINUTE, open: false },
        { from: MEAL + 120 * MINUTE, to: MEAL + 160 * MINUTE, open: false },
      ]),
    ).toBe('Faltan lecturas en 3 tramos.')
  })

  it('a mark: its time and its foods, without carbs nor doses', () => {
    expect(mealMarkText(MEAL, 'Milanesa, Puré')).toBe('13:05 · Milanesa, Puré')
    expect(mealMarkLabel(MEAL, 'Milanesa, Puré')).toBe(
      'Comida de las 13:05: Milanesa, Puré. Abrir.',
    )
  })

  it('a mark of insulin alone and of a meal not counted (M17)', () => {
    expect(mealMarkLabel(MEAL, 'Insulina, 4 unidades', 'insulin_only')).toBe(
      'A las 13:05: Insulina, 4 unidades. Abrir.',
    )
    expect(mealMarkLabel(MEAL, 'Comida sin conteo', 'unknown_carbs')).toBe(
      'Comida de las 13:05: Comida sin conteo. Abrir.',
    )
  })

  it('a mark of several records names each one with its time (UX-179)', () => {
    const meal = (time: number) => ({
      time,
      kind: 'counted' as const,
      basal: false,
    })
    const insulin = (time: number, basal = false) => ({
      time,
      kind: 'insulin_only' as const,
      basal,
    })
    expect(mealGroupLabel([meal(MEAL), meal(MEAL + 20 * MINUTE)])).toBe(
      'Comida de las 13:05 y comida de las 13:25. Abrir.',
    )
    expect(
      mealGroupLabel([
        meal(MEAL),
        meal(MEAL + 10 * MINUTE),
        meal(MEAL + 20 * MINUTE),
      ]),
    ).toBe(
      'Comida de las 13:05, comida de las 13:15 y comida de las 13:25. Abrir.',
    )
    expect(mealGroupLabel([meal(MEAL), insulin(MEAL + 6 * MINUTE)])).toBe(
      'Comida de las 13:05 e insulina de las 13:11. Abrir.',
    )
    expect(mealGroupLabel([insulin(MEAL, true), meal(MEAL + 6 * MINUTE)])).toBe(
      'Insulina lenta de las 13:05 y comida de las 13:11. Abrir.',
    )
    expect(
      mealGroupLabel([insulin(MEAL), insulin(MEAL + 6 * MINUTE, true)]),
    ).toBe('Insulina de las 13:05 e insulina lenta de las 13:11. Abrir.')
  })
})

describe('the header of the glucose on Hoy', () => {
  const reading = {
    mgdl: 135,
    trend: 'steady' as const,
    measured_at: MEASURED,
  }

  it('glucoseAgoSpoken says the whole words', () => {
    expect(glucoseAgoSpoken(0)).toBe('ahora')
    expect(glucoseAgoSpoken(1)).toBe('hace 1 minuto')
    expect(glucoseAgoSpoken(3)).toBe('hace 3 minutos')
    expect(glucoseAgoSpoken(59)).toBe('hace 59 minutos')
    expect(glucoseAgoSpoken(60)).toBe('hace más de una hora')
  })

  it('the header of Hoy: with the level, and an old one without it', () => {
    expect(
      glucoseHeaderLabel(
        { ...reading, mgdl: 212, trend: 'rising' },
        AT + 60_000,
        RANGE,
      ),
    ).toBe(
      'Glucosa del sensor: 212 mg/dL, subiendo, hace 1 minuto, arriba de 170. No cambia la dosis.',
    )
    expect(
      glucoseHeaderLabel(
        reading,
        AT + (GLUCOSE_STALE_MINUTES + 5) * 60_000,
        RANGE,
      ),
    ).toBe(
      'Glucosa del sensor: 135 mg/dL, hace 20 minutos, puede no ser la actual. No cambia la dosis.',
    )
  })

  it('the line under the value: one for every case (UX-262)', () => {
    const line = (
      minutes: number,
      status: Partial<Parameters<typeof glucoseHeaderParts>[1]> = {},
    ) =>
      glucoseHeaderParts(minutes, {
        updating: false,
        failed: false,
        retryText: null,
        ...status,
      }).join(' · ')
    const retryText = 'Se vuelve a probar a las 15:20:05'

    expect(line(3)).toBe('mg/dL · hace 3 min')
    expect(line(GLUCOSE_STALE_MINUTES)).toBe('mg/dL · hace 15 min')
    expect(line(22)).toBe('mg/dL · hace 22 min · puede no ser la actual')
    expect(line(22, { updating: true })).toBe('mg/dL · actualizando…')
    // A recent one says the same while updating.
    expect(line(3, { updating: true })).toBe('mg/dL · hace 3 min')
    expect(line(3, { failed: true })).toBe(
      'mg/dL · hace 3 min · no se pudo actualizar',
    )
    expect(line(3, { failed: true, retryText })).toBe(
      'mg/dL · hace 3 min · no se pudo actualizar · se vuelve a probar a las 15:20:05',
    )
    // An old one keeps its warning when the sensor fails.
    expect(line(22, { failed: true })).toBe(
      'mg/dL · hace 22 min · puede no ser la actual · no se pudo actualizar',
    )
    // The time of the next try goes only with the failure.
    expect(line(3, { retryText })).toBe('mg/dL · hace 3 min')
  })

  it("the header says the numbers of the user's range", () => {
    const range: GlucoseRange = { low: 70, high: 180, lowLine: 65 }
    expect(
      glucoseHeaderLabel(
        { ...reading, mgdl: 212, trend: 'rising' },
        AT + 60_000,
        range,
      ),
    ).toBe(
      'Glucosa del sensor: 212 mg/dL, subiendo, hace 1 minuto, arriba de 180. No cambia la dosis.',
    )
    expect(
      glucoseHeaderLabel({ ...reading, mgdl: 66 }, AT + 60_000, range),
    ).toBe(
      'Glucosa del sensor: 66 mg/dL, estable, hace 1 minuto, debajo de 70. No cambia la dosis.',
    )
    expect(headerLevel({ ...reading, mgdl: 66 }, AT, range)).toBe('out')
    expect(headerLevel({ ...reading, mgdl: 175 }, AT, range)).toBe('in')
  })

  it('while a new one is asked for, an old one says it is updating (M20)', () => {
    const old = AT + (GLUCOSE_STALE_MINUTES + 5) * 60_000
    expect(glucoseHeaderLabel(reading, old, RANGE, true)).toBe(
      'Glucosa del sensor: 135 mg/dL, hace 20 minutos, actualizando. No cambia la dosis.',
    )
    // A recent one says the same while updating: there is nothing to warn.
    expect(glucoseHeaderLabel(reading, AT + 60_000, RANGE, true)).toBe(
      glucoseHeaderLabel(reading, AT + 60_000, RANGE),
    )
  })

  it('an old reading never gets the color of its level (UX-81)', () => {
    const low = { ...reading, mgdl: 62 }
    const at = (minutes: number) => AT + minutes * 60_000
    expect(headerLevel(low, at(GLUCOSE_STALE_MINUTES), RANGE)).toBe('low')
    expect(headerLevel(low, at(GLUCOSE_STALE_MINUTES + 1), RANGE)).toBeNull()
    expect(headerLevel(reading, at(0), RANGE)).toBe('in')
  })
})

describe('the texts of a workout on the chart (UX-139)', () => {
  const run = {
    activity_type: 'Running',
    started_at: '2026-12-07T18:10:00-03:00',
    ended_at: '2026-12-07T18:52:00-03:00',
  }

  it('says from when to when and how long', () => {
    expect(workoutSpanText(run)).toBe('De 18:10 a 18:52 · 42 min')
    expect(
      workoutSpanText({ ...run, ended_at: '2026-12-07T19:15:00-03:00' }),
    ).toBe('De 18:10 a 19:15 · 1 h 5 min')
  })

  it('names one workout or several for VoiceOver', () => {
    expect(workoutMarkLabel([run])).toBe(
      'Correr, de 18:10 a 18:52, 42 minutos. Ver detalle.',
    )
    expect(
      workoutMarkLabel([
        { ...run, started_at: '2026-12-07T07:10:00-03:00' },
        { ...run, started_at: '2026-12-07T08:00:00-03:00' },
      ]),
    ).toBe('2 ejercicios: 07:10 y 08:00. Ver detalle.')
  })
})

describe('the line of the workouts of a meal (UX-141)', () => {
  const walk = {
    activity_type: 'Walking',
    started_at: '2026-12-07T22:30:00-03:00',
    ended_at: '2026-12-07T23:15:00-03:00',
  }
  const strength = {
    activity_type: 'TraditionalStrengthTraining',
    started_at: '2026-12-07T23:40:00-03:00',
    ended_at: '2026-12-08T00:20:00-03:00',
  }
  const run = {
    activity_type: 'Running',
    started_at: '2026-12-08T00:30:00-03:00',
    ended_at: '2026-12-08T01:10:00-03:00',
  }

  const joined = (list: Parameters<typeof mealWorkoutsText>[0]) =>
    (mealWorkoutsText(list) ?? []).map((part) => part.text).join('')

  it('puts in semibold only the names, or the count', () => {
    const strongOf = (list: Parameters<typeof mealWorkoutsText>[0]) =>
      (mealWorkoutsText(list) ?? [])
        .filter((part) => part.strong)
        .map((part) => part.text)
    expect(strongOf([walk, strength])).toEqual(['Caminar', 'Fuerza'])
    expect(strongOf([walk, run, strength])).toEqual(['3'])
  })

  it('is null without workouts', () => {
    expect(mealWorkoutsText([])).toBeNull()
  })

  it('names one, with its real times even past midnight', () => {
    expect(joined([walk])).toBe('Ejercicio: Caminar de 22:30 a 23:15')
    expect(joined([strength])).toBe('Ejercicio: Fuerza de 23:40 a 00:20')
  })

  it('joins two with "y"', () => {
    expect(joined([walk, strength])).toBe(
      'Ejercicio: Caminar de 22:30 a 23:15 y Fuerza de 23:40 a 00:20',
    )
  })

  it('counts three or more, from the first start to the last end', () => {
    expect(joined([walk, run, strength])).toBe('Ejercicio: 3, de 22:30 a 01:10')
  })
})
