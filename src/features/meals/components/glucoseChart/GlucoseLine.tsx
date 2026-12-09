import {
  monotonePath,
  type ChartBridge,
  type ChartPoint,
} from '../../glucoseChart.ts'
import { pointFill } from './chartLayout.ts'
import type { BoxSize } from './useBoxSize.ts'

type GlucoseLineProps = {
  segments: readonly ChartPoint[][]
  bridges: readonly ChartBridge[]
  x: (time: number) => number
  y: (mgdl: number) => number
  /** Where the user's red line is, in px. */
  lowY: number
  /** The user's red line, in mg/dL. */
  lowLine: number
  box: BoxSize
  clipId: string
}

/**
 * The line of the readings, cut where they are missing (a dotted bridge
 * hints at the gap), red under the user's red line (#119): drawn twice, each cut at it. A
 * piece of a single reading is a point.
 */
export function GlucoseLine({
  segments,
  bridges,
  x,
  y,
  lowY,
  lowLine,
  box,
  clipId,
}: GlucoseLineProps) {
  return (
    <>
      {bridges.map(({ from, to }) => (
        <line
          key={from.time}
          x1={x(from.time) + 4}
          x2={x(to.time) - 4}
          y1={y(from.mgdl)}
          y2={y(from.mgdl)}
          strokeWidth={1}
          strokeDasharray="2 4"
          className="stroke-line-strong"
        />
      ))}

      <defs>
        <clipPath id={`${clipId}-above`}>
          <rect x={0} y={0} width={box.width} height={lowY} />
        </clipPath>
        <clipPath id={`${clipId}-below`}>
          <rect
            x={0}
            y={lowY}
            width={box.width}
            height={Math.max(0, box.height - lowY)}
          />
        </clipPath>
      </defs>
      {(['above', 'below'] as const).map((side) => (
        <g key={side} clipPath={`url(#${clipId}-${side})`}>
          {segments.map((segment) =>
            segment.length < 2 ? null : (
              <path
                key={segment[0]?.time}
                d={monotonePath(
                  segment.map((point) => ({
                    x: x(point.time),
                    y: y(point.mgdl),
                  })),
                )}
                fill="none"
                strokeWidth={2.25}
                strokeLinejoin="round"
                strokeLinecap="round"
                className={
                  side === 'above'
                    ? 'stroke-glucose-line'
                    : 'stroke-glucose-low'
                }
              />
            ),
          )}
        </g>
      ))}
      {segments.map((segment) =>
        segment.length === 1 && segment[0] !== undefined ? (
          <circle
            key={segment[0].time}
            cx={x(segment[0].time)}
            cy={y(segment[0].mgdl)}
            r={2.5}
            className={pointFill(segment[0].mgdl, lowLine)}
          />
        ) : null,
      )}
    </>
  )
}
