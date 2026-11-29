import { Plus, Search } from 'lucide-react'
import type { ReactNode } from 'react'
import { button, field } from '../../../../components/styles.ts'
import type { Food } from '../../../../lib/foods.ts'
import type { SuggestedMeals } from '../../recentMeals.ts'
import type { MealFood, RecentMeal } from '../../types.ts'
import { MealSuggestions } from '../MealSuggestions.tsx'
import { RecentFoods } from '../RecentFoods.tsx'
import { ADD_FOOD_BUTTON_ID, SEARCH_FIELD_ID } from './formIds.ts'

type Props = {
  hasItems: boolean
  /** "Con foto", next to the button or the field. */
  photoButton: ReactNode
  onOpenSearch: (openerId: string) => void
  recents: Food[]
  suggestions: SuggestedMeals | null
  now: Date
  onPick: (food: MealFood) => void
  onRepeat: (meal: RecentMeal) => void
}

/**
 * "+ Agregar alimento" (soft) and "Con foto" (secondary), on one line under
 * the items, where the next one goes (UX-06). Without items, the search
 * field comes first, with "Con foto" at its right, and under them the
 * shortcuts (UX-08, UX-09). Both the button and the field open the search
 * over the whole screen.
 */
export function AddFoodSection({
  hasItems,
  photoButton,
  onOpenSearch,
  recents,
  suggestions,
  now,
  onPick,
  onRepeat,
}: Props) {
  return hasItems ? (
    <div className="flex gap-3">
      <button
        id={ADD_FOOD_BUTTON_ID}
        type="button"
        aria-haspopup="dialog"
        className={`${button.soft} min-w-0 flex-1`}
        onClick={() => onOpenSearch(ADD_FOOD_BUTTON_ID)}
      >
        <Plus aria-hidden="true" className="shrink-0" />
        Agregar alimento
      </button>
      {photoButton}
    </div>
  ) : (
    <div className="flex flex-col gap-6">
      {/* Without a label above (UX-65): the field already says
          "Buscar alimento", which is also its name for VoiceOver. */}
      <div className="flex gap-3">
        <button
          id={SEARCH_FIELD_ID}
          type="button"
          aria-haspopup="dialog"
          className={`${field} flex min-w-0 flex-1 items-center gap-2 text-left`}
          onClick={() => onOpenSearch(SEARCH_FIELD_ID)}
        >
          <Search aria-hidden="true" className="shrink-0 text-ink-soft" />
          <span className="truncate text-ink-soft">Buscar alimento</span>
        </button>
        {photoButton}
      </div>
      <RecentFoods foods={recents} onPick={onPick} />
      {suggestions !== null && (
        <MealSuggestions
          suggestions={suggestions}
          now={now}
          onRepeat={onRepeat}
        />
      )}
    </div>
  )
}
