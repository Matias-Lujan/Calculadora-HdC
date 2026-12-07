import { clockText } from '../../glucose.ts'
import type { ChartHour } from '../../glucoseChart.ts'
import { FONT, LEFT, TOP } from './chartLayout.ts'

type ChartHoursProps = {
  hours: readonly ChartHour[]
  x: (time: number) => number
  plotW: number
  plotH: number
  /** The height of the drawing, in px. */
  boxHeight: number
  /** The time of the picked reading while a finger is down, or null. */
  pickHour: { x: number; label: string } | null
  /** The window ends now: its time goes at the end of the axis (UX-45). */
  endsNow: boolean
  now: number
}

/** The vertical lines of the hours, their times and the axis. */
export function ChartHours({
  hours,
  x,
  plotW,
  plotH,
  boxHeight,
  pickHour,
  endsNow,
  now,
}: ChartHoursProps) {
  return (
    <>
      {hours.map((hour) => {
        const at = x(hour.time)
        // The ones at the left edge do not go out of the drawing.
        const anchor = at - LEFT < 14 ? 'start' : 'middle'
        return (
          <g key={hour.time}>
            <line
              x1={at}
              x2={at}
              y1={TOP}
              y2={TOP + plotH}
              strokeWidth={1}
              // 00 h, a bit firmer: where the day changes (UX-142).
              strokeOpacity={hour.midnight ? 0.5 : undefined}
              className={hour.midnight ? 'stroke-line-strong' : 'stroke-line'}
            />
            {hour.label !== null && pickHour === null ? (
              <text
                x={at}
                y={boxHeight - 7}
                fontSize={FONT}
                textAnchor={anchor}
                className="fill-ink-soft tabular-nums"
              >
                {hour.label}
              </text>
            ) : null}
          </g>
        )
      })}
      {/* The time of now (UX-45), when the window ends now: "ahora" is
          already said above. While a finger is down, only the time of
          the picked reading (#116). */}
      {pickHour !== null ? (
        <text
          x={pickHour.x}
          y={boxHeight - 7}
          fontSize={FONT}
          textAnchor="middle"
          className="fill-ink font-semibold tabular-nums"
        >
          {pickHour.label}
        </text>
      ) : endsNow ? (
        <text
          x={LEFT + plotW}
          y={boxHeight - 7}
          fontSize={FONT}
          textAnchor="end"
          className="fill-ink-soft tabular-nums"
        >
          {clockText(now)}
        </text>
      ) : null}
      <line
        x1={LEFT}
        x2={LEFT + plotW}
        y1={TOP + plotH}
        y2={TOP + plotH}
        strokeWidth={1}
        className="stroke-line-strong"
      />
    </>
  )
}
