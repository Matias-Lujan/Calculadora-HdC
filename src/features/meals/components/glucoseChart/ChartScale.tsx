import type { ReactNode } from 'react'
import {
  BAND_HIGH_MGDL,
  BAND_LOW_MGDL,
  chartGuides,
} from '../../glucoseChart.ts'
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
  /** Drawn over the fill of the band and under its lines (UX-138). */
  curtain?: ReactNode
}

/**
 * The band from 80 to 170 with its two lines (and, between its fill and
 * its lines, the curtain of the workouts), the guides with their
 * numbers and the numbers of the band, smaller.
 */
export function ChartScale({
  plotW,
  top,
  compact,
  y,
  bandTop,
  bandBottom,
  curtain,
}: ChartScaleProps) {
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
        // A guide too close to 80 or 170 keeps its line, not its label
        // (in the compact one, neither: no line without its number).
        const labeled =
          Math.abs(at - bandTop) >= LABEL_CLEARANCE &&
          Math.abs(at - bandBottom) >= LABEL_CLEARANCE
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
      <AxisLabel soft y={bandTop}>
        {BAND_HIGH_MGDL}
      </AxisLabel>
      <AxisLabel soft y={bandBottom}>
        {BAND_LOW_MGDL}
      </AxisLabel>
    </>
  )
}
