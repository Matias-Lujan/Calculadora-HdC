import { Plus, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import {
  Link,
  useLocation,
  useNavigate,
  useNavigationType,
  useSearchParams,
} from 'react-router'
import { FoodSearchResults } from '../../../components/FoodSearchResults.tsx'
import { LoadingShapes } from '../../../components/LoadingShapes.tsx'
import { Notice } from '../../../components/Notice.tsx'
import { PhotoPickerButton } from '../../../components/PhotoPickerButton.tsx'
import {
  button,
  field,
  foodList,
  pageTitle,
} from '../../../components/styles.ts'
import { LOAD_ERROR_MESSAGE } from '../../../lib/errors.ts'
import { useFoods } from '../../../lib/foods.ts'
import { holdLabelPhoto } from '../../../lib/labelPhotoHandoff.ts'
import { searchFoods } from '../../../lib/search.ts'
import { useFoodSearch } from '../../../lib/useFoodSearch.ts'
import { FoodListItem } from '../components/FoodListItem.tsx'
import { newFoodNameState } from '../newFoodName.ts'
import { rememberFoodsEntry } from '../searchReturn.ts'

/**
 * "Alimentos" (`/foods`, spec §6.5, UX-67): the title, the search, "Con
 * foto" and "A mano" side by side, and the whole list of saved foods in
 * sight. With text in the search, what the one of "Anotar" finds, saved or
 * not (UX-257). "A mano" opens the new food with what was searched as its
 * name. The text goes in the URL (`?q=`), so going back from the detail of
 * a food brings the search back.
 */
export function FoodsPage() {
  const foods = useFoods()
  const navigate = useNavigate()
  const [query, setQuery] = useFoodsQuery()
  const trimmed = query.trim()
  const { search, retry } = useFoodSearch(query)
  // searchFoods with an empty query gives every food, sorted.
  const saved = useMemo(() => searchFoods(foods.data ?? [], ''), [foods.data])
  const openLabel = (file: File) =>
    void navigate('/foods/label', { state: holdLabelPhoto(file) })

  return (
    <section className="flex flex-col gap-4">
      <h1 className={pageTitle}>Alimentos</h1>

      <div className="relative">
        <label htmlFor="food-search" className="sr-only">
          Buscar alimento
        </label>
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-soft"
        />
        <input
          id="food-search"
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

      {/* "Con foto" opens the camera or the gallery in the same tap (UX-16);
          the photo screen starts with the photo picked. */}
      <div className="flex gap-3">
        <PhotoPickerButton
          label="Con foto"
          accessibleName="Nuevo alimento con foto"
          variant="soft"
          className="min-w-0 flex-1"
          onFile={openLabel}
        />
        <Link
          to="/foods/new"
          state={trimmed === '' ? undefined : newFoodNameState(trimmed)}
          aria-label="Nuevo alimento a mano"
          className={`${button.soft} min-w-0 flex-1`}
        >
          <Plus aria-hidden="true" className="shrink-0" />A mano
        </Link>
      </div>

      {trimmed !== '' ? (
        <FoodSearchResults
          search={search}
          query={trimmed}
          onRetry={retry}
          row={(food) => <FoodListItem food={food} />}
        />
      ) : // With data, the list stays even if a later refetch fails.
      foods.data !== undefined ? (
        saved.length === 0 ? (
          <p>Todavía no guardaste alimentos.</p>
        ) : (
          <ul className={foodList}>
            {saved.map((food) => (
              <li key={food.id}>
                <FoodListItem food={food} />
              </li>
            ))}
          </ul>
        )
      ) : foods.isError ? (
        <div className="flex flex-col gap-3">
          <Notice tone="error" role="alert">
            <p>{LOAD_ERROR_MESSAGE}</p>
          </Notice>
          <button
            type="button"
            className={`${button.secondary} self-start`}
            disabled={foods.isFetching}
            onClick={() => void foods.refetch()}
          >
            Reintentar
          </button>
        </div>
      ) : (
        // The first rows of the list.
        <LoadingShapes shapes={['h-56']} />
      )}
    </section>
  )
}

/**
 * The text of the search, kept in the URL of this entry of the browser
 * history. The field goes by its own state: the URL changes a moment after
 * each key, and a field tied to it would lose letters.
 */
function useFoodsQuery(): [string, (query: string) => void] {
  const [params, setParams] = useSearchParams()
  const { key } = useLocation()
  const navigationType = useNavigationType()
  const [query, setQuery] = useState(params.get('q') ?? '')

  // Another entry of Alimentos while it is shown: its tab (a clean one) or
  // the gesture back. Typing replaces the entry instead.
  const [shownKey, setShownKey] = useState(key)
  if (key !== shownKey) {
    setShownKey(key)
    if (navigationType !== 'REPLACE') setQuery(params.get('q') ?? '')
  }

  useEffect(rememberFoodsEntry, [key])

  function type(text: string) {
    setQuery(text)
    setParams(text.trim() === '' ? {} : { q: text }, {
      replace: true,
      preventScrollReset: true,
    })
  }

  return [query, type]
}
