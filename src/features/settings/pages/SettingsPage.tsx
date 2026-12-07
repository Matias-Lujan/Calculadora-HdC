import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router'
import { LoadingShapes } from '../../../components/LoadingShapes.tsx'
import { Notice } from '../../../components/Notice.tsx'
import {
  backLink,
  button,
  group,
  groupRow,
  groupTitle,
  pageTitle,
} from '../../../components/styles.ts'
import {
  LOAD_ERROR_MESSAGE,
  SIGN_OUT_ERROR_MESSAGE,
} from '../../../lib/errors.ts'
import { useSettings } from '../../../lib/settings.ts'
import { ChartSettings } from '../components/ChartSettings.tsx'
import { InsulinSettings } from '../components/InsulinSettings.tsx'
import { SettingsForm } from '../components/SettingsForm.tsx'
import { useSignOut } from '../queries.ts'
import type { RangeSample } from '../types.ts'

/**
 * Configuración (`/settings`, spec §6.8): opens from Hoy (UX-53, UX-71).
 * Two zones (UX-138): on top, "Para la dosis", in the dark display of the
 * numbers of the dose, with its own "Guardar"; below, the groups of the
 * rest (a `section` with its `h2` each, 24 px apart): "Tus insulinas"
 * and "Gráfico", saved as soon as they are touched (UX-145), and
 * "Cuenta"; and the foot.
 * `RangeSample` is the chart of example of "Tu rango" (UX-144): the chart
 * is of features/meals, so the router gives it.
 */
export function SettingsPage({ RangeSample }: { RangeSample: RangeSample }) {
  const settings = useSettings()
  const signOut = useSignOut()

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
          {/* Above the display, as before (UX-138). It goes as soon as the
              server confirms the save. */}
          {settings.data.max_dose_warning_units === null && (
            <Notice tone="warning">
              <p>
                Para empezar, completá hasta cuántas unidades de rápida avisar.
                Si escribís más que eso, la app te lo marca en el momento, sin
                frenarte.
              </p>
            </Notice>
          )}
          <section
            aria-labelledby="settings-dose"
            className="flex flex-col gap-4 rounded-display border border-transparent bg-display p-4 text-on-display dark:border-line-raised"
          >
            <h2
              id="settings-dose"
              className="text-xs font-semibold tracking-wide text-on-display-soft uppercase"
            >
              Para la dosis
            </h2>
            <SettingsForm saved={settings.data} />
          </section>
          <InsulinSettings saved={settings.data} />
          <ChartSettings saved={settings.data} RangeSample={RangeSample} />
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
        // "Para la dosis": the groups below that need the settings add a
        // shape each.
        <LoadingShapes shapes={['h-80', 'h-28', 'h-48']} />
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
          groups (UX-146): the USDA attribution for the table of foods
          (spec §5.2, §14 #50) and the reminder of what the app is not. */}
      <footer className="flex flex-col gap-2 px-4 text-xs text-ink-soft">
        <p>
          Los valores de la tabla de alimentos son de{' '}
          <a
            href="https://fdc.nal.usda.gov/"
            target="_blank"
            rel="noreferrer"
            className="text-accent underline"
          >
            USDA FoodData Central
          </a>
          , del Departamento de Agricultura de EE. UU. (dominio público).
        </p>
        <p>No es un dispositivo médico.</p>
      </footer>
    </section>
  )
}
