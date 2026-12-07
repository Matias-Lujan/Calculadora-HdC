import { useEffect, useRef, useState } from 'react'
import { Confirmation } from '../../../components/Confirmation.tsx'
import { LoadingShapes } from '../../../components/LoadingShapes.tsx'
import { Notice } from '../../../components/Notice.tsx'
import { button, card, cardTitle } from '../../../components/styles.ts'
import { LOAD_ERROR_MESSAGE, SAVE_ERROR_MESSAGE } from '../../../lib/errors.ts'
import { useRegenerateWorkoutKey, useWorkoutKey } from '../queries.ts'

/** How long "Copiada" stays on the button. */
const COPIED_MS = 2000

/**
 * The personal key of the exercise shortcut (spec §6.8, §9.9): the user
 * creates it, copies it into the iPhone shortcut and can generate another.
 * A 401 goes to the login through the query client, like the rest.
 */
export function WorkoutKeyCard() {
  const workoutKey = useWorkoutKey()
  const regenerate = useRegenerateWorkoutKey()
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
    // The box takes the place of the buttons: once they are back, the
    // focus returns to "Generar otra".
    setTimeout(() => anotherButtonRef.current?.focus())
  }

  function generateAnother() {
    closeConfirmation()
    setCopied(false)
    regenerate.mutate()
  }

  const key = workoutKey.data

  return (
    <section className={`flex flex-col gap-3 ${card}`}>
      <h2 className={cardTitle}>Ejercicio</h2>

      {key === undefined ? (
        workoutKey.isError ? (
          <div className="flex flex-col gap-3">
            <Notice tone="error" role="alert">
              <p>{LOAD_ERROR_MESSAGE}</p>
            </Notice>
            <button
              type="button"
              className={`${button.secondary} self-start`}
              disabled={workoutKey.isFetching}
              onClick={() => void workoutKey.refetch()}
            >
              Reintentar
            </button>
          </div>
        ) : (
          <LoadingShapes shapes={['h-20']} />
        )
      ) : key === null ? (
        <>
          <p>
            Para que tus entrenamientos del reloj lleguen solos, el atajo del
            iPhone necesita una clave tuya.
          </p>
          {regenerate.isError && (
            <Notice tone="error" role="alert">
              <p>{SAVE_ERROR_MESSAGE}</p>
            </Notice>
          )}
          <button
            type="button"
            className={button.primary}
            disabled={regenerate.isPending}
            onClick={() => regenerate.mutate()}
          >
            {regenerate.isPending ? 'Creando…' : 'Crear clave'}
          </button>
        </>
      ) : (
        <>
          <p className="text-sm font-medium text-ink-soft">
            La clave de tu atajo
          </p>
          <p className="rounded-control bg-sunken px-3 py-2 font-mono text-base break-all select-all">
            {key}
          </p>
          {regenerate.isError && (
            <Notice tone="error" role="alert">
              <p>{SAVE_ERROR_MESSAGE}</p>
            </Notice>
          )}
          {confirming ? (
            <Confirmation focusRef={cancelButtonRef}>
              <p className="font-semibold">¿Generar otra clave?</p>
              <p>
                El atajo deja de mandar tus entrenamientos hasta que pegues la
                nueva.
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
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <button
                type="button"
                className={button.secondary}
                onClick={() => copy(key)}
              >
                {copied ? 'Copiada' : 'Copiar'}
              </button>
              <button
                ref={anotherButtonRef}
                type="button"
                className={button.text}
                disabled={regenerate.isPending}
                onClick={() => setConfirming(true)}
              >
                {regenerate.isPending ? 'Generando…' : 'Generar otra'}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  )
}
