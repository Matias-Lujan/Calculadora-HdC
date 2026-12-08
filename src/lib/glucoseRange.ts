import { parseUserNumber } from '../domain/dose/index.ts'
import type { Settings } from './settings.ts'

/**
 * The red line: under 70 mg/dL the line goes red (#119, like LibreLink), a
 * low apart from the band. It is the same for everybody, not a setting:
 * the column low_line_mgdl stays in the base, but the app does not read it.
 */
export const LOW_LINE_MGDL = 70

/**
 * The user's range (spec §6.10, UX-164): the band, from `low` to `high`
 * mg/dL, and the red line, always LOW_LINE_MGDL. Shared by the charts
 * (features/meals) and Configuración (features/settings), which edits the
 * band.
 */
export type GlucoseRange = { low: number; high: number; lowLine: number }

/**
 * The range of the accounts from before M19 (80 to 170): while the
 * settings load and for the tests.
 */
export const DEFAULT_GLUCOSE_RANGE: GlucoseRange = {
  low: 80,
  high: 170,
  lowLine: LOW_LINE_MGDL,
}

/** The user's range, from the settings row; the default while it loads. */
export function glucoseRange(
  settings: Pick<Settings, 'range_low_mgdl' | 'range_high_mgdl'> | undefined,
): GlucoseRange {
  return settings === undefined
    ? DEFAULT_GLUCOSE_RANGE
    : {
        low: settings.range_low_mgdl,
        high: settings.range_high_mgdl,
        lowLine: LOW_LINE_MGDL,
      }
}

/** The lowest and the highest number of the range (the checks of the base). */
export const RANGE_MIN_MGDL = 40
export const RANGE_MAX_MGDL = 300

/** The two fields of "Rango objetivo" (UX-164). */
export type RangeField = 'low' | 'high'

/** What each field has typed, as NumberInput leaves it. */
export type RangeTexts = Record<RangeField, string>

/**
 * Why a range cannot be saved (UX-164). The first three are of one field;
 * LOW_NOT_BELOW_HIGH goes on the end of the band, with its start, and
 * LOW_UNDER_LINE on the start of the band, under the red line (70).
 */
export type RangeError =
  | { code: 'REQUIRED' }
  | { code: 'HAS_COMMA' }
  | { code: 'OUT_OF_BOUNDS' }
  | { code: 'LOW_NOT_BELOW_HIGH'; low: number }
  | { code: 'LOW_UNDER_LINE' }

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
 * Checks the two fields like the base (the checks of user_settings): each
 * one from 40 to 300, the start of the band not under the red line (70)
 * and low < high. The order of the band is checked only when both numbers
 * are valid.
 */
export function checkRange(texts: RangeTexts): RangeCheck {
  const low = parseRangeNumber(texts.low)
  const high = parseRangeNumber(texts.high)
  const errors: RangeCheck['errors'] = {
    low: 'error' in low ? low.error : null,
    high: 'error' in high ? high.error : null,
  }
  if ('value' in low && low.value < LOW_LINE_MGDL) {
    errors.low = { code: 'LOW_UNDER_LINE' }
  }
  if ('value' in low && 'value' in high && low.value >= high.value) {
    errors.high = { code: 'LOW_NOT_BELOW_HIGH', low: low.value }
  }
  const range =
    errors.low === null &&
    errors.high === null &&
    'value' in low &&
    'value' in high
      ? { low: low.value, high: high.value, lowLine: LOW_LINE_MGDL }
      : null
  return { range, errors }
}

/**
 * The errors to show (errors go out when leaving a field, CLAUDE.md): the
 * one of a field once it was left, and the order of the band once either
 * of its two numbers was left. Saving leaves both.
 */
export function shownRangeErrors(
  check: RangeCheck,
  left: ReadonlySet<RangeField>,
): RangeCheck['errors'] {
  const high = check.errors.high
  return {
    low: left.has('low') ? check.errors.low : null,
    high:
      high !== null &&
      (left.has('high') ||
        (high.code === 'LOW_NOT_BELOW_HIGH' && left.has('low')))
        ? high
        : null,
  }
}
