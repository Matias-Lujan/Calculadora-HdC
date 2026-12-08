import { parseUserNumber } from '../domain/dose/index.ts'
import type { Settings } from './settings.ts'

/**
 * The user's range (spec §6.10, UX-144): the band, from `low` to `high`
 * mg/dL, and the red line: under `lowLine` the line goes red (#119, like
 * LibreLink), a low apart from the band. The base checks lowLine <= low <
 * high. Shared by the charts (features/meals) and Configuración
 * (features/settings), which edits it.
 */
export type GlucoseRange = { low: number; high: number; lowLine: number }

/**
 * The range of the accounts from before M19 (80 to 170, red line at 70):
 * while the settings load, for the tests, and the one "Volver a…" of
 * Configuración fills in.
 */
export const DEFAULT_GLUCOSE_RANGE: GlucoseRange = {
  low: 80,
  high: 170,
  lowLine: 70,
}

/** The user's range, from the settings row; the default while it loads. */
export function glucoseRange(
  settings:
    | Pick<Settings, 'range_low_mgdl' | 'range_high_mgdl' | 'low_line_mgdl'>
    | undefined,
): GlucoseRange {
  return settings === undefined
    ? DEFAULT_GLUCOSE_RANGE
    : {
        low: settings.range_low_mgdl,
        high: settings.range_high_mgdl,
        lowLine: settings.low_line_mgdl,
      }
}

/** The lowest and the highest number of the range (the checks of the base). */
export const RANGE_MIN_MGDL = 40
export const RANGE_MAX_MGDL = 300

/** The three fields of "Rango objetivo" (UX-144). */
export type RangeField = keyof GlucoseRange

/** What each field has typed, as NumberInput leaves it. */
export type RangeTexts = Record<RangeField, string>

/**
 * What a sheet edits (UX-156): "Rango objetivo", the band (low and high),
 * or "Glucosa baja", the red line. The other part keeps what was saved.
 */
export type RangePart = 'range' | 'lowLine'

/** The fields of each sheet, in order. */
export const RANGE_PART_FIELDS: Record<RangePart, readonly RangeField[]> = {
  range: ['low', 'high'],
  lowLine: ['lowLine'],
}

/**
 * Why a range cannot be saved (UX-144, UX-156). The first three are of one
 * field; LOW_NOT_BELOW_HIGH goes on the end of the band, with its start.
 * A red line above the start of the band goes on the field of the sheet
 * open, the one to change: LINE_ABOVE_LOW on the red line, with the start
 * of the band; LOW_UNDER_LINE on the start of the band, with the red line.
 */
export type RangeError =
  | { code: 'REQUIRED' }
  | { code: 'HAS_COMMA' }
  | { code: 'OUT_OF_BOUNDS' }
  | { code: 'LOW_NOT_BELOW_HIGH'; low: number }
  | { code: 'LINE_ABOVE_LOW'; low: number }
  | { code: 'LOW_UNDER_LINE'; lowLine: number }

type RangeNumber = { value: number } | { error: RangeError }

/**
 * One number of the range: a whole number from 40 to 300 mg/dL. Empty (or
 * only spaces) is REQUIRED; with a comma, HAS_COMMA ("80,5", "80,"); the
 * rest that is not a whole number in bounds, OUT_OF_BOUNDS ("1.500" is
 * 1500).
 */
export function parseRangeNumber(text: string): RangeNumber {
  const trimmed = text.trim()
  if (trimmed === '') return { error: { code: 'REQUIRED' } }
  if (trimmed.includes(',')) return { error: { code: 'HAS_COMMA' } }
  const value = parseUserNumber(trimmed)
  if (
    value === null ||
    !Number.isInteger(value) ||
    value < RANGE_MIN_MGDL ||
    value > RANGE_MAX_MGDL
  ) {
    return { error: { code: 'OUT_OF_BOUNDS' } }
  }
  return { value }
}

export type RangeCheck = {
  /** The range to save or to draw, or null while one field has an error. */
  range: GlucoseRange | null
  /** The error of each field, or null. */
  errors: Record<RangeField, RangeError | null>
}

/**
 * Checks the three fields like the base (the checks of user_settings):
 * each one from 40 to 300, low < high and lowLine <= low. The order of the
 * band is checked only when both numbers are valid, and the red line only
 * when it and the start of the band are; that error goes on the field of
 * `part`, the sheet open (UX-156).
 */
export function checkRange(texts: RangeTexts, part: RangePart): RangeCheck {
  const low = parseRangeNumber(texts.low)
  const high = parseRangeNumber(texts.high)
  const lowLine = parseRangeNumber(texts.lowLine)
  const errors: RangeCheck['errors'] = {
    low: 'error' in low ? low.error : null,
    high: 'error' in high ? high.error : null,
    lowLine: 'error' in lowLine ? lowLine.error : null,
  }
  if ('value' in low && 'value' in high && low.value >= high.value) {
    errors.high = { code: 'LOW_NOT_BELOW_HIGH', low: low.value }
  }
  if ('value' in low && 'value' in lowLine && lowLine.value > low.value) {
    if (part === 'lowLine') {
      errors.lowLine = { code: 'LINE_ABOVE_LOW', low: low.value }
    } else {
      errors.low = { code: 'LOW_UNDER_LINE', lowLine: lowLine.value }
    }
  }
  const range =
    errors.low === null &&
    errors.high === null &&
    errors.lowLine === null &&
    'value' in low &&
    'value' in high &&
    'value' in lowLine
      ? { low: low.value, high: high.value, lowLine: lowLine.value }
      : null
  return { range, errors }
}

/**
 * The errors to show (errors go out when leaving a field, CLAUDE.md): the
 * one of a field once it was left; the order of the band once either of
 * its two numbers was left; the red line above the band once the line or
 * the start of the band was left. Saving leaves all three.
 */
export function shownRangeErrors(
  check: RangeCheck,
  left: ReadonlySet<RangeField>,
): RangeCheck['errors'] {
  const shown = (field: RangeField, partner: RangeField) => {
    const error = check.errors[field]
    if (error === null) return null
    const crossed =
      error.code === 'LOW_NOT_BELOW_HIGH' || error.code === 'LINE_ABOVE_LOW'
    return left.has(field) || (crossed && left.has(partner)) ? error : null
  }
  return {
    low: shown('low', 'low'),
    high: shown('high', 'low'),
    lowLine: shown('lowLine', 'low'),
  }
}
