import { Notice } from '../../../components/Notice.tsx'
import { PhotoPickerButton } from '../../../components/PhotoPickerButton.tsx'
import { button } from '../../../components/styles.ts'

type Props = {
  message: string
  /** What the reading said about the photo, if anything. */
  observation?: string | null
  /** "Cargar a mano": the confirmation with empty fields (spec §9.4). */
  onManual?: () => void
  /** "Reintentar": only when the error can be retried. */
  onRetry?: () => void
  /** "Sacar otra foto". */
  onRetake?: (file: File) => void
}

/**
 * A failed step of the photo (upload, reading, not a label): the message
 * and the actions that apply (spec §9.4), first the one that solves it
 * (UX-254): another photo, trying again and, if there is nothing else, by
 * hand. The photo stays in sight above; the screen is left with its "‹".
 */
export function LabelReadError({
  message,
  observation = null,
  onManual,
  onRetry,
  onRetake,
}: Props) {
  return (
    <div className="flex flex-col gap-3">
      <Notice tone="error" role="alert">
        <p>{message}</p>
      </Notice>
      {observation !== null && (
        <p className="text-sm text-ink">{`Al leer la foto: ${observation}`}</p>
      )}
      {onRetake !== undefined && (
        <PhotoPickerButton label="Sacar otra foto" onFile={onRetake} />
      )}
      {onRetry !== undefined && (
        <button
          type="button"
          className={onRetake === undefined ? button.primary : button.secondary}
          onClick={onRetry}
        >
          Reintentar
        </button>
      )}
      {onManual !== undefined && (
        <button
          type="button"
          className={
            onRetake === undefined && onRetry === undefined
              ? button.primary
              : button.secondary
          }
          onClick={onManual}
        >
          Cargar a mano
        </button>
      )}
    </div>
  )
}
