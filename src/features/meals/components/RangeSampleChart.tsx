import { useMemo, useState } from 'react'
import { HOUR_MS, type GlucoseRange } from '../glucoseChart.ts'
import { GlucoseChart } from './GlucoseChart.tsx'

/** Every 15 minutes, like the sensor. */
const STEP_MS = 15 * 60 * 1000

/**
 * An invented curve of 6 hours (made up, not anybody's readings): it goes up
 * across the band, comes down under the red line and back, so any range
 * of the bounds shows its band and its red part.
 */
const SAMPLE_MGDL = [
  120, 135, 155, 178, 200, 218, 226, 214, 192, 166, 140, 116, 96, 82, 70, 60,
  54, 52, 58, 68, 82, 98, 112, 122, 128,
]

/**
 * The chart of example of "Rango objetivo" (UX-144): the same chart of the app,
 * 180 px tall, with an invented curve and the range being typed. It lives
 * here because the chart is of this feature; Configuración gets it from the
 * router (src/router.tsx), so neither feature imports the other.
 */
export function RangeSampleChart({ range }: { range: GlucoseRange }) {
  const [now] = useState(() => Date.now())
  const readings = useMemo(
    () =>
      SAMPLE_MGDL.map((mgdl, index) => ({
        measured_at: new Date(
          now - (SAMPLE_MGDL.length - 1 - index) * STEP_MS,
        ).toISOString(),
        mgdl,
      })),
    [now],
  )
  return (
    <GlucoseChart
      readings={readings}
      meals={[]}
      now={now}
      windowMs={6 * HOUR_MS}
      height={180}
      range={range}
      showExtremes={false}
      markState={{ back: 'glucose' }}
      description="Ejemplo de cómo se ve el gráfico con este rango."
    />
  )
}
