import { AXIS_X, BAND_OPACITY, FONT, SMALL_FONT } from './chartLayout.ts'

type AxisLabelProps = { y: number; children: number; soft?: boolean }

/**
 * A value on the left of the chart, left-aligned with "mg/dL". `soft`, for
 * 80 and 170 (#116): smaller and lighter, so the band does not shout.
 */
export function AxisLabel({ y, children, soft = false }: AxisLabelProps) {
  return (
    <text
      x={AXIS_X}
      y={y}
      fontSize={soft ? SMALL_FONT : FONT}
      fillOpacity={soft ? BAND_OPACITY : undefined}
      textAnchor="start"
      dominantBaseline="middle"
      className="fill-ink-soft tabular-nums"
    >
      {children}
    </text>
  )
}
