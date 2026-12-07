import type { ChartPoint } from '../../glucoseChart.ts'
import { FONT, LEFT, SMALL_FONT, TOP, pointFill } from './chartLayout.ts'

type ChartDotsProps = {
  /** The lowest and the highest with their number. */
  extremeLabels: readonly { point: ChartPoint; above: boolean }[]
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
      {extremeLabels.map(({ point, above }) => {
        const at = y(point.mgdl)
        // Above the highest and below the lowest, unless it would go
        // out of the plot.
        const labelAbove = above ? at - 8 >= TOP + FONT : at + 18 > TOP + plotH
        return (
          <g key={`${above}`}>
            <circle
              cx={x(point.time)}
              cy={at}
              r={2.5}
              className={pointFill(point.mgdl, lowLine)}
            />
            <text
              x={Math.min(
                LEFT + plotW - 12,
                Math.max(LEFT + 12, x(point.time)),
              )}
              y={labelAbove ? at - 8 : at + 18}
              fontSize={SMALL_FONT}
              textAnchor="middle"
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
