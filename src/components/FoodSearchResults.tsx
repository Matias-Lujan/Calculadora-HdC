import type { ReactNode } from 'react'
import { FOOD_SEARCH_ERROR_MESSAGE } from '../lib/errors.ts'
import type { MealFood } from '../lib/foods.ts'
import type { FoodSearch } from '../lib/foodSearch.ts'
import { LoadingShapes } from './LoadingShapes.tsx'
import { Notice } from './Notice.tsx'
import { button, foodList } from './styles.ts'

type Props = {
  search: FoodSearch
  /** What was searched, without the spaces around it. */
  query: string
  onRetry: () => void
  /** The row of a food: a link in Alimentos, a button in "Anotar". */
  row: (food: MealFood) => ReactNode
}

/**
 * What a food search found, the same in Alimentos and in "Anotar" (spec
 * §6.2, UX-257): the loading shapes until everything was looked in, the
 * results or that there are none. If something could not be loaded, what
 * was found in the rest and, below, the error with "Reintentar".
 */
export function FoodSearchResults({ search, query, onRetry, row }: Props) {
  if (search.status === 'loading') return <LoadingShapes shapes={['h-56']} />
  return (
    <>
      {search.results.length > 0 && (
        <ul aria-label="Resultados" className={foodList}>
          {search.results.map((food) => (
            <li key={food.id ?? `${food.reference_db}:${food.reference_code}`}>
              {row(food)}
            </li>
          ))}
        </ul>
      )}
      {search.status === 'incomplete' ? (
        <div className="flex flex-col gap-3">
          <Notice tone="error" role="alert">
            <p>{FOOD_SEARCH_ERROR_MESSAGE}</p>
          </Notice>
          <button
            type="button"
            className={`${button.secondary} self-start`}
            onClick={onRetry}
          >
            Reintentar
          </button>
        </div>
      ) : (
        search.results.length === 0 && (
          <p role="status">{`Sin resultados para “${query}”.`}</p>
        )
      )}
    </>
  )
}
