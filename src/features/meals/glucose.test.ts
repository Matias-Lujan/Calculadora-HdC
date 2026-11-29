import { describe, expect, it } from 'vitest'
import {
  GLUCOSE_ROW_ERROR_TEXT,
  GLUCOSE_ROW_NO_READING_TEXT,
  GLUCOSE_STALE_MINUTES,
  glucoseAgoSpoken,
  glucoseAgoText,
  glucoseLevel,
  glucoseLevelText,
  glucoseHeaderLabel,
  headerLevel,
  glucoseRowLabel,
  glucoseRowMessageLabel,
  glucoseRetryText,
  glucoseStaleLine,
  isStaleReading,
  mealGlucoseCompletesText,
  mealGroupLabel,
  mealMarkLabel,
  mealMarkText,
  missingReadingsText,
  minutesSince,
  trendLabel,
} from './glucose.ts'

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
  it('cambia en cada borde', () => {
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
      expect(glucoseLevel(mgdl)).toBe(level)
      expect(glucoseLevelText(level, mgdl)).toBe(text)
    }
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

  it('a mark of several meals', () => {
    expect(mealGroupLabel([MEAL, MEAL + 20 * MINUTE])).toBe(
      '2 comidas: 13:05 y 13:25. Elegir una.',
    )
    expect(mealGroupLabel([MEAL, MEAL + 10 * MINUTE, MEAL + 20 * MINUTE])).toBe(
      '3 comidas: 13:05, 13:15 y 13:25. Elegir una.',
    )
  })
})

describe('the row of the glucose in Comida (UX-55)', () => {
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

  it('a current reading: value, trend and when, and that it does not change the dose', () => {
    expect(glucoseRowLabel(reading, AT + 3 * 60_000)).toBe(
      'Glucosa del sensor: 135 mg/dL, estable, hace 3 minutos. No cambia la dosis. Ver el gráfico.',
    )
    expect(glucoseRowLabel({ ...reading, trend: null }, AT)).toBe(
      'Glucosa del sensor: 135 mg/dL, ahora. No cambia la dosis. Ver el gráfico.',
    )
  })

  it('the header of Hoy: with the level, and an old one without it', () => {
    expect(
      glucoseHeaderLabel(
        { ...reading, mgdl: 212, trend: 'rising' },
        AT + 60_000,
      ),
    ).toBe(
      'Glucosa del sensor: 212 mg/dL, subiendo, hace 1 minuto, arriba de 170. No cambia la dosis.',
    )
    expect(
      glucoseHeaderLabel(reading, AT + (GLUCOSE_STALE_MINUTES + 5) * 60_000),
    ).toBe(
      'Glucosa del sensor: 135 mg/dL, hace 20 minutos, puede no ser la actual. No cambia la dosis.',
    )
    expect(glucoseStaleLine(22)).toBe('Hace 22 min · puede no ser la actual')
  })

  it('an old reading never gets the color of its level (UX-81)', () => {
    const low = { ...reading, mgdl: 62 }
    const at = (minutes: number) => AT + minutes * 60_000
    expect(headerLevel(low, at(GLUCOSE_STALE_MINUTES))).toBe('low')
    expect(headerLevel(low, at(GLUCOSE_STALE_MINUTES + 1))).toBeNull()
    expect(headerLevel(reading, at(0))).toBe('in')
  })

  it('an old reading: without the trend and with "puede no ser la actual"', () => {
    expect(
      glucoseRowLabel(reading, AT + (GLUCOSE_STALE_MINUTES + 5) * 60_000),
    ).toBe(
      'Glucosa del sensor: 135 mg/dL, hace 20 minutos, puede no ser la actual. No cambia la dosis. Ver el gráfico.',
    )
  })

  it('the messages', () => {
    expect(glucoseRowMessageLabel(GLUCOSE_ROW_ERROR_TEXT)).toBe(
      'Glucosa del sensor: no se pudo leer. Ver el gráfico.',
    )
    expect(glucoseRowMessageLabel(GLUCOSE_ROW_NO_READING_TEXT)).toBe(
      'Glucosa del sensor: el sensor no tiene lecturas por ahora. Ver el gráfico.',
    )
  })
})
