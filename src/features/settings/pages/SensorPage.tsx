import { ChevronLeft } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { LoadingShapes } from '../../../components/LoadingShapes.tsx'
import { Notice } from '../../../components/Notice.tsx'
import { backLink, pageTitle } from '../../../components/styles.ts'
import {
  GlucoseError,
  LIBRE_DISCONNECTED_MESSAGE,
} from '../../../lib/errors.ts'
import { useLatestGlucose } from '../../../lib/glucose.ts'
import { SensorConnectForm } from '../components/SensorConnectForm.tsx'
import { SensorConnected } from '../components/SensorConnected.tsx'
import { useConnectLibre } from '../queries.ts'
import {
  knownConnection,
  sensorStatus,
  sensorView,
  type VisitResult,
} from '../sensor.ts'
import type { ReadingAgo } from '../types.ts'

/** Hoy opens this screen with this navigation state (UX-202, UX-203). */
function cameFromToday(state: unknown): boolean {
  return (
    typeof state === 'object' &&
    state !== null &&
    'from' in state &&
    state.from === 'today'
  )
}

/**
 * Sensor de glucosa (`/settings/sensor`, spec §6.8, UX-198 to UX-201):
 * connecting, changing and disconnecting the LibreLink account. Whether it
 * is connected comes from the read of the last glucose, shared with Hoy;
 * what connecting or disconnecting gave in this visit wins over it. A 401
 * goes to the login through the query client, like the rest.
 * `readingAgo` is the "hace 3 min" of features/meals, given by the router.
 */
export function SensorPage({ readingAgo }: { readingAgo: ReadingAgo }) {
  const fromToday = cameFromToday(useLocation().state)
  const glucose = useLatestGlucose({ live: false })
  const connect = useConnectLibre()
  // What connecting or disconnecting gave in this visit: from it on, the
  // screen shows it, whatever the read of the glucose says while it
  // reloads.
  const [result, setResult] = useState<VisitResult | null>(null)
  // Why the last try failed (nothing was saved), kept here because the
  // mutation is reset as soon as it ends.
  const [connectError, setConnectError] = useState<unknown>(null)

  // Whether the account is connected, as last known: connecting resets the
  // read of the glucose, and the form must not give way to the gray shapes
  // (losing what was typed) while it loads again after a failed try.
  const known = knownConnection(sensorStatus(glucose.data, glucose.error))
  const [lastKnown, setLastKnown] = useState(known)
  if (known !== null && known !== lastKnown) setLastKnown(known)

  const view = sensorView(result, known, lastKnown)

  // Each result resets the mutation at once, so the password does not stay
  // in its cache (useConnectLibre).
  function handleConnect(
    email: string,
    password: string,
    onSaved?: () => void,
  ) {
    setConnectError(null)
    connect.mutate(
      { email, password },
      {
        onSuccess: () => {
          connect.reset()
          setResult('connected')
          onSaved?.()
        },
        onError: (error) => {
          connect.reset()
          // The account is right and saved, with a step left in LibreLinkUp.
          if (
            error instanceof GlucoseError &&
            error.code === 'GLUCOSE_ACTION_NEEDED'
          ) {
            setResult('actionNeeded')
            onSaved?.()
          } else {
            setConnectError(error)
          }
        },
      },
    )
  }

  function resetConnectError() {
    setConnectError(null)
  }

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Link to={fromToday ? '/' : '/settings'} className={backLink}>
          <ChevronLeft aria-hidden="true" className="shrink-0" />
          {fromToday ? 'Hoy' : 'Configuración'}
        </Link>
        <h1 className={pageTitle}>Sensor de glucosa</h1>
        <p className="text-base text-ink">
          Tu glucosa aparece en Hoy, para tenerla a mano. No cambia la dosis.
          {view === 'disconnected' &&
            ' Por ahora, con el sensor FreeStyle Libre y su app, LibreLink.'}
        </p>
      </div>

      {view === 'loading' && <LoadingShapes shapes={['h-48', 'h-32']} />}
      {view === 'connected' && (
        <SensorConnected
          justConnected={result === 'disconnected' ? null : result}
          reading={glucose.data}
          error={glucose.error}
          readAt={glucose.dataUpdatedAt}
          readingAgo={readingAgo}
          connectPending={connect.isPending}
          connectError={connectError}
          onConnect={handleConnect}
          onConnectEdit={resetConnectError}
          onDisconnected={() => {
            // Without waiting for the read of the glucose again.
            connect.reset()
            setConnectError(null)
            setResult('disconnected')
          }}
        />
      )}
      {view === 'disconnected' && (
        <>
          {result === 'disconnected' && (
            <Notice tone="success" role="status">
              <p>{LIBRE_DISCONNECTED_MESSAGE}</p>
            </Notice>
          )}
          <SensorConnectForm
            pending={connect.isPending}
            error={connectError}
            onConnect={handleConnect}
            onEdit={resetConnectError}
          />
        </>
      )}
    </section>
  )
}
