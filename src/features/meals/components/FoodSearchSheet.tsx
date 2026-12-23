import { Plus, Search } from 'lucide-react'
import { useId, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { MissingFactorBadge } from '../../../components/MissingFactorBadge.tsx'
import { PhotoPickerButton } from '../../../components/PhotoPickerButton.tsx'
import {
  button,
  field,
  sheetGroupTitle,
  press,
} from '../../../components/styles.ts'
import { formatCarbs, needsCookingFactor } from '../../../domain/dose/index.ts'
import type { Food } from '../../../lib/foods.ts'
import { holdLabelPhoto } from '../../../lib/labelPhotoHandoff.ts'
import { fromMealState } from '../../../lib/mealHandoff.ts'
import type { RecentFood } from '../recentMeals.ts'
import { tableOf } from '../../../lib/foodText.ts'
import { REFERENCE_TABLE_TEXTS } from '../../../lib/referenceTables.ts'
import { pickerResults } from '../tableFoods.ts'
import type { MealFood } from '../types.ts'
import { tallSheetPanel } from '../../../components/Sheet.tsx'
import { useVisualViewportFit } from '../../../components/useVisualViewportFit.ts'
import { FoodName, PickRow } from './PickRow.tsx'
import { RecentFoods } from './RecentFoods.tsx'

/** The search field: who opens the search gives it the focus in the tap. */
export const FOOD_SEARCH_INPUT_ID = 'meal-food-search'

type Props = {
  /** Active foods (the catalog list, without archived ones). */
  foods: Food[]
  /** The reference table foods, not copied yet (spec §6.2). */
  tableFoods: MealFood[]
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
 * right as in iOS (UX-64). While nothing is written, the foods of always,
 * with how much was eaten the last time. Written something, the results in
 * one list (the user's foods first, then the reference table, #51), with
 * the same search as the catalog (spec §6.5). A food eaten cooked without
 * how much it yields is listed but cannot be picked (spec §6.4). Under the
 * results, "Nuevo alimento", "Con foto" or "A mano", as in Alimentos
 * (UX-243); saving, both go back to the sheet (`returnTo`: "Anotar" or
 * "Editar") with the food added (src/lib/mealHandoff.ts). The photo one
 * opens the camera or the gallery in the same tap (UX-16). Both replace the
 * entry of the open search in the browser history, so going back from them
 * lands on the sheet that opened the search, like their "‹" and
 * "Cancelar".
 */
export function FoodSearchSheet({
  foods,
  tableFoods,
  recents,
  onPick,
  onClose,
  returnTo,
}: Props) {
  const titleId = useId()
  const newFoodId = useId()
  const navigate = useNavigate()
  // The keyboard opens always here: the sheet stays over it.
  const panelRef = useRef<HTMLDivElement>(null)
  useVisualViewportFit(panelRef, true)
  const [query, setQuery] = useState('')
  const trimmed = query.trim()
  const results = useMemo(
    () => pickerResults(foods, tableFoods, query),
    [foods, tableFoods, query],
  )
  const noResults = results.catalog.length === 0 && results.table.length === 0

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
          {trimmed === '' ? (
            <RecentFoods foods={recents} onPick={onPick} />
          ) : (
            <>
              {noResults ? (
                <p role="status">{`Sin resultados para “${trimmed}”.`}</p>
              ) : (
                <ul aria-label="Resultados" className="flex flex-col">
                  {results.catalog.map((food) => (
                    <li key={food.id}>
                      {needsCookingFactor(food.state, food.cooking_factor) ? (
                        <div className="flex flex-col items-start gap-1 border-b border-line py-2">
                          <FoodName food={food} />
                          <MissingFactorBadge />
                          <span className="text-sm text-ink">
                            Para usarlo en una comida, cargá cuánto rinde al
                            cocinarlo.
                          </span>
                          <Link
                            to={`/foods/${food.id}/edit`}
                            replace
                            className={button.text}
                          >
                            Cargar cuánto rinde
                          </Link>
                        </div>
                      ) : (
                        <PickRow
                          food={food}
                          detail="Propio"
                          onPick={() => onPick(food)}
                        />
                      )}
                    </li>
                  ))}
                  {results.table.map((food) => (
                    <li
                      key={`table-${food.reference_db}-${food.reference_code ?? food.name}`}
                    >
                      <PickRow
                        food={food}
                        detail={tableDetail(food)}
                        onPick={() => onPick(food)}
                      />
                    </li>
                  ))}
                </ul>
              )}
              <section
                aria-labelledby={newFoodId}
                className="flex flex-col gap-2"
              >
                <h3 id={newFoodId} className={sheetGroupTitle}>
                  Nuevo alimento
                </h3>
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
              </section>
            </>
          )}
        </div>
      </div>
    </>
  )
}

/**
 * "Tabla de Francia · 32,0 g de HC cada 100 g" ("… 100 g crudos" if
 * cooked), with the table it comes from (M26).
 */
function tableDetail(food: MealFood): string {
  const table = tableOf(food)
  const from =
    table === null ? 'De la tabla' : REFERENCE_TABLE_TEXTS[table].pick
  const per100 = `${from} · ${formatCarbs(food.carbs_per_100g)} g de HC cada 100 g`
  return food.state === 'raw_cooked' ? `${per100} crudos` : per100
}
