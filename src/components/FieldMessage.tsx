import { CircleAlert, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'

type Props = {
  id?: string
  /** An error (the default) or a warning about the field. */
  tone?: 'error' | 'warning'
  /** Under a field inside the dark display (UX-138): lighter colors. */
  onDisplay?: boolean
  children: ReactNode
}

/** The short message under a field: an icon and the text, never only a color. */
export function FieldMessage({
  id,
  tone = 'error',
  onDisplay = false,
  children,
}: Props) {
  const error = tone === 'error'
  const Icon = error ? CircleAlert : TriangleAlert
  const text = onDisplay
    ? error
      ? 'text-on-display-danger'
      : 'text-on-display-warning'
    : error
      ? 'text-danger'
      : 'text-warning'
  return (
    <p id={id} className={`flex items-start gap-1.5 text-sm ${text}`}>
      <Icon
        aria-hidden="true"
        className={`shrink-0 ${error || onDisplay ? '' : 'text-warning-line'}`}
      />
      <span className="min-w-0">{children}</span>
    </p>
  )
}
