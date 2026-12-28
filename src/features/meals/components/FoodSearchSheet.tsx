import { Plus, Search } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { FoodSearchResults } from '../../../components/FoodSearchResults.tsx'
import { PhotoPickerButton } from '../../../components/PhotoPickerButton.tsx'
import { button, field, press } from '../../../components/styles.ts'
import type { MealFood } from '../../../lib/foods.ts'
import { holdLabelPhoto } from '../../../lib/labelPhotoHandoff.ts'
import { fromMealState } from '../../../lib/mealHandoff.ts'
import { ownFoodDetail, type RecentFood } from '../recentMeals.ts'
import { foodKeyFigure } from '../../../lib/foodText.ts'
import { useFoodSearch } from '../../../lib/useFoodSearch.ts'
import { tallSheetPanel } from '../../../components/Sheet.tsx'
import { useVisualViewportFit } from '../../../components/useVisualViewportFit.ts'
import { PickRow } from './PickRow.tsx'
import { RecentFoods } from './RecentFoods.tsx'

/** The search field: who opens the search gives it the focus in the tap. */
export const FOOD_SEARCH_INPUT_ID = 'meal-food-search'

type Props = {
  /** The foods of always, shown while nothing is written. */
  recents: RecentFood[]
  onPick: (food: MealFood) => void
  /** "Cancelar" or Escape: closes without picking. */
  onClose: () => void
  /** The sheet a new food goes back to ("/meal" or the one of "Editar"). */
  returnTo: string
}

/**
 * "Agregar alimento" (spec §6.6, M17): it takes the place of the meal sheet
 * (the tall one, M14), over it, with the field on top and "Cancelar" at its
 * right as in iOS (UX-64). Under it, always, "Con foto" and "A mano", as in
 * Alimentos (UX-243, UX-259). While nothing is written, the foods of always,
 * with how much was eaten the last time. Written something, the results in
 * one list (first the ones called what was written, then the saved ones,
 * then the ones of the tables, UX-258), with the same search as the catalog
 * (spec §6.5), the same rows (UX-256) and the same loading and error
 * (FoodSearchResults, UX-257). A food that is cooked without how much it yields says "Solo en crudo"
 * (UX-255). Saving a new food goes back to the sheet (`returnTo`: "Anotar" or
 * "Editar") with the food added (src/lib/mealHandoff.ts). The photo one
 * opens the camera or the gallery in the same tap (UX-16). Both replace the
 * entry of the open search in the browser history, so going back from them
 * lands on the sheet that opened the search, like their "‹" and
 * "Cancelar".
 */
export function FoodSearchSheet({ recents, onPick, onClose, returnTo }: Props) {
  const titleId = useId()
  const navigate = useNavigate()
  // The keyboard opens always here: the sheet stays over it.
  const panelRef = useRef<HTMLDivElement>(null)
  useVisualViewportFit(panelRef, true)
  const [query, setQuery] = useState('')
  const trimmed = query.trim()
  const { search, retry } = useFoodSearch(query)

  return (
    <>
      {/* The meal sheet below already has its veil: this one only catches
          the tap outside, without darkening twice. */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-50"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        ref={panelRef}
        className={`${tallSheetPanel} z-50`}
        onKeyDown={(event) => {
          if (event.key === 'Escape') onClose()
        }}
      >
        <h2 id={titleId} className="sr-only">
          Agregar alimento
        </h2>
        <div className="flex items-center gap-2 px-4 pt-3 pb-2">
          <label htmlFor={FOOD_SEARCH_INPUT_ID} className="sr-only">
            Buscar alimento
          </label>
          <div className="relative min-w-0 flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-soft"
            />
            <input
              id={FOOD_SEARCH_INPUT_ID}
              type="search"
              placeholder="Buscar alimento"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              enterKeyHint="search"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              className={`${field} pl-10`}
            />
          </div>
          <button
            type="button"
            className={`flex min-h-11 shrink-0 items-center px-1 text-base font-medium text-accent ${press}`}
            onClick={onClose}
          >
            Cancelar
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 pt-1 pb-[calc(24px+env(safe-area-inset-bottom))]">
          {/* Always first, also before writing: nothing moves with the first
              letter (UX-259). */}
          <div className="flex gap-3">
            <PhotoPickerButton
              label="Con foto"
              accessibleName="Nuevo alimento con foto"
              variant="soft"
              className="min-w-0 flex-1"
              onFile={(file) =>
                void navigate('/foods/label', {
                  replace: true,
                  state: {
                    ...fromMealState(undefined, returnTo),
                    ...holdLabelPhoto(file),
                  },
                })
              }
            />
            <Link
              to="/foods/new"
              replace
              state={fromMealState(trimmed, returnTo)}
              aria-label="Nuevo alimento a mano"
              className={`${button.soft} min-w-0 flex-1`}
            >
              <Plus aria-hidden="true" className="shrink-0" />A mano
            </Link>
          </div>
          {trimmed === '' ? (
            <RecentFoods foods={recents} onPick={onPick} />
          ) : (
            <FoodSearchResults
              search={search}
              query={trimmed}
              onRetry={retry}
              row={(food) => (
                <PickRow
                  food={food}
                  detail={ownFoodDetail(food)}
                  carbs={foodKeyFigure(food)}
                  onPick={() => onPick(food)}
                />
              )}
            />
          )}
        </div>
      </div>
    </>
  )
}
