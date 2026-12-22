import { useId, useLayoutEffect, useRef, type MouseEvent } from 'react'
import { FieldMessage } from './FieldMessage.tsx'
import { press } from './styles.ts'

/**
 * How long the sheet ignores taps after it opens: the second tap of a
 * double tap on what opened it can land on the red action (or on the veil).
 */
const SETTLE_MS = 300

type Props = {
  /** The question ("¿Borrar la comida de hoy a las 13:05?"). */
  title?: string
  /** What VoiceOver reads as the question when there is no `title`. */
  label?: string
  /** What is lost, under the question. */
  message?: string
  /** The action in red, with its verb ("Borrar"). */
  actionText: string
  /** The text of the action while it is `pending` ("Borrando…"). */
  pendingText?: string
  /** The safe answer. */
  keepText?: string
  /** Why the action failed; the sheet stays open to try again. */
  error?: string
  /** The request is on its way: nothing can be tapped, nor closed. */
  pending?: boolean
  onConfirm: () => void
  /** The safe answer, Escape or a tap on the veil. */
  onKeep: () => void
}

const box = 'rounded-card bg-surface dark:border dark:border-line'
const action = `flex min-h-13 w-full items-center justify-center rounded-card px-4 py-2 text-base disabled:opacity-60 ${press}`

/**
 * The one way to confirm what deletes or cuts something (M14, UX-241): at
 * the bottom, over everything, the question with the action in red and,
 * apart, the safe answer, which has the focus. Drawn only while it is open.
 *
 * A native modal dialog: whatever is behind (the page, the tab bar, the
 * sheet "Editar") is out of reach without touching its `inert`, no
 * `transform` of an ancestor moves it, and closing it gives the focus back.
 */
export function ConfirmSheet({
  title,
  label,
  message,
  actionText,
  pendingText,
  keepText = 'Cancelar',
  error,
  pending = false,
  onConfirm,
  onKeep,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const keepRef = useRef<HTMLButtonElement>(null)
  const openedAtRef = useRef(0)
  const id = useId()

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (dialog === null || dialog.open) return
    dialog.showModal()
    openedAtRef.current = performance.now()
  }, [])

  // On the safe answer when it opens, and again after a failure (a disabled
  // button loses the focus).
  useLayoutEffect(() => {
    if (!pending) keepRef.current?.focus()
  }, [pending])

  function isSettled() {
    return performance.now() - openedAtRef.current >= SETTLE_MS
  }

  function keep() {
    if (pending) return
    // Only here and not on unmount: closing gives the focus back to what
    // opened it, which is not wanted when the action goes ahead (a field
    // would bring the keyboard up while the screen leaves).
    dialogRef.current?.close()
    onKeep()
  }

  return (
    <dialog
      ref={dialogRef}
      role="alertdialog"
      aria-label={title === undefined ? label : undefined}
      aria-labelledby={title === undefined ? undefined : `${id}-title`}
      aria-describedby={message === undefined ? undefined : `${id}-message`}
      // The dialog itself is the veil.
      className="fixed inset-0 m-0 flex size-full max-h-none max-w-none flex-col overflow-y-auto overscroll-contain bg-scrim p-0 text-ink backdrop:bg-transparent"
      onClick={(event: MouseEvent) => {
        if (event.target === event.currentTarget && isSettled()) keep()
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return
        // Not for the sheet under it, nor for the browser to close it.
        event.stopPropagation()
        event.preventDefault()
        keep()
      }}
      onCancel={(event) => {
        event.preventDefault()
        keep()
      }}
    >
      <div className="mx-auto mt-auto flex w-full max-w-md shrink-0 flex-col gap-2 px-4 pt-[calc(16px+env(safe-area-inset-top))] pb-[calc(16px+env(safe-area-inset-bottom))]">
        <div className={`${box} divide-y divide-line`}>
          {(title !== undefined ||
            message !== undefined ||
            error !== undefined) && (
            <div className="flex flex-col items-center gap-1 px-4 py-3.5 text-center">
              {title !== undefined && (
                <p id={`${id}-title`} className="font-semibold break-words">
                  {title}
                </p>
              )}
              {message !== undefined && (
                <p id={`${id}-message`} className="text-sm text-ink-soft">
                  {message}
                </p>
              )}
              {error !== undefined && (
                <div role="alert">
                  <FieldMessage>{error}</FieldMessage>
                </div>
              )}
            </div>
          )}
          <button
            type="button"
            className={`${action} text-danger`}
            disabled={pending}
            onClick={() => {
              if (isSettled()) onConfirm()
            }}
          >
            {pending ? (pendingText ?? actionText) : actionText}
          </button>
        </div>
        <div className={box}>
          {/* Disabled while pending: the request is already sent and can't be
              undone, so it would only hide it. */}
          <button
            ref={keepRef}
            type="button"
            className={`${action} font-semibold text-accent`}
            disabled={pending}
            onClick={() => {
              if (isSettled()) keep()
            }}
          >
            {keepText}
          </button>
        </div>
      </div>
    </dialog>
  )
}
