import { LoaderCircle } from 'lucide-react'
import type { StepIds } from './ConnectStepParts.tsx'

type Props = Omit<StepIds, 'helpId'> & {
  /** The name of the site, or the email with LibreLink. */
  name: string
}

/**
 * While the function checks the sensor (UX-216): only a circle that turns
 * (still with "Reducir movimiento"), the name and how long it may take.
 * Without "Atrás" nor ✕: the request already left.
 */
export function ConnectingStep({ titleId, titleRef, name }: Props) {
  return (
    <div
      role="status"
      className="flex flex-1 flex-col items-center justify-center gap-3 pb-12 text-center"
    >
      <LoaderCircle
        aria-hidden="true"
        className="size-10 text-accent motion-safe:animate-spin"
      />
      <h2
        id={titleId}
        ref={titleRef}
        tabIndex={-1}
        className="text-title font-bold tracking-tight outline-none"
      >
        Conectando…
      </h2>
      <p className="text-base text-ink wrap-anywhere">{name}</p>
      <p className="text-sm text-ink-soft">Puede tardar hasta 20 segundos.</p>
    </div>
  )
}
