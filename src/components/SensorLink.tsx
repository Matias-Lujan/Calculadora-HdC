import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { valueRow } from './styles.ts'

type Props = {
  to: string
  /** The location state of the screen it opens: where it goes back to. */
  state?: unknown
} & (
  | { status: 'connected' | 'review'; sourceName: string }
  // While it is not known, only the title. The name is not shown.
  | { status: 'disconnected' | 'unknown'; sourceName?: string }
)

/**
 * The row "Sensor de glucosa ›" of a group (UX-197, UX-238), with a second
 * line that says where the glucose is read from and how it is: "No
 * conectado", "LibreLink · Conectado" or "LibreLink · Revisar". VoiceOver
 * reads it as one sentence ("Sensor de glucosa, no conectado").
 */
export function SensorLink({ to, state, status, sourceName }: Props) {
  const label =
    status === 'disconnected'
      ? 'Sensor de glucosa, no conectado'
      : status === 'connected'
        ? `Sensor de glucosa, ${sourceName}, conectado`
        : status === 'review'
          ? `Sensor de glucosa, ${sourceName}, revisar`
          : 'Sensor de glucosa'

  return (
    <Link
      to={to}
      state={state}
      aria-label={label}
      className={`${valueRow.row} min-h-14`}
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-base text-ink">Sensor de glucosa</span>
        {status === 'disconnected' && (
          <span className="text-xs text-ink-soft">No conectado</span>
        )}
        {status === 'connected' && (
          <span className="text-xs text-ink-soft">
            {sourceName} · Conectado
          </span>
        )}
        {status === 'review' && (
          <span className="text-xs text-ink-soft">
            {sourceName} ·{' '}
            <span className="font-semibold text-warning">Revisar</span>
          </span>
        )}
      </span>
      <ChevronRight aria-hidden="true" className={valueRow.chevron} />
    </Link>
  )
}
