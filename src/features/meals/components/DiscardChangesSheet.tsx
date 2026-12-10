import { useEffect, useRef } from 'react'
import { press } from '../../../components/styles.ts'

type Props = {
  /** "Descartar cambios": leaves without saving. */
  onDiscard: () => void
  /** "Seguir editando", Escape or a tap on the veil: back to the sheet. */
  onKeep: () => void
}

const action = `flex min-h-13 w-full items-center justify-center rounded-card bg-surface px-4 text-base ${press}`

/**
 * Leaving "Editar" with changes (M24, UX-182): the two actions at the
 * bottom, over the sheet, without a sentence, as the iPhone asks it.
 * "Seguir editando" has the focus: the safe answer is the default one.
 */
export function DiscardChangesSheet({ onDiscard, onKeep }: Props) {
  const keepRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    keepRef.current?.focus()
  }, [])

  return (
    <>
      <div
        aria-hidden="true"
        className="fixed inset-0 z-50 bg-scrim"
        onClick={onKeep}
      />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label="¿Descartar los cambios?"
        className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-w-md flex-col gap-2 px-4 pb-[calc(16px+env(safe-area-inset-bottom))]"
        onKeyDown={(event) => {
          if (event.key !== 'Escape') return
          event.stopPropagation()
          onKeep()
        }}
      >
        <button
          type="button"
          className={`${action} font-medium text-danger`}
          onClick={onDiscard}
        >
          Descartar cambios
        </button>
        <button
          ref={keepRef}
          type="button"
          className={`${action} font-semibold text-accent`}
          onClick={onKeep}
        >
          Seguir editando
        </button>
      </div>
    </>
  )
}
