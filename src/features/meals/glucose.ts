// glucoseChart.ts imports clockText from here: the cycle is safe because
// the constants are only read inside the functions.
import {
  BAND_HIGH_MGDL,
  BAND_LOW_MGDL,
  LOW_MGDL,
  VERY_HIGH_MGDL,
  type ChartPeriod,
} from './glucoseChart.ts'
import type { GlucoseReading } from './types.ts'

// The texts of the glucose of the sensor (spec §6.9): the card of Hoy and
// the row of Comida. The reading is only shown: it never goes into the
// calculation (CLAUDE.md, rule 7).

/** A reading older than this may no longer be the current one. */
export const GLUCOSE_STALE_MINUTES = 15

/** The ⓘ of the card of Hoy. */
export const GLUCOSE_INFO =
  'Es la última lectura de tu sensor, para tenerla a mano. No cambia la dosis.'

/** Added to the time of a reading that may no longer be the current one. */
export const GLUCOSE_STALE_TEXT = 'puede no ser la actual'

/**
 * Whole minutes since the reading was measured, rounded down. Never
 * negative: a phone clock a bit behind gives 0.
 */
export function minutesSince(measuredAt: string, now: number): number {
  const minutes = Math.floor((now - Date.parse(measuredAt)) / 60_000)
  return Number.isNaN(minutes) ? 0 : Math.max(0, minutes)
}

/** "ahora", "hace 5 min" or "hace más de una hora". */
export function glucoseAgoText(minutes: number): string {
  if (minutes < 1) return 'ahora'
  if (minutes < 60) return `hace ${minutes} min`
  return 'hace más de una hora'
}

export function isStaleReading(minutes: number): boolean {
  return minutes > GLUCOSE_STALE_MINUTES
}

/** Where a reading falls, for the color of the header of Hoy (UX-80). */
export type GlucoseLevel = 'low' | 'out' | 'in' | 'very-high'

export function glucoseLevel(mgdl: number): GlucoseLevel {
  if (mgdl < LOW_MGDL) return 'low'
  if (mgdl > VERY_HIGH_MGDL) return 'very-high'
  if (mgdl >= BAND_LOW_MGDL && mgdl <= BAND_HIGH_MGDL) return 'in'
  return 'out'
}

/** The level in words, for VoiceOver: "debajo de 70", "entre 80 y 170"… */
export function glucoseLevelText(level: GlucoseLevel, mgdl: number): string {
  if (level === 'low') return `debajo de ${LOW_MGDL}`
  if (level === 'very-high') return `arriba de ${VERY_HIGH_MGDL}`
  if (level === 'in') return `entre ${BAND_LOW_MGDL} y ${BAND_HIGH_MGDL}`
  return mgdl < BAND_LOW_MGDL
    ? `debajo de ${BAND_LOW_MGDL}`
    : `arriba de ${BAND_HIGH_MGDL}`
}

/** Under an old reading on top of Hoy (UX-81): "Hace 22 min · puede no ser la actual". */
export function glucoseStaleLine(minutes: number): string {
  const ago = glucoseAgoText(minutes)
  return `${ago.charAt(0).toUpperCase()}${ago.slice(1)} · ${GLUCOSE_STALE_TEXT}`
}

/**
 * What VoiceOver says of the value on top of Hoy (UX-79): "Glucosa del
 * sensor: 212 mg/dL, subiendo, hace 1 minuto, arriba de 170." An old one,
 * without the trend nor the level, and with "puede no ser la actual".
 */
export function glucoseHeaderLabel(
  reading: GlucoseReading,
  now: number,
): string {
  const minutes = minutesSince(reading.measured_at, now)
  const stale = isStaleReading(minutes)
  const parts = [`${reading.mgdl} mg/dL`]
  if (!stale && reading.trend !== null) parts.push(trendLabel(reading.trend))
  parts.push(glucoseAgoSpoken(minutes))
  parts.push(
    stale
      ? GLUCOSE_STALE_TEXT
      : glucoseLevelText(glucoseLevel(reading.mgdl), reading.mgdl),
  )
  return `Glucosa del sensor: ${parts.join(', ')}. No cambia la dosis.`
}

/**
 * The level whose color the header of Hoy takes (UX-80, UX-81), or null
 * for no color: an old reading (more than 15 minutes) never gets one, since
 * a safe color over an old value would mislead.
 */
export function headerLevel(
  reading: GlucoseReading,
  now: number,
): GlucoseLevel | null {
  return isStaleReading(minutesSince(reading.measured_at, now))
    ? null
    : glucoseLevel(reading.mgdl)
}

/** glucoseAgoText for VoiceOver: "ahora", "hace 1 minuto", "hace 3 minutos". */
export function glucoseAgoSpoken(minutes: number): string {
  if (minutes < 1) return 'ahora'
  if (minutes === 1) return 'hace 1 minuto'
  if (minutes < 60) return `hace ${minutes} minutos`
  return 'hace más de una hora'
}

// The row of the glucose on top of Comida (UX-55): short texts, the long
// ones of §6.9 stay on Hoy.

export const GLUCOSE_ROW_NO_READING_TEXT =
  'Glucosa: el sensor no tiene lecturas por ahora.'

export const GLUCOSE_ROW_ERROR_TEXT = 'Glucosa: no se pudo leer.'

/**
 * What VoiceOver says of the row with a reading: "Glucosa del sensor: 135
 * mg/dL, estable, hace 3 minutos. No cambia la dosis. Ver el gráfico." An
 * old one, without the trend and with "puede no ser la actual".
 */
export function glucoseRowLabel(reading: GlucoseReading, now: number): string {
  const minutes = minutesSince(reading.measured_at, now)
  const stale = isStaleReading(minutes)
  const parts = [`${reading.mgdl} mg/dL`]
  if (!stale && reading.trend !== null) parts.push(trendLabel(reading.trend))
  parts.push(glucoseAgoSpoken(minutes))
  if (stale) parts.push(GLUCOSE_STALE_TEXT)
  return `Glucosa del sensor: ${parts.join(', ')}. No cambia la dosis. Ver el gráfico.`
}

/**
 * What VoiceOver says of the row with one of its messages:
 * "Glucosa del sensor: no se pudo leer. Ver el gráfico."
 */
export function glucoseRowMessageLabel(message: string): string {
  return `Glucosa del sensor: ${message.replace(/^Glucosa: /, '')} Ver el gráfico.`
}

const TREND_LABELS: Record<NonNullable<GlucoseReading['trend']>, string> = {
  falling_fast: 'bajando rápido',
  falling: 'bajando',
  steady: 'estable',
  rising: 'subiendo',
  rising_fast: 'subiendo rápido',
}

/** The trend in words, for the arrow (screen readers). */
export function trendLabel(
  trend: NonNullable<GlucoseReading['trend']>,
): string {
  return TREND_LABELS[trend]
}

const retryClock = new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires',
  numberingSystem: 'latn',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})

/**
 * "Se vuelve a probar a las 15:20:05", in Buenos Aires time, for when the
 * glucose waits after a failed login to LibreLink; null for a broken date.
 */
export function glucoseRetryText(retryAt: string): string | null {
  const time = Date.parse(retryAt)
  if (Number.isNaN(time)) return null
  return `Se vuelve a probar a las ${retryClock.format(time)}`
}

// The screen of the glucose chart (spec §6.10).

export const GLUCOSE_CHART_TITLE = 'Glucosa'

export const GLUCOSE_CHART_EMPTY_TEXT = 'Todavía no hay lecturas guardadas.'

/** In the panel of the chart, while no sensor is set up (UX-84). */
export const GLUCOSE_NOT_CONNECTED_TEXT = 'Todavía no conectaste tu sensor.'

/** Under the empty text, without readings in the 24 hours (UX-36). */
export const GLUCOSE_CHART_EMPTY_HINT =
  'Se guardan solas, aunque la app esté cerrada. Volvé en un rato.'

/** When the 24 hours have readings but the chosen period does not. */
export function chartPeriodEmptyText(period: ChartPeriod): string {
  if (period === 'day') return 'No hay lecturas guardadas de hoy.'
  return `No hay lecturas guardadas de las últimas ${period} horas.`
}

/** Under chartPeriodEmptyText: the 24 hours do have readings. */
export const GLUCOSE_CHART_PERIOD_EMPTY_HINT = 'Probá con un período más largo.'

/** A period of the selector (UX-31): what it shows and what is heard. */
export function chartPeriodText(period: ChartPeriod): {
  short: string
  spoken: string
} {
  if (period === 'day') return { short: 'Día', spoken: 'Hoy, desde las 0' }
  return { short: `${period} h`, spoken: `${period} horas` }
}

/** The name of the selector, for screen readers. */
export const GLUCOSE_CHART_PERIODS_LABEL = 'Horas a mostrar'

/** The name of the chart for screen readers (it is adjustable, UX-29). */
export const GLUCOSE_CHART_LABEL = 'Lecturas de glucosa'

const clock = new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires',
  numberingSystem: 'latn',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/**
 * "16:40", in Buenos Aires time: the time of a picked reading (UX-46) and
 * the time of now at the end of the axis (UX-45).
 */
export function clockText(time: number): string {
  return clock.format(time)
}

/**
 * A tap in a gap: "Sin lecturas entre las 10:15 y las 12:20", or only one
 * end at the start or the end of the period.
 */
export function chartGapText(
  before: number | null,
  after: number | null,
): string {
  if (before !== null && after !== null) {
    return `Sin lecturas entre las ${clockText(before)} y las ${clockText(after)}`
  }
  if (after !== null) return `Sin lecturas hasta las ${clockText(after)}`
  if (before !== null) return `Sin lecturas desde las ${clockText(before)}`
  return 'Sin lecturas'
}

/** A meal close to the picked time, without carbs nor dose (#102). */
export function chartMealText(time: number): string {
  return `Comiste a las ${clockText(time)}`
}

/** What a screen reader hears of a picked reading: "16:40, 132 mg/dL". */
export function chartReadingValueText(time: number, mgdl: number): string {
  return `${clockText(time)}, ${mgdl} mg/dL`
}

// "Glucosa antes y después" in the detail of a meal (UX-56).

export const MEAL_GLUCOSE_TITLE = 'Glucosa antes y después'

/** The ⓘ of the section (UX-56). */
export const MEAL_GLUCOSE_INFO =
  'Las lecturas de tu sensor desde 1 hora antes hasta 4 horas después de esta comida. Se guardan con la comida.'

export const MEAL_GLUCOSE_EMPTY_TEXT =
  'No hay lecturas guardadas de esta comida.'

export const MEAL_GLUCOSE_FUTURE_TEXT =
  'Todavía no llegó la hora de esta comida.'

export const MEAL_GLUCOSE_LOAD_ERROR = 'No se pudo cargar la glucosa.'

/** Under a recent meal: when its 4 hours after end. */
export function mealGlucoseCompletesText(end: number): string {
  return `Se completa a las ${clockText(end)}.`
}

/**
 * The stretches without readings of a meal: "Faltan lecturas entre las
 * 14:10 y las 15:00." with one ("Faltan lecturas desde las 18:35." if it
 * goes on until now), "Faltan lecturas en 3 tramos." with more, null with
 * none.
 */
export function missingReadingsText(
  stretches: readonly { from: number; to: number; open: boolean }[],
): string | null {
  const [only] = stretches
  if (only === undefined) return null
  if (stretches.length === 1) {
    if (only.open) return `Faltan lecturas desde las ${clockText(only.from)}.`

    return `Faltan lecturas entre las ${clockText(only.from)} y las ${clockText(only.to)}.`
  }
  return `Faltan lecturas en ${stretches.length} tramos.`
}

// The marks of the meals on the charts (UX-57): the time and the foods,
// never carbs nor doses (#102).

/** A row of the bubble of grouped meals: "13:05 · Milanesa, puré". */
export function mealMarkText(time: number, foods: string): string {
  return `${clockText(time)} · ${foods}`
}

/** What VoiceOver says of a mark: "Comida de las 13:05: Milanesa, puré. Abrir." */
export function mealMarkLabel(time: number, foods: string): string {
  return `Comida de las ${clockText(time)}: ${foods}. Abrir.`
}

/** What VoiceOver says of a mark of several meals: "2 comidas: 13:05 y 13:25. Elegir una." */
export function mealGroupLabel(times: readonly number[]): string {
  const clocks = times.map(clockText)
  const last = clocks.pop() ?? ''
  const list = clocks.length === 0 ? last : `${clocks.join(', ')} y ${last}`
  return `${times.length} comidas: ${list}. Elegir una.`
}
