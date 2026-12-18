import { ChevronLeft } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { LoadingShapes } from '../../../components/LoadingShapes.tsx'
import { Notice } from '../../../components/Notice.tsx'
import {
  backLink,
  button,
  group,
  groupNote,
  pageTitle,
  valueRow,
} from '../../../components/styles.ts'
import {
  DEXCOM_DISCONNECTED_MESSAGE,
  LIBRE_DISCONNECTED_MESSAGE,
  NIGHTSCOUT_DISCONNECTED_MESSAGE,
  NO_SENSOR_NOTE,
} from '../../../lib/errors.ts'
import { useGlucoseOrigin, useLatestGlucose } from '../../../lib/glucose.ts'
import type { GlucoseSource } from '../../../../supabase/functions/glucose-latest/contract.ts'
import {
  SensorConnectSheet,
  type SensorSheetStart,
} from '../components/SensorConnectSheet.tsx'
import { SensorConnected } from '../components/SensorConnected.tsx'
import { knownConnection, sensorStatus, sensorView } from '../sensor.ts'

/** The notice once a sensor is disconnected (UX-219, UX-229). */
function disconnectedMessage(source: GlucoseSource): string {
  switch (source) {
    case 'nightscout':
      return NIGHTSCOUT_DISCONNECTED_MESSAGE
    case 'dexcom':
      return DEXCOM_DISCONNECTED_MESSAGE
    case 'librelink':
      return LIBRE_DISCONNECTED_MESSAGE
  }
}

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
 * Sensor de glucosa (`/settings/sensor`, spec §6.8, UX-210 to UX-220, UX-229, UX-231):
 * without a sensor, "Conectar sensor"; with one, its rows and actions. The
 * sheet of steps connects, changes or connects again a sensor. Whether it
 * is connected comes from the read of the last glucose, shared with Hoy;
 * having disconnected in this visit wins over it. A 401 goes to the login
 * through the query client, like the rest.
 */
export function SensorPage() {
  const fromToday = cameFromToday(useLocation().state)
  const glucose = useLatestGlucose({ live: false })
  const { source, email, site, address, region } = useGlucoseOrigin()
  // The sensor disconnected in this visit, for its notice (UX-219).
  const [disconnected, setDisconnected] = useState<GlucoseSource | null>(null)
  const [sheet, setSheet] = useState<SensorSheetStart | null>(null)
  // What opened the sheet, to give it the focus back when it closes.
  const openerRef = useRef<HTMLElement | null>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)

  // Whether a sensor is connected, as last known: connecting resets the
  // read of the glucose, and the screen must not give way to the gray
  // shapes while it loads again.
  const known = knownConnection(sensorStatus(glucose.data, glucose.error))
  const [lastKnown, setLastKnown] = useState(known)
  if (known !== null && known !== lastKnown) setLastKnown(known)

  const view = sensorView(disconnected !== null, known, lastKnown)
  // As "now" for "Ayer, 18:02" and an old reading: when it was last read.
  const readAt = Math.max(glucose.dataUpdatedAt, glucose.errorUpdatedAt)

  function openSheet(start: SensorSheetStart) {
    const active = document.activeElement
    openerRef.current = active instanceof HTMLElement ? active : null
    // Connecting a sensor ends the notice of the one disconnected.
    setDisconnected(null)
    setSheet(start)
  }

  function closeSheet() {
    setSheet(null)
    // The button may be gone (a sensor was connected): then the title.
    setTimeout(() => {
      const opener = openerRef.current
      if (opener?.isConnected) opener.focus()
      else titleRef.current?.focus()
    })
  }

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Link to={fromToday ? '/' : '/settings'} className={backLink}>
          <ChevronLeft aria-hidden="true" className="shrink-0" />
          {fromToday ? 'Hoy' : 'Configuración'}
        </Link>
        <h1 ref={titleRef} tabIndex={-1} className={pageTitle}>
          Sensor de glucosa
        </h1>
      </div>

      {view === 'loading' && <LoadingShapes shapes={['h-48', 'h-32']} />}
      {view === 'connected' && (
        <SensorConnected
          source={source}
          reading={glucose.data}
          error={glucose.error}
          readAt={readAt}
          email={email}
          site={site}
          address={address}
          region={region}
          onOpen={openSheet}
          onDisconnected={setDisconnected}
        />
      )}
      {view === 'disconnected' && (
        <>
          {disconnected !== null && (
            <Notice tone="success" role="status">
              <p>{disconnectedMessage(disconnected)}</p>
            </Notice>
          )}
          <section className="flex flex-col gap-2">
            <dl className={group}>
              <div className={valueRow.info}>
                <dt className={valueRow.label}>Conexión</dt>
                <dd className={valueRow.value}>No conectado</dd>
              </div>
            </dl>
            <p className={groupNote}>{NO_SENSOR_NOTE}</p>
          </section>
          <button
            type="button"
            className={`${button.primary} w-full`}
            onClick={() => openSheet({ step: 'source', current: null })}
          >
            Conectar sensor
          </button>
        </>
      )}
      {sheet !== null && (
        <SensorConnectSheet start={sheet} onClose={closeSheet} />
      )}
    </section>
  )
}
