import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { valueRow } from '../../../components/styles.ts'
import { useGlucoseOrigin, useLatestGlucose } from '../../../lib/glucose.ts'
import { sensorStatus } from '../sensor.ts'

/**
 * The row "Sensor de glucosa" of Configuración (UX-197, UX-221): opens its
 * screen, with a second line that says where the glucose is read from and
 * how it is, from the read of the glucose shared with Hoy (without the call
 * every minute). Without a source (the function before M27), LibreLink.
 * While it is not known, only the name.
 */
export function SensorRow() {
  const glucose = useLatestGlucose({ live: false })
  const status = sensorStatus(glucose.data, glucose.error)
  const name =
    useGlucoseOrigin().source === 'nightscout' ? 'Nightscout' : 'LibreLink'

  const label =
    status === 'disconnected'
      ? 'Sensor de glucosa, no conectado'
      : status === 'connected'
        ? `Sensor de glucosa, ${name}, conectado`
        : status === 'review'
          ? `Sensor de glucosa, ${name}, revisar`
          : 'Sensor de glucosa'

  return (
    <Link
      to="/settings/sensor"
      aria-label={label}
      className={`${valueRow.row} min-h-14`}
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-base text-ink">Sensor de glucosa</span>
        {status === 'disconnected' && (
          <span className="text-xs text-ink-soft">No conectado</span>
        )}
        {status === 'connected' && (
          <span className="text-xs text-ink-soft">{name} · Conectado</span>
        )}
        {status === 'review' && (
          <span className="text-xs text-ink-soft">
            {name} · <span className="font-semibold text-warning">Revisar</span>
          </span>
        )}
      </span>
      <ChevronRight aria-hidden="true" className={valueRow.chevron} />
    </Link>
  )
}
