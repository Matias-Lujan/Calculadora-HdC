import { SensorLink } from '../../../components/SensorLink.tsx'
import { useGlucoseOrigin, useLatestGlucose } from '../../../lib/glucose.ts'
import { sensorStatus, sourceName } from '../sensor.ts'

/**
 * The row "Sensor de glucosa" of Configuración (UX-197, UX-221, UX-231): opens its
 * screen, with a second line that says where the glucose is read from and
 * how it is, from the read of the glucose shared with Hoy (without the call
 * every minute). Without a source (the function before M27), LibreLink.
 * While it is not known, only the name.
 */
export function SensorRow() {
  const glucose = useLatestGlucose({ live: false })
  const status = sensorStatus(glucose.data, glucose.error)
  const name = sourceName(useGlucoseOrigin().source)

  return <SensorLink to="/settings/sensor" status={status} sourceName={name} />
}
