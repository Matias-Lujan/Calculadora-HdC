import { Copy, PencilLine } from 'lucide-react'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useNavigate } from 'react-router'
import { Confirmation } from '../../../components/Confirmation.tsx'
import { button } from '../../../components/styles.ts'
import { readMealDraft } from '../../../lib/mealDraftStorage.ts'
import {
  mealCopyRequestOf,
  mealCopyState,
  type MealCopyMode,
} from '../mealCopy.ts'
import { parseStoredEntryDraft } from '../storedDraft.ts'
import type { SavedMeal } from '../types.ts'

type Props = {
  meal: SavedMeal
}

/**
 * "Repetir esta comida" and "Corregir" in the detail (spec §6.7, UX-09,
 * UX-10 and UX-123): they load the record in the sheet "Anotar", which takes
 * each food as it is today (src/features/meals/mealCopy.ts). "Repetir" only
 * for a counted meal; "Corregir" for any record, also a meal not counted
 * and an insulin (M18). If something is being entered in "Anotar", a box
 * asks before replacing it, in the place of the buttons, with "No
 * reemplazar" as the safe button.
 */
export function CopyMealSection({ meal }: Props) {
  const navigate = useNavigate()
  const [asking, setAsking] = useState<MealCopyMode | null>(null)
  const keepButtonRef = useRef<HTMLButtonElement>(null)
  const repeatButtonRef = useRef<HTMLButtonElement>(null)
  const correctButtonRef = useRef<HTMLButtonElement>(null)

  function load(mode: MealCopyMode) {
    const request = mealCopyRequestOf(meal, mode)
    if (request === null) return
    void navigate('/meal', { state: mealCopyState(request) })
  }

  function start(mode: MealCopyMode) {
    // Something in progress is what the sheet would restore.
    if (parseStoredEntryDraft(readMealDraft()) !== null) {
      setAsking(mode)
      return
    }
    load(mode)
  }

  // "No reemplazar" closes the box and gives the focus back to the button
  // that opened it.
  function keep() {
    const mode = asking
    flushSync(() => setAsking(null))
    ;(mode === 'correct' ? correctButtonRef : repeatButtonRef).current?.focus()
  }

  if (asking !== null) {
    return (
      <Confirmation focusRef={keepButtonRef}>
        <p>Tenés una comida a medio cargar. ¿La reemplazás por esta?</p>
        <div className="flex flex-col gap-3">
          <button
            ref={keepButtonRef}
            type="button"
            className={`${button.primary} w-full`}
            onClick={keep}
          >
            No reemplazar
          </button>
          <button
            type="button"
            className={`${button.secondary} w-full`}
            onClick={() => load(asking)}
          >
            Reemplazar
          </button>
        </div>
      </Confirmation>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {meal.kind === 'counted' && (
        <button
          ref={repeatButtonRef}
          type="button"
          className={button.secondary}
          onClick={() => start('repeat')}
        >
          <Copy aria-hidden="true" className="shrink-0" />
          Repetir esta comida
        </button>
      )}
      <button
        ref={correctButtonRef}
        type="button"
        className={button.secondary}
        onClick={() => start('correct')}
      >
        <PencilLine aria-hidden="true" className="shrink-0" />
        Corregir
      </button>
    </div>
  )
}
