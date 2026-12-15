import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { valueRow } from '../../../components/styles.ts'
import { useLatestGlucose } from '../../../lib/glucose.ts'
import { sensorStatus } from '../sensor.ts'

/**
 * The row "Sensor de glucosa" of Configuración (UX-197): opens its screen,
 * with a second line that says how the account is, from the read of the
 * glucose shared with Hoy (without the call every minute). While it is not
 * known, only the name.
 */
export function SensorRow() {
  const glucose = useLatestGlucose({ live: false })
  const status = sensorStatus(glucose.data, glucose.error)

  const label =
    status === 'disconnected'
      ? 'Sensor de glucosa, tu glucosa, en el gráfico de Hoy'
      : status === 'connected'
        ? 'Sensor de glucosa, LibreLink, conectado'
        : status === 'review'
          ? 'Sensor de glucosa, LibreLink, hay que revisarlo'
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
          <span className="text-xs text-ink-soft">
            Tu glucosa, en el gráfico de Hoy
          </span>
        )}
        {status === 'connected' && (
          <span className="text-xs text-ink-soft">LibreLink · Conectado</span>
        )}
        {status === 'review' && (
          <span className="text-xs text-ink-soft">
            LibreLink ·{' '}
            <span className="font-semibold text-warning">Revisar</span>
          </span>
        )}
      </span>
      <ChevronRight aria-hidden="true" className={valueRow.chevron} />
    </Link>
  )
}
