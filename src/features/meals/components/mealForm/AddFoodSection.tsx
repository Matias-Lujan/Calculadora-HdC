import { Plus, Search } from 'lucide-react'
import { field } from '../../../../components/styles.ts'
import { ADD_FOOD_BUTTON_ID, SEARCH_FIELD_ID } from './formIds.ts'

type Props = {
  hasItems: boolean
  onOpenSearch: (openerId: string) => void
}

/**
 * "Agregar alimento", a button shaped as a field under the items, where the
 * next one goes (M17). Without items, the search field. Both open the
 * search in the place of the sheet; a new food (with a photo or by hand) is
 * added from there.
 */
export function AddFoodSection({ hasItems, onOpenSearch }: Props) {
  return hasItems ? (
    <button
      id={ADD_FOOD_BUTTON_ID}
      type="button"
      aria-haspopup="dialog"
      // Dashed, to read as a place to add one more (UX-132).
      className={`${field} flex items-center gap-2 border-dashed text-left`}
      onClick={() => onOpenSearch(ADD_FOOD_BUTTON_ID)}
    >
      <Plus aria-hidden="true" className="shrink-0 text-ink-soft" />
      <span className="truncate text-ink-soft">Agregar alimento</span>
    </button>
  ) : (
    // Without a label above (UX-65): the field already says
    // "Buscar alimento", which is also its name for VoiceOver.
    <button
      id={SEARCH_FIELD_ID}
      type="button"
      aria-haspopup="dialog"
      className={`${field} flex items-center gap-2 text-left`}
      onClick={() => onOpenSearch(SEARCH_FIELD_ID)}
    >
      <Search aria-hidden="true" className="shrink-0 text-ink-soft" />
      <span className="truncate text-ink-soft">Buscar alimento</span>
    </button>
  )
}
