import { ArrowUpRight, Check, ChevronLeft, Clock } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Confirmation } from '../../../components/Confirmation.tsx'
import { LoadingShapes } from '../../../components/LoadingShapes.tsx'
import { Notice } from '../../../components/Notice.tsx'
import {
  backLink,
  button,
  card,
  enter,
  pageTitle,
} from '../../../components/styles.ts'
import { LOAD_ERROR_MESSAGE, SAVE_ERROR_MESSAGE } from '../../../lib/errors.ts'
import { WORKOUT_SHORTCUT_URL } from '../../../lib/workoutShortcut.ts'
import { workoutSpanText } from '../../../lib/workoutText.ts'
import {
  useLastWorkout,
  useRegenerateWorkoutKey,
  useWorkoutKey,
} from '../queries.ts'

/** How long "Copiada" stays on the button. */
const COPIED_MS = 2000

/** Actions, the free app the shortcut uses to read the workouts. */
const ACTIONS_APP_STORE_URL = 'https://apps.apple.com/app/id1586435171'

/**
 * A step of the list (revision 8, §2): the number in a square, hidden from
 * VoiceOver (the ordered list gives it), and a thin line between steps from
 * where the text starts.
 */
function Step({
  number,
  title,
  text,
  children,
}: {
  number: number
  title: string
  text: string
  children?: ReactNode
}) {
  return (
    <li className="relative grid grid-cols-[28px_1fr] gap-x-3 p-4 not-first:before:absolute not-first:before:top-0 not-first:before:right-0 not-first:before:left-14 not-first:before:border-t not-first:before:border-line">
      <span
        aria-hidden="true"
        className="flex size-7 items-center justify-center rounded-lg bg-accent-soft text-sm font-semibold text-accent tabular-nums"
      >
        {number}
      </span>
      <div className="flex min-w-0 flex-col">
        <h3 className="text-base font-semibold">{title}</h3>
        <p className="mt-1 text-sm text-ink-soft">{text}</p>
        {children}
      </div>
    </li>
  )
}

/** A button that opens another app, with the arrow of "goes outside". */
function OutsideLink({
  href,
  primary,
  children,
}: {
  href: string
  primary?: boolean
  children: ReactNode
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      className={`${primary ? button.primary : button.secondary} mt-3 w-full`}
    >
      {children}
      <ArrowUpRight aria-hidden="true" className="size-[18px] shrink-0" />
    </a>
  )
}

/** One of the two automations of step 5. */
function Automation({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="rounded-control border border-line px-3 py-2.5 text-sm">
      <p className="font-semibold text-ink">{title}</p>
      <p className="text-ink-soft">{detail}</p>
    </div>
  )
}

/**
 * Ejercicio (`/settings/exercise`, spec §6.8, UX-153 and UX-154): how to set
 * up the iPhone shortcut that sends the workouts, in five steps, with the
 * personal key (§9.9). A 401 goes to the login through the query client,
 * like the rest.
 */
export function ExercisePage() {
  const workoutKey = useWorkoutKey()
  const regenerate = useRegenerateWorkoutKey()
  const lastWorkout = useLastWorkout()
  // Whether no workout had arrived when the screen opened, from the first
  // read of this visit (not the cache of Configuración): then one that
  // arrives later shows "Llegó." in step 4 (UX-155).
  const [noneAtOpen, setNoneAtOpen] = useState<boolean>()
  if (
    noneAtOpen === undefined &&
    lastWorkout.isFetchedAfterMount &&
    lastWorkout.data !== undefined
  )
    setNoneAtOpen(lastWorkout.data === null)
  const [confirming, setConfirming] = useState(false)
  const [copied, setCopied] = useState(false)
  const cancelButtonRef = useRef<HTMLButtonElement>(null)
  const anotherButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), COPIED_MS)
    return () => clearTimeout(timer)
  }, [copied])

  // If the clipboard fails, nothing is shown: the key can be selected by
  // hand.
  function copy(key: string) {
    navigator.clipboard.writeText(key).then(
      () => setCopied(true),
      () => undefined,
    )
  }

  function closeConfirmation() {
    setConfirming(false)
    // The box takes the place of the button: once it is back, the focus
    // returns to "Generar otra clave".
    setTimeout(() => anotherButtonRef.current?.focus())
  }

  function generateAnother() {
    closeConfirmation()
    setCopied(false)
    regenerate.mutate()
  }

  const key = workoutKey.data
  const last = lastWorkout.data
  const lastText = last
    ? workoutSpanText(last, lastWorkout.dataUpdatedAt)
    : null
  const saveError = regenerate.isError && (
    <Notice tone="error" role="alert">
      <p>{SAVE_ERROR_MESSAGE}</p>
    </Notice>
  )

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Link to="/settings" className={backLink}>
          <ChevronLeft aria-hidden="true" className="shrink-0" />
          Configuración
        </Link>
        <h1 className={pageTitle}>Ejercicio</h1>
        <p className="text-sm text-ink-soft">
          Cada entrenamiento del Apple Watch aparece solo en el gráfico de Hoy.
          Se configura una vez, en este iPhone. No cambia la dosis.
        </p>
      </div>

      {lastText !== null && (
        <div className={`${card} flex gap-3 ${enter}`}>
          <span
            aria-hidden="true"
            className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-success-soft text-success"
          >
            <Check className="size-4" />
          </span>
          <div className="flex min-w-0 flex-col">
            <p className="font-semibold">Último entrenamiento recibido</p>
            <p className="text-sm text-ink-soft">{lastText}</p>
          </div>
        </div>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="text-xs font-semibold tracking-wide text-ink-soft uppercase">
          Cómo se configura
        </h2>
        <ol className="rounded-card border border-line bg-surface">
          <Step
            number={1}
            title="Instalá la app Actions"
            text="Es gratis. Abrila una vez y, cuando te lo pida, dejala ver tus entrenamientos."
          >
            <OutsideLink href={ACTIONS_APP_STORE_URL}>
              Abrir el App Store
            </OutsideLink>
          </Step>

          <Step
            number={2}
            title="Copiá tu clave"
            text="La vas a pegar en el paso 3."
          >
            {key === undefined ? (
              workoutKey.isError ? (
                <div className="mt-3 flex flex-col gap-3">
                  <Notice tone="error" role="alert">
                    <p>{LOAD_ERROR_MESSAGE}</p>
                  </Notice>
                  <button
                    type="button"
                    className={`${button.secondary} w-full`}
                    disabled={workoutKey.isFetching}
                    onClick={() => void workoutKey.refetch()}
                  >
                    Reintentar
                  </button>
                </div>
              ) : (
                <div className="mt-3">
                  <LoadingShapes shapes={['h-20']} />
                </div>
              )
            ) : key === null ? (
              <>
                <p className="mt-3 text-sm text-ink-soft">
                  Primero creá tu clave.
                </p>
                {saveError && <div className="mt-3">{saveError}</div>}
                <button
                  type="button"
                  className={`${button.secondary} mt-3 w-full`}
                  disabled={regenerate.isPending}
                  onClick={() => regenerate.mutate()}
                >
                  {regenerate.isPending ? 'Creando…' : 'Crear clave'}
                </button>
              </>
            ) : (
              <>
                <p className="mt-3 rounded-control bg-sunken px-3 py-2 font-mono text-base break-all select-all">
                  {key}
                </p>
                <button
                  type="button"
                  className={`${button.secondary} mt-3 w-full`}
                  onClick={() => copy(key)}
                >
                  {copied ? 'Copiada' : 'Copiar'}
                </button>
              </>
            )}
          </Step>

          <Step
            number={3}
            title="Agregá el atajo"
            text="Tocá “Configurar atajo” (“Set Up Shortcut” si tu iPhone está en inglés) y, cuando te pida la clave, pegala."
          >
            {WORKOUT_SHORTCUT_URL === '' ? (
              <p className="mt-3 text-sm text-ink-soft">
                Pronto vas a poder agregarlo desde acá.
              </p>
            ) : (
              <OutsideLink href={WORKOUT_SHORTCUT_URL} primary>
                Abrir el atajo
              </OutsideLink>
            )}
          </Step>

          <Step
            number={4}
            title="Probalo una vez"
            text="En la app Atajos, tocá “Ejercicio a Calculadora HdC”. Si te pide permiso para ver Salud o para conectarse, elegí “Permitir siempre”."
          >
            {last === null && (
              <p className="mt-3 flex gap-2 text-sm text-ink-soft">
                <Clock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                Si entrenaste en las últimas 24 horas, cuando vuelvas lo vas a
                ver acá.
              </p>
            )}
            {noneAtOpen === true && lastText !== null && (
              <p
                role="status"
                className={`mt-3 rounded-control bg-success-soft px-3 py-2.5 text-sm text-success ${enter}`}
              >
                <strong className="font-semibold">Llegó.</strong> {lastText}. Ya
                está en el gráfico de Hoy.
              </p>
            )}
          </Step>

          <Step
            number={5}
            title="Hacé que corra solo"
            text="En Atajos, en Automatización, creá estas dos con el atajo y elegí “Ejecutar de inmediato”:"
          >
            <div className="mt-3 flex flex-col gap-2">
              <Automation
                title="Al terminar un entrenamiento"
                detail="Entrenamiento → Termina → Cualquiera"
              />
              <Automation
                title="Al abrir WhatsApp"
                detail="Manda lo que quedó pendiente si el iPhone estaba bloqueado. Sirve cualquier app que abras seguido."
              />
            </div>
          </Step>
        </ol>

        {/* With a key, at the end, outside the card of the steps (UX-156). */}
        {typeof key === 'string' && (
          <div className="flex flex-col gap-3">
            {saveError}
            {confirming ? (
              <Confirmation focusRef={cancelButtonRef}>
                <p className="font-semibold">¿Generar otra clave?</p>
                <p>
                  El atajo deja de mandar tus entrenamientos hasta que le pongas
                  la nueva: en Atajos, mantené apretado “Ejercicio a Calculadora
                  HdC”, tocá “Editar” y cambiá la clave vieja por la nueva.
                </p>
                <div className="flex flex-col gap-3">
                  <button
                    type="button"
                    className={`${button.secondary} w-full`}
                    onClick={generateAnother}
                  >
                    Generar otra
                  </button>
                  <button
                    ref={cancelButtonRef}
                    type="button"
                    className={`${button.secondary} w-full`}
                    onClick={closeConfirmation}
                  >
                    Cancelar
                  </button>
                </div>
              </Confirmation>
            ) : (
              <button
                ref={anotherButtonRef}
                type="button"
                className={`${button.text} mt-2 self-start`}
                disabled={regenerate.isPending}
                onClick={() => setConfirming(true)}
              >
                {regenerate.isPending ? 'Generando…' : 'Generar otra clave'}
              </button>
            )}
          </div>
        )}
      </section>
    </section>
  )
}
