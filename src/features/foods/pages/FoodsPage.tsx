import { PencilLine, Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { LoadingShapes } from '../../../components/LoadingShapes.tsx'
import { Notice } from '../../../components/Notice.tsx'
import { PhotoPickerButton } from '../../../components/PhotoPickerButton.tsx'
import { button, field, pageTitle } from '../../../components/styles.ts'
import { LOAD_ERROR_MESSAGE } from '../../../lib/errors.ts'
import { useFoods, type Food } from '../../../lib/foods.ts'
import { holdLabelPhoto } from '../../../lib/labelPhotoHandoff.ts'
import { searchFoods } from '../../../lib/search.ts'
import { FoodListItem } from '../components/FoodListItem.tsx'
import { newFoodNameState } from '../newFoodName.ts'

/**
 * "Mis alimentos" (`/foods`, spec §6.5, UX-67): the title, the search, "Con
 * foto" and "A mano" side by side, and the whole list in sight, which the
 * search narrows down. Without matches, adding the food with a photo or by
 * hand (with what was searched as the name), as in the search of Comida.
 */
export function FoodsPage() {
  const foods = useFoods()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const trimmed = query.trim()
  // searchFoods with an empty query gives every food, sorted.
  const results = useMemo(
    () => (foods.data === undefined ? [] : searchFoods(foods.data, query)),
    [foods.data, query],
  )
  const openLabel = (file: File) =>
    void navigate('/foods/label', { state: holdLabelPhoto(file) })
  // No search without foods, nor when they could not be loaded.
  const showSearch =
    foods.data === undefined ? !foods.isError : foods.data.length > 0

  return (
    <section className="flex flex-col gap-4">
      <h1 className={pageTitle}>Mis alimentos</h1>

      {showSearch && (
        <div className="relative">
          <label htmlFor="food-search" className="sr-only">
            Buscar en mis alimentos
          </label>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-soft"
          />
          <input
            id="food-search"
            type="search"
            placeholder="Buscar en mis alimentos"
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
      )}

      {/* "Con foto" opens the camera or the gallery in the same tap (UX-16);
          the photo screen starts with the photo picked. */}
      <div className="flex gap-3">
        <PhotoPickerButton
          label="Con foto"
          accessibleName="Agregar con una foto"
          variant="secondary"
          className="min-w-0 flex-1"
          onFile={openLabel}
        />
        <Link
          to="/foods/new"
          aria-label="Agregar a mano"
          className={`${button.soft} min-w-0 flex-1`}
        >
          <Plus aria-hidden="true" className="shrink-0" />A mano
        </Link>
      </div>

      {/* With data, the list stays even if a later refetch fails. */}
      {foods.data !== undefined ? (
        foods.data.length === 0 ? (
          <p>Todavía no guardaste alimentos.</p>
        ) : results.length === 0 ? (
          <div className="flex flex-col gap-3">
            <p role="status">{`No hay alimentos que coincidan con “${trimmed}”.`}</p>
            <PhotoPickerButton
              label="Agregar con una foto"
              variant="secondary"
              onFile={openLabel}
            />
            <Link
              to="/foods/new"
              state={newFoodNameState(trimmed)}
              className={button.secondary}
            >
              <PencilLine aria-hidden="true" className="shrink-0" />
              Agregar a mano
            </Link>
          </div>
        ) : (
          <FoodList foods={results} />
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

function FoodList({ foods }: { foods: Food[] }) {
  return (
    <ul className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface px-4 shadow-level-1">
      {foods.map((food) => (
        <li key={food.id}>
          <FoodListItem food={food} />
        </li>
      ))}
    </ul>
  )
}
