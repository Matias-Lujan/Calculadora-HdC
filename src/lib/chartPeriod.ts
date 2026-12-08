// The periods of the glucose chart (spec §6.10), shared by the chart
// (features/meals) and the period it opens with in Configuración
// (features/settings, UX-162): a feature does not import another feature's
// internals (CLAUDE.md).

/**
 * A period of the chart (UX-31): a number of hours back from now, or 'day',
 * today since 00:00 in Argentina.
 */
export type ChartPeriod = 6 | 12 | 24 | 'day'

/** The periods to choose on the chart, in the order of the selector. */
export const CHART_PERIODS: readonly ChartPeriod[] = [6, 12, 24, 'day']

/** The period the chart opens with when nothing else says (UX-162). */
export const DEFAULT_CHART_PERIOD: ChartPeriod = 24

/** A period of the selector (UX-31): what it shows and what is heard. */
export function chartPeriodText(period: ChartPeriod): {
  short: string
  spoken: string
} {
  if (period === 'day') return { short: 'Día', spoken: 'Hoy, desde las 0' }
  return { short: `${period} h`, spoken: `${period} horas` }
}

/** The values of `user_settings.chart_default_period` (spec §7.1). */
export const CHART_PERIOD_SETTINGS = ['6', '12', '24', 'day'] as const
export type ChartPeriodSetting = (typeof CHART_PERIOD_SETTINGS)[number]

/** The period of the column as the app uses it. */
export function chartPeriodFromSetting(value: ChartPeriodSetting): ChartPeriod {
  if (value === 'day') return 'day'
  if (value === '6') return 6
  if (value === '12') return 12
  return 24
}

/** The period as the column saves it. */
export function chartPeriodSetting(period: ChartPeriod): ChartPeriodSetting {
  return period === 'day' ? 'day' : `${period}`
}
