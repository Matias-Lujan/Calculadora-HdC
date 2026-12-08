import type { ReactNode } from 'react'
import type { RangePart } from '../../../../lib/glucoseRange.ts'
import { chartGuides, type GlucoseRange } from '../../glucoseChart.ts'
import { AxisLabel } from './AxisLabel.tsx'
import { LABEL_CLEARANCE, LEFT } from './chartLayout.ts'

type ChartScaleProps = {
  plotW: number
  /** The top of the scale, in mg/dL. */
  top: number
  compact: boolean
  y: (mgdl: number) => number
  bandTop: number
  bandBottom: number
  /** The user's range: the numbers of the band. */
  range: GlucoseRange
  /**
   * Which numbers go on the axis: the band's (the default), or only the red
   * line's (the example of "Glucosa baja").
   */
  marks?: RangePart
  /** Drawn over the fill of the band and under its lines (UX-138). */
  curtain?: ReactNode
}

/**
 * The user's band with its two lines (and, between its fill and its lines,
 * the curtain of the workouts), the guides with their
 * numbers and the numbers of the band, smaller.
 */
export function ChartScale({
  plotW,
  top,
  compact,
  y,
  bandTop,
  bandBottom,
  range,
  marks = 'range',
  curtain,
}: ChartScaleProps) {
  const labels =
    marks === 'range'
      ? [
          { at: bandTop, mgdl: range.high },
          { at: bandBottom, mgdl: range.low },
        ]
      : [{ at: y(range.lowLine), mgdl: range.lowLine }]
  return (
    <>
      <rect
        x={LEFT}
        y={bandTop}
        width={plotW}
        height={bandBottom - bandTop}
        className="fill-glucose-range"
      />
      {curtain}
      {[bandTop, bandBottom].map((at) => (
        <line
          key={at}
          x1={LEFT}
          x2={LEFT + plotW}
          y1={at}
          y2={at}
          strokeWidth={1.5}
          className="stroke-glucose-range-line"
        />
      ))}

      {chartGuides(top, compact ? 100 : 50).map((mgdl) => {
        const at = y(mgdl)
        // A guide too close to a number of the band keeps its line, not its label
        // (in the compact one, neither: no line without its number).
        const labeled = labels.every(
          (label) => Math.abs(at - label.at) >= LABEL_CLEARANCE,
        )
        if (compact && !labeled) return null
        return (
          <g key={mgdl}>
            <line
              x1={LEFT}
              x2={LEFT + plotW}
              y1={at}
              y2={at}
              strokeWidth={1}
              className="stroke-line"
            />
            {labeled ? <AxisLabel y={at}>{mgdl}</AxisLabel> : null}
          </g>
        )
      })}
      {labels.map((label) => (
        <AxisLabel key={label.mgdl} soft y={label.at}>
          {label.mgdl}
        </AxisLabel>
      ))}
    </>
  )
}
