import type { ChartPoint } from '../../glucoseChart.ts'
import { FONT, LEFT, SMALL_FONT, TOP, pointFill } from './chartLayout.ts'

type ChartDotsProps = {
  /** The lowest and the highest with their number. */
  extremeLabels: readonly {
    point: ChartPoint
    above: boolean
    /** The readings next to it, if any: where the line goes on each side. */
    before: number | undefined
    after: number | undefined
  }[]
  /** Points without number: the ones of the chart of a meal. */
  dots: readonly ChartPoint[]
  /** The big point of now, if it goes. */
  nowPoint: ChartPoint | undefined
  /** The last reading is old: the point of now goes hollow. */
  lastStale: boolean
  x: (time: number) => number
  y: (mgdl: number) => number
  plotW: number
  plotH: number
  /** The user's red line, in mg/dL: the points under it go red. */
  lowLine: number
}

/**
 * The points over the line: the lowest and the highest with their number,
 * the ones without number and the point of now.
 */
export function ChartDots({
  extremeLabels,
  dots,
  nowPoint,
  lastStale,
  x,
  y,
  plotW,
  plotH,
  lowLine,
}: ChartDotsProps) {
  return (
    <>
      {extremeLabels.map(({ point, above, before, after }) => {
        const at = y(point.mgdl)
        const cx = x(point.time)
        // Above the highest and below the lowest, if it fits in the plot.
        const fits = above ? at - 8 >= TOP + FONT : at + 18 <= TOP + plotH
        // If not, beside the point, on the side where the line goes away
        // the most (it never crosses the number there), at the height of
        // the point but toward its outside: the number of a highest stays
        // over the line, the one of a lowest under it.
        const drop = (other: number | undefined) =>
          other === undefined ? Infinity : Math.abs(point.mgdl - other)
        const width = String(point.mgdl).length * SMALL_FONT * 0.6
        const leftFits = cx - 6 - width >= LEFT
        const rightFits = cx + 6 + width <= LEFT + plotW
        const toLeft = leftFits && (!rightFits || drop(before) > drop(after))
        const text = fits
          ? {
              x: Math.min(LEFT + plotW - 12, Math.max(LEFT + 12, cx)),
              y: above ? at - 8 : at + 18,
              anchor: 'middle' as const,
            }
          : {
              x: toLeft ? cx - 6 : cx + 6,
              y: above ? at - 2 : at + SMALL_FONT,
              anchor: toLeft ? ('end' as const) : ('start' as const),
            }
        return (
          <g key={above ? 'highest' : 'lowest'}>
            <circle
              cx={cx}
              cy={at}
              r={2.5}
              className={pointFill(point.mgdl, lowLine)}
            />
            <text
              x={text.x}
              y={text.y}
              fontSize={SMALL_FONT}
              textAnchor={text.anchor}
              className="fill-ink-soft tabular-nums"
            >
              {point.mgdl}
            </text>
          </g>
        )
      })}

      {dots
        .filter(
          (point, index, all) =>
            all.findIndex((other) => other.time === point.time) === index,
        )
        .map((point) => (
          <circle
            key={point.time}
            cx={x(point.time)}
            cy={y(point.mgdl)}
            r={2.5}
            className={pointFill(point.mgdl, lowLine)}
          />
        ))}

      {nowPoint !== undefined ? (
        <circle
          cx={x(nowPoint.time)}
          cy={y(nowPoint.mgdl)}
          r={6}
          strokeWidth={2}
          className={
            lastStale
              ? 'fill-surface stroke-ink-soft'
              : `${pointFill(nowPoint.mgdl, lowLine)} stroke-surface`
          }
        />
      ) : null}
    </>
  )
}
