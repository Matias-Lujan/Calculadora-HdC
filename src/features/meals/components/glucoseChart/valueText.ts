import {
  chartDuringText,
  chartGapText,
  chartMealText,
  chartReadingValueText,
} from '../../glucose.ts'
import type { ChartPick, ChartPoint } from '../../glucoseChart.ts'

/**
 * What VoiceOver says of the slider: the picked reading, or the last. A
 * reading during a workout adds "durante Correr" (`during`, its name,
 * UX-140).
 */
export function valueText(
  pick: ChartPick | null,
  meal: number | null,
  last: ChartPoint | undefined,
  during: string | null = null,
): string | undefined {
  const withMeal = (text: string) =>
    meal === null ? text : `${text}. ${chartMealText(meal)}`
  if (pick?.kind === 'reading') {
    const reading = chartReadingValueText(pick.point.time, pick.point.mgdl)
    return withMeal(
      during === null ? reading : `${reading}, ${chartDuringText(during)}`,
    )
  }
  if (pick?.kind === 'gap') {
    return withMeal(
      chartGapText(pick.before?.time ?? null, pick.after?.time ?? null),
    )
  }
  return last === undefined
    ? undefined
    : chartReadingValueText(last.time, last.mgdl)
}
