import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router'
import { LoadingShapes } from '../../../components/LoadingShapes.tsx'
import { Notice } from '../../../components/Notice.tsx'
import {
  backLink,
  button,
  group,
  groupNote,
  groupRow,
  groupTitle,
  pageTitle,
} from '../../../components/styles.ts'
import {
  LOAD_ERROR_MESSAGE,
  SIGN_OUT_ERROR_MESSAGE,
} from '../../../lib/errors.ts'
import { useSettings } from '../../../lib/settings.ts'
import { useSession } from '../../../lib/useSession.ts'
import { ChartSettings } from '../components/ChartSettings.tsx'
import { DoseSettings } from '../components/DoseSettings.tsx'
import { InsulinSettings } from '../components/InsulinSettings.tsx'
import { SensorRow } from '../components/SensorRow.tsx'
import { TableSettings } from '../components/TableSettings.tsx'
import { WorkoutKeyCard } from '../components/WorkoutKeyCard.tsx'
import { useSignOut } from '../queries.ts'
import type { RangeSample } from '../types.ts'

/**
 * Configuración (`/settings`, spec §6.8): opens from Hoy (UX-53, UX-71).
 * A list of groups of rows, as the settings of the iPhone (UX-173), each a
 * `section` with its `h2`, 24 px apart: "Dosis", "Insulinas",
 * "Conexiones", "Gráfico", "Tablas de alimentos" and "Cuenta"; and the foot.
 * `RangeSample` is the chart of example of the range (UX-164): the chart
 * is of features/meals, so the router gives it.
 */
export function SettingsPage({ RangeSample }: { RangeSample: RangeSample }) {
  const settings = useSettings()
  const signOut = useSignOut()
  const email = useSession()?.user.email

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Link to="/" className={backLink}>
          <ChevronLeft aria-hidden="true" className="shrink-0" />
          Hoy
        </Link>
        <h1 className={pageTitle}>Configuración</h1>
      </div>

      {/* With data, the form stays even if a later refetch fails, so what
          the user is editing is not lost. The data takes the row of each
          save right away (afterSettingsSaved). */}
      {settings.data !== undefined ? (
        <>
          <DoseSettings saved={settings.data} />
          <InsulinSettings saved={settings.data} />
        </>
      ) : settings.isError ? (
        <div className="flex flex-col gap-3">
          <Notice tone="error" role="alert">
            <p>{LOAD_ERROR_MESSAGE}</p>
          </Notice>
          <button
            type="button"
            className={`${button.secondary} self-start`}
            disabled={settings.isFetching}
            onClick={() => void settings.refetch()}
          >
            Reintentar
          </button>
        </div>
      ) : (
        // One shape for each group that needs the settings, on each side of
        // "Conexiones", which does not: "Dosis" and "Insulinas" here,
        // "Gráfico" and "Tablas de alimentos" after it.
        <LoadingShapes shapes={['h-48', 'h-32']} />
      )}

      {/* What brings data to the chart (UX-197). */}
      <section
        aria-labelledby="settings-connections"
        className="flex flex-col gap-2"
      >
        <h2 id="settings-connections" className={groupTitle}>
          Conexiones
        </h2>
        <div className={group}>
          <SensorRow />
          <WorkoutKeyCard />
        </div>
        <p className={groupNote}>
          Traen datos al gráfico de Hoy. No cambian la dosis.
        </p>
      </section>

      {settings.data !== undefined ? (
        <>
          <ChartSettings saved={settings.data} RangeSample={RangeSample} />
          <TableSettings saved={settings.data} />
        </>
      ) : (
        !settings.isError && <LoadingShapes shapes={['h-60', 'h-40']} />
      )}

      {/* SIGNED_OUT reaches RequireAuth, which goes to the login. */}
      <section
        aria-labelledby="settings-account"
        className="flex flex-col gap-2"
      >
        <h2 id="settings-account" className={groupTitle}>
          Cuenta
        </h2>
        <div className={group}>
          {/* The email the user signed in with (UX-173), only to read. */}
          {email !== undefined && email !== '' && (
            <p className="truncate px-4 py-3.5 text-base text-ink-soft">
              {email}
            </p>
          )}
          <button
            type="button"
            className={groupRow}
            disabled={signOut.isPending}
            onClick={() => signOut.mutate()}
          >
            Cerrar sesión
          </button>
        </div>
        {signOut.isError && (
          <Notice tone="error" role="alert">
            <p>{SIGN_OUT_ERROR_MESSAGE}</p>
          </Notice>
        )}
      </section>

      {/* At the foot, in small (UX-25), 16 px in like the titles of the
          groups (UX-166): the attribution of the tables of foods
          (spec §5.2, §14 #50, M26, M28) and the reminder of what the app is
          not. */}
      <footer className="flex flex-col gap-2 px-4 text-xs text-ink-soft">
        <p>
          Los valores de las tablas de alimentos son de{' '}
          <a
            href="https://fdc.nal.usda.gov/"
            target="_blank"
            rel="noreferrer"
            className="text-accent underline"
          >
            USDA FoodData Central
          </a>
          , del Departamento de Agricultura de EE. UU. (dominio público), de{' '}
          <a
            href="https://ciqual.anses.fr/"
            target="_blank"
            rel="noreferrer"
            className="text-accent underline"
          >
            Ciqual 2025
          </a>
          , de ANSES (Francia), con Licencia Abierta Etalab 2.0, y de{' '}
          <a
            href="https://www.gov.uk/government/publications/composition-of-foods-integrated-dataset-cofid"
            target="_blank"
            rel="noreferrer"
            className="text-accent underline"
          >
            CoFID 2021
          </a>
          , de Public Health England (Reino Unido), con la Open Government
          Licence v3.0.
        </p>
        <p>No es un dispositivo médico.</p>
      </footer>
    </section>
  )
}
