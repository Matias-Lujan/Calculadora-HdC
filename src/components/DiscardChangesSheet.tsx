import { ConfirmSheet } from './ConfirmSheet.tsx'

type Props = {
  /** "Descartar cambios": leaves without saving. */
  onDiscard: () => void
  /** "Seguir editando", Escape or a tap on the veil: back to the form. */
  onKeep: () => void
}

/**
 * Leaving a form with changes (the sheet "Editar", M24, UX-182, and the
 * foods, M14, UX-241): the two actions, without a sentence, as the iPhone
 * asks it. "Seguir editando" and not "Cancelar",
 * which here could be read as canceling the edit.
 */
export function DiscardChangesSheet({ onDiscard, onKeep }: Props) {
  return (
    <ConfirmSheet
      label="¿Descartar los cambios?"
      actionText="Descartar cambios"
      keepText="Seguir editando"
      onConfirm={onDiscard}
      onKeep={onKeep}
    />
  )
}
