import { useId } from 'react'
import {
  chartBridges,
  chartSegments,
  chartTop,
  chartY,
  type ChartPoint,
  type GlucoseRange,
} from '../glucoseChart.ts'
import type { RangePart } from '../../../lib/glucoseRange.ts'
import { ChartScale } from './glucoseChart/ChartScale.tsx'
import { LEFT, RIGHT, TOP } from './glucoseChart/chartLayout.ts'
import { GlucoseLine } from './glucoseChart/GlucoseLine.tsx'
import { useBoxSize } from './glucoseChart/useBoxSize.ts'

/** Every 15 minutes, like the sensor. */
const STEP_MS = 15 * 60 * 1000

/** The height of the example (UX-176), lower than the real charts. */
const HEIGHT = 120

/** Air under the plot: there is no axis of hours. */
const BOTTOM = 8

/**
 * An invented curve of 6 hours (made up, not anybody's readings): it goes up
 * across the band, comes down under the red line and back, so any range
 * of the bounds shows its band and its red part.
 */
const SAMPLE_MGDL = [
  120, 135, 155, 178, 200, 218, 226, 214, 192, 166, 140, 116, 96, 82, 70, 60,
  54, 52, 58, 68, 82, 98, 112, 122, 128,
]

/** The curve as points; the times only space them, they are not of today. */
const POINTS: ChartPoint[] = SAMPLE_MGDL.map((mgdl, index) => ({
  time: index * STEP_MS,
  mgdl,
}))
const LAST_TIME = (SAMPLE_MGDL.length - 1) * STEP_MS
const SEGMENTS = chartSegments(POINTS)
const BRIDGES = chartBridges(POINTS)
const SCALE_TOP = chartTop(POINTS)

/**
 * The chart of example of "Rango objetivo" and "Glucosa baja" (UX-164,
 * UX-176): the band and the line of the app's chart, 120 px tall, with an
 * invented curve and the range being typed; no hours, no point of now and
 * nothing to touch, so it does not pass for the real glucose. "Ejemplo"
 * goes inside, top right. It lives here because the chart is of this
 * feature; Configuración gets it from the router (src/router.tsx), so
 * neither feature imports the other. In "Glucosa baja" the axis shows only
 * the number of the red line, the one being changed.
 */
export function RangeSampleChart({
  range,
  marks,
}: {
  range: GlucoseRange
  marks: RangePart
}) {
  const clipId = useId()
  const [boxRef, box] = useBoxSize<HTMLDivElement>({
    width: 360,
    height: HEIGHT,
  })
  const plotW = box.width - LEFT - RIGHT
  const plotH = box.height - TOP - BOTTOM
  const x = (time: number) => LEFT + (time / LAST_TIME) * plotW
  const y = (mgdl: number) => TOP + chartY(mgdl, SCALE_TOP, plotH)
  return (
    <div
      ref={boxRef}
      role="img"
      aria-label="Ejemplo de cómo se ve el gráfico con este rango."
      className="relative shrink-0"
      style={{ height: HEIGHT }}
    >
      <svg
        viewBox={`0 0 ${box.width} ${box.height}`}
        aria-hidden="true"
        className="absolute inset-0 block size-full"
      >
        <ChartScale
          plotW={plotW}
          top={SCALE_TOP}
          compact
          y={y}
          bandTop={y(range.high)}
          bandBottom={y(range.low)}
          range={range}
          marks={marks}
        />
        <GlucoseLine
          segments={SEGMENTS}
          bridges={BRIDGES}
          x={x}
          y={y}
          lowY={y(range.lowLine)}
          lowLine={range.lowLine}
          box={box}
          clipId={clipId}
        />
      </svg>
      <span
        aria-hidden="true"
        className="absolute top-0 right-4 rounded-full bg-surface/90 px-2 text-xs text-ink-soft"
      >
        Ejemplo
      </span>
    </div>
  )
}
