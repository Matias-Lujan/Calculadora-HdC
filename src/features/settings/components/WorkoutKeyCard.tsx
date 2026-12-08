import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { workoutEndText } from '../../../lib/workoutText.ts'
import type { LastWorkout } from '../api.ts'
import { useLastWorkout, useWorkoutKey } from '../queries.ts'

/**
 * The second line of the row, by what the app knows of the shortcut, or
 * null while the key or the last workout are loading or failed (UX-153).
 */
function rowDetail(
  key: string | null | undefined,
  last: LastWorkout | null | undefined,
  now: number,
): string | null {
  if (key === undefined) return null
  if (last) return `Último: ${workoutEndText(last, now)}`
  if (key === null) return 'Tus entrenamientos del reloj, en el gráfico'
  if (last === undefined) return null
  return 'Todavía no llegó ningún entrenamiento'
}

/**
 * The row "Ejercicio" of Configuración (spec §6.8, UX-153): opens the
 * screen of the exercise shortcut, with a second line that says how it is
 * going.
 */
export function WorkoutKeyCard() {
  const workoutKey = useWorkoutKey()
  const lastWorkout = useLastWorkout()
  const detail = rowDetail(
    workoutKey.data,
    lastWorkout.data,
    // When it was read, as "now" for "hoy" or "ayer": it is read again when
    // going back to the app.
    lastWorkout.dataUpdatedAt,
  )

  // The card without its padding: the link takes all of it.
  return (
    <section className="rounded-card border border-line bg-surface">
      <Link
        to="/settings/exercise"
        aria-label={detail === null ? 'Ejercicio' : `Ejercicio, ${detail}`}
        className="flex min-h-14 items-center gap-3 px-4 py-2"
      >
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="font-display text-xl font-semibold">Ejercicio</span>
          {detail !== null && (
            <span className="text-sm text-ink-soft">{detail}</span>
          )}
        </span>
        <ChevronRight
          aria-hidden="true"
          className="shrink-0 text-line-strong"
        />
      </Link>
    </section>
  )
}
