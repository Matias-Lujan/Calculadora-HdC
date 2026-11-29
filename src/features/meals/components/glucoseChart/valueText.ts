import {
  chartGapText,
  chartMealText,
  chartReadingValueText,
} from '../../glucose.ts'
import type { ChartPick, ChartPoint } from '../../glucoseChart.ts'

/** What VoiceOver says of the slider: the picked reading, or the last. */
export function valueText(
  pick: ChartPick | null,
  meal: number | null,
  last: ChartPoint | undefined,
): string | undefined {
  const withMeal = (text: string) =>
    meal === null ? text : `${text}. ${chartMealText(meal)}`
  if (pick?.kind === 'reading') {
    return withMeal(chartReadingValueText(pick.point.time, pick.point.mgdl))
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
