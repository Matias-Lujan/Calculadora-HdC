import type { MarkGroup } from '../../glucoseChart.ts'
import {
  MARK_R,
  TOP,
  WIDE_MARK_EXTRA,
  isMixedMark,
  type LaneMeal,
} from './chartLayout.ts'

type MealLinesProps = {
  groups: readonly MarkGroup[]
  /** The time of each meal of the lane, in its order. */
  marks: readonly number[]
  laneMeals: readonly LaneMeal[]
  currentMealId: string | undefined
  x: (time: number) => number
  plotH: number
  /** Where the vertical line of the pick is across, or null. */
  pickX: number | null
}

/**
 * From the lane down to the axis: dashed for each meal, solid in accent
 * for the meal of the detail (UX-56), and the bracket under a grouped
 * mark.
 */
export function MealLines({
  groups,
  marks,
  laneMeals,
  currentMealId,
  x,
  plotH,
  pickX,
}: MealLinesProps) {
  // The lines of the other meals first and the one of this meal last, so
  // a dashed line never covers it (also when its mark is grouped).
  const orderedLaneMeals = [
    ...laneMeals.filter((laneMeal) => laneMeal.id !== currentMealId),
    ...laneMeals.filter((laneMeal) => laneMeal.id === currentMealId),
  ]

  // Under a grouped mark, a stroke at the foot of the lane from the first
  // to the last line of its meals (┬), so the mark sits on them; not for
  // lines closer than the width of the mark (28 px, 48 px the wide one): then the bracket and
  // the two lines would read as a dashed box.
  const brackets = groups.flatMap((group) => {
    const xs = group.members.flatMap((index) => {
      const time = marks[index]
      return time === undefined ? [] : [x(time)]
    })
    const from = Math.min(...xs)
    const to = Math.max(...xs)
    const wide = isMixedMark(
      group.members.flatMap((index) => laneMeals[index] ?? []),
    )
    const width = 2 * (MARK_R + (wide ? WIDE_MARK_EXTRA : 0))
    return xs.length > 1 && to - from >= width ? [{ from, to }] : []
  })

  // A meal line closer than 32 px to the finger's would read as a double
  // line.
  const lineHidden = (time: number) =>
    pickX !== null && Math.abs(x(time) - pickX) < 32

  return (
    <>
      {brackets.map(({ from, to }) => (
        <line
          key={from}
          x1={from}
          x2={to}
          y1={0.5}
          y2={0.5}
          strokeWidth={1}
          className="stroke-line-strong"
        />
      ))}
      {orderedLaneMeals.map((laneMeal) =>
        lineHidden(laneMeal.time) ? null : laneMeal.id === currentMealId ? (
          <line
            key={laneMeal.id}
            x1={x(laneMeal.time)}
            x2={x(laneMeal.time)}
            y1={0}
            y2={TOP + plotH}
            strokeWidth={1.5}
            className="stroke-accent"
          />
        ) : (
          <line
            key={laneMeal.id}
            x1={x(laneMeal.time)}
            x2={x(laneMeal.time)}
            y1={0}
            y2={TOP + plotH}
            strokeWidth={1}
            strokeDasharray="3 3"
            className="stroke-line-strong/60"
          />
        ),
      )}
    </>
  )
}
