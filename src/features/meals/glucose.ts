// glucoseChart.ts imports clockText from here: the cycle is safe because
// the constant is only read inside the functions.
import { VERY_HIGH_MGDL, type GlucoseRange } from './glucoseChart.ts'
import type { ChartPeriod } from '../../lib/chartPeriod.ts'
import type { GlucoseErrorCode } from '../../lib/errors.ts'
import {
  durationSpokenText,
  durationText,
  workoutMinutes,
  workoutName,
} from '../../lib/workoutText.ts'
import type { ChartWorkout, GlucoseReading, MealMark } from './types.ts'

// The texts of the glucose of the sensor (spec §6.9): the header of Hoy and
// the line of the time of "Anotar". The reading is only shown: it never goes
// into the calculation (CLAUDE.md, rule 7).

/** A reading older than this may no longer be the current one. */
export const GLUCOSE_STALE_MINUTES = 15

/** Added to the time of a reading that may no longer be the current one. */
export const GLUCOSE_STALE_TEXT = 'puede no ser la actual'

/**
 * Under an old reading on top of Hoy while a new one is asked for (M20),
 * instead of the time and GLUCOSE_STALE_TEXT.
 */
export const GLUCOSE_UPDATING_TEXT = 'Actualizando…'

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

/**
 * Where a reading falls, for the color of the header of Hoy (UX-80): under
 * the user's red line, inside the band, out of it, or over 250 (fixed).
 */
export type GlucoseLevel = 'low' | 'out' | 'in' | 'very-high'

export function glucoseLevel(mgdl: number, range: GlucoseRange): GlucoseLevel {
  if (mgdl < range.lowLine) return 'low'
  if (mgdl > VERY_HIGH_MGDL) return 'very-high'
  if (mgdl >= range.low && mgdl <= range.high) return 'in'
  return 'out'
}

/**
 * The level in words, for VoiceOver, with the user's numbers: "debajo de
 * 70", "entre 80 y 170"…
 */
export function glucoseLevelText(
  level: GlucoseLevel,
  mgdl: number,
  range: GlucoseRange,
): string {
  if (level === 'low') return `debajo de ${range.lowLine}`
  if (level === 'very-high') return `arriba de ${VERY_HIGH_MGDL}`
  if (level === 'in') return `entre ${range.low} y ${range.high}`
  return mgdl < range.low ? `debajo de ${range.low}` : `arriba de ${range.high}`
}

/**
 * Under an old reading on top of Hoy (UX-81): "Hace 22 min · puede no ser
 * la actual", or "Actualizando…" while a new one is asked for (M20).
 */
export function glucoseStaleLine(minutes: number, updating = false): string {
  if (updating) return GLUCOSE_UPDATING_TEXT
  const ago = glucoseAgoText(minutes)
  return `${ago.charAt(0).toUpperCase()}${ago.slice(1)} · ${GLUCOSE_STALE_TEXT}`
}

/**
 * What VoiceOver says of the value on top of Hoy (UX-79): "Glucosa del
 * sensor: 212 mg/dL, subiendo, hace 1 minuto, arriba de 170." An old one,
 * without the trend nor the level, and with "puede no ser la actual" or,
 * while a new one is asked for (M20), "actualizando".
 */
export function glucoseHeaderLabel(
  reading: GlucoseReading,
  now: number,
  range: GlucoseRange,
  updating = false,
): string {
  const minutes = minutesSince(reading.measured_at, now)
  const stale = isStaleReading(minutes)
  const parts = [`${reading.mgdl} mg/dL`]
  if (!stale && reading.trend !== null) parts.push(trendLabel(reading.trend))
  parts.push(glucoseAgoSpoken(minutes))
  parts.push(
    !stale
      ? glucoseLevelText(glucoseLevel(reading.mgdl, range), reading.mgdl, range)
      : updating
        ? 'actualizando'
        : GLUCOSE_STALE_TEXT,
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
  range: GlucoseRange,
): GlucoseLevel | null {
  return isStaleReading(minutesSince(reading.measured_at, now))
    ? null
    : glucoseLevel(reading.mgdl, range)
}

/** In the line of the time of "Anotar" (UX-237), when the sensor has none. */
export const GLUCOSE_SHEET_EMPTY_TEXT = 'Glucosa: sin lecturas por ahora.'

/**
 * What VoiceOver says of the glucose in the line of the time of "Anotar"
 * (UX-237): "Glucosa del sensor: 135 mg/dL, estable, hace 3 minutos. No
 * cambia la dosis." Without the level, unlike the header of Hoy; an old
 * one, without the trend and with "puede no ser la actual".
 */
export function glucoseSheetLabel(
  reading: GlucoseReading,
  now: number,
): string {
  const minutes = minutesSince(reading.measured_at, now)
  const stale = isStaleReading(minutes)
  const parts = [`${reading.mgdl} mg/dL`]
  if (!stale && reading.trend !== null) parts.push(trendLabel(reading.trend))
  parts.push(glucoseAgoSpoken(minutes))
  if (stale) parts.push(GLUCOSE_STALE_TEXT)
  return `Glucosa del sensor: ${parts.join(', ')}. No cambia la dosis.`
}

/** glucoseAgoText for VoiceOver: "ahora", "hace 1 minuto", "hace 3 minutos". */
export function glucoseAgoSpoken(minutes: number): string {
  if (minutes < 1) return 'ahora'
  if (minutes === 1) return 'hace 1 minuto'
  if (minutes < 60) return `hace ${minutes} minutos`
  return 'hace más de una hora'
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

// The screen of the glucose chart (spec §6.10): its title is the one of its tab (UX-178).

export const GLUCOSE_CHART_TITLE = 'Hoy'

export const GLUCOSE_CHART_EMPTY_TEXT = 'Todavía no hay lecturas guardadas.'

/** In the panel of the chart, while no sensor is set up (UX-84). */
export const GLUCOSE_NOT_CONNECTED_TEXT = 'Todavía no conectaste tu sensor.'

/** Under GLUCOSE_NOT_CONNECTED_TEXT: what connecting it gives (UX-202). */
export const GLUCOSE_CONNECT_HINT =
  'Conectalo para ver tu glucosa y tus comidas en un mismo gráfico.'

/** The button under GLUCOSE_CONNECT_HINT (UX-202). */
export const GLUCOSE_CONNECT_ACTION = 'Conectar sensor'

/**
 * "Sensor de glucosa", in Configuración (M9): opened from Hoy with the state
 * SENSOR_FROM_TODAY, so it goes back to Hoy.
 */
export const SENSOR_SETTINGS_PATH = '/settings/sensor'
export const SENSOR_FROM_TODAY = { from: 'today' } as const

/**
 * The link under the error of the account in the header of Hoy (UX-203):
 * only where "Sensor de glucosa" fixes it; null for the rest.
 */
export function glucoseFixText(code: GlucoseErrorCode): string | null {
  if (code === 'GLUCOSE_LOGIN_FAILED') return 'Volver a conectar'
  if (code === 'GLUCOSE_NOT_SHARED') return 'Cómo se arregla'
  return null
}

/**
 * A problem of the LibreLink account: the readings are not saved until the
 * user fixes it (UX-203).
 */
export function isGlucoseAccountError(code: GlucoseErrorCode): boolean {
  return (
    code === 'GLUCOSE_LOGIN_FAILED' ||
    code === 'GLUCOSE_ACTION_NEEDED' ||
    code === 'GLUCOSE_NOT_SHARED'
  )
}

/**
 * Under the empty text, without readings in the 24 hours (UX-36); not with
 * a problem of the account, when it is not true (UX-203).
 */
export const GLUCOSE_CHART_EMPTY_HINT =
  'Se guardan solas, aunque la app esté cerrada. Volvé en un rato.'

/** When the 24 hours have readings but the chosen period does not. */
export function chartPeriodEmptyText(period: ChartPeriod): string {
  if (period === 'day') return 'No hay lecturas guardadas de hoy.'
  return `No hay lecturas guardadas de las últimas ${period} horas.`
}

/** Under chartPeriodEmptyText: the 24 hours do have readings. */
export const GLUCOSE_CHART_PERIOD_EMPTY_HINT = 'Probá con un período más largo.'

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

/** The ⓘ of the section for insulin alone (M17, #150). */
export const INSULIN_GLUCOSE_INFO =
  'Las lecturas de tu sensor desde 1 hora antes hasta 4 horas después de esta dosis.'

export const INSULIN_GLUCOSE_EMPTY_TEXT =
  'No hay lecturas guardadas de esta dosis.'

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

/**
 * What VoiceOver says of a mark: "Comida de las 13:05: Milanesa, puré.
 * Abrir."; for insulin alone (M17), "A las 13:05: Insulina, 4 unidades.
 * Abrir." (`name` is mealMarkName).
 */
export function mealMarkLabel(
  time: number,
  name: string,
  kind: MealMark['kind'] = 'counted',
): string {
  return kind === 'insulin_only'
    ? `A las ${clockText(time)}: ${name}. Abrir.`
    : `Comida de las ${clockText(time)}: ${name}. Abrir.`
}

/**
 * What VoiceOver says of a mark of several records (UX-179), each with what
 * it was and its time: "Comida de las 21:00 e insulina de las 21:06.
 * Abrir." Insulin alone of the basal type is "insulina lenta", as on the
 * sheet Anotar.
 */
export function mealGroupLabel(
  records: readonly {
    time: number
    kind: MealMark['kind']
    basal: boolean
  }[],
): string {
  const parts = records.map(
    (record) =>
      `${record.kind !== 'insulin_only' ? 'comida' : record.basal ? 'insulina lenta' : 'insulina'} de las ${clockText(record.time)}`,
  )
  const last = parts.pop() ?? ''
  // "e" before a word that starts with the sound of i.
  const and = last.startsWith('i') ? 'e' : 'y'
  const list = parts.length === 0 ? last : `${parts.join(', ')} ${and} ${last}`
  return `${list.charAt(0).toUpperCase()}${list.slice(1)}. Abrir.`
}

// A workout on the chart (M22, UX-139, UX-140): its bubble and what
// VoiceOver says of it.

type WorkoutSpan = Pick<ChartWorkout, 'started_at' | 'ended_at'>

/** "De 18:10 a 18:52 · 42 min". */
export function workoutSpanText(workout: WorkoutSpan): string {
  const minutes = workoutMinutes(workout.started_at, workout.ended_at)
  return `De ${clockText(Date.parse(workout.started_at))} a ${clockText(Date.parse(workout.ended_at))} · ${durationText(minutes)}`
}

/**
 * What VoiceOver says of the button of a ribbon: "Correr, de 18:10 a
 * 18:52, 42 minutos. Ver detalle."; of several together, "2 ejercicios:
 * 07:10 y 08:00. Ver detalle." (their starts).
 */
export function workoutMarkLabel(
  workouts: readonly (WorkoutSpan & Pick<ChartWorkout, 'activity_type'>)[],
): string {
  const [only] = workouts
  if (workouts.length === 1 && only !== undefined) {
    const minutes = workoutMinutes(only.started_at, only.ended_at)
    return `${workoutName(only.activity_type)}, de ${clockText(Date.parse(only.started_at))} a ${clockText(Date.parse(only.ended_at))}, ${durationSpokenText(minutes)}. Ver detalle.`
  }
  const clocks = workouts.map((workout) =>
    clockText(Date.parse(workout.started_at)),
  )
  const last = clocks.pop() ?? ''
  const list = clocks.length === 0 ? last : `${clocks.join(', ')} y ${last}`
  return `${workouts.length} ejercicios: ${list}. Ver detalle.`
}

/** A piece of a line of text; `strong` ones go in semibold, as the figures. */
export interface TextPart {
  text: string
  strong: boolean
}

/**
 * The line of the workouts under "Glucosa antes y después" (UX-141), in
 * parts so the name stands out like the figures of the other lines:
 * "Ejercicio: **Caminar** de 22:30 a 23:15"; two, joined with "y"; three or
 * more, "Ejercicio: **3**, de 22:30 a 01:10" (the first start and the last
 * end). Null without workouts. Never calories nor distance (UX-143).
 */
export function mealWorkoutsText(
  workouts: readonly (WorkoutSpan & Pick<ChartWorkout, 'activity_type'>)[],
): TextPart[] | null {
  if (workouts.length === 0) return null
  const plain = (text: string): TextPart => ({ text, strong: false })
  const strong = (text: string): TextPart => ({ text, strong: true })
  if (workouts.length <= 2) {
    const parts: TextPart[] = [plain('Ejercicio: ')]
    workouts.forEach((workout, index) => {
      if (index > 0) parts.push(plain(' y '))
      parts.push(
        strong(workoutName(workout.activity_type)),
        plain(
          ` de ${clockText(Date.parse(workout.started_at))} a ${clockText(Date.parse(workout.ended_at))}`,
        ),
      )
    })
    return parts
  }
  const first = Math.min(
    ...workouts.map((workout) => Date.parse(workout.started_at)),
  )
  const last = Math.max(
    ...workouts.map((workout) => Date.parse(workout.ended_at)),
  )
  return [
    plain('Ejercicio: '),
    strong(String(workouts.length)),
    plain(`, de ${clockText(first)} a ${clockText(last)}`),
  ]
}

/** Added to what VoiceOver says of a reading during a workout: "durante Correr". */
export function chartDuringText(name: string): string {
  return `durante ${name}`
}
