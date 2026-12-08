import { Check } from 'lucide-react'
import { groupTitle } from '../../../components/styles.ts'

type Props = {
  /** The id of the title, which names the section of the group. */
  id: string
  title: string
  /** When the last save was confirmed (useSavedAt). */
  savedAt: number | null
}

/**
 * The title of a group of Configuración with its "✓ Guardado" on the right
 * (UX-145): small, in the green of a save, with a short fade (none with
 * "Reducir movimiento").
 */
export function GroupHeader({ id, title, savedAt }: Props) {
  return (
    <div className="flex items-baseline justify-between">
      <h2 id={id} className={groupTitle}>
        {title}
      </h2>
      <p role="status" className="px-4 text-xs text-success">
        {savedAt !== null && (
          <span
            key={savedAt}
            className="inline-flex items-center gap-1 motion-safe:animate-fade"
          >
            <Check aria-hidden="true" className="size-3.5" />
            Guardado
          </span>
        )}
      </p>
    </div>
  )
}
