import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { LoadingShapes } from '../../../components/LoadingShapes.tsx'
import { Notice } from '../../../components/Notice.tsx'
import { button } from '../../../components/styles.ts'
import { LOAD_ERROR_MESSAGE } from '../../../lib/errors.ts'
import type { MealFood } from '../../../lib/foods.ts'

/** The reading of a food (useFood, useTableFood); null if it does not exist. */
export type FoodReading = {
  data: MealFood | null | undefined
  isError: boolean
  isFetching: boolean
  refetch: () => unknown
}

/** The grey shapes while it loads. */
const SHAPES = {
  // The name, the card and the main button.
  detail: ['h-9 w-2/3', 'h-36', 'h-13'],
  // The title and the first fields of the form.
  edit: ['h-9 w-2/3', 'h-18', 'h-18', 'h-18'],
}

type Props = {
  reading: FoodReading
  screen: keyof typeof SHAPES
  children: (food: MealFood) => ReactNode
}

/**
 * What the screens of a food show by its reading: the food, that it does
 * not exist, the error with "Reintentar" or the loading shapes. With data,
 * the food stays even if a later refetch fails.
 */
export function LoadedFood({ reading, screen, children }: Props) {
  if (reading.data === null) {
    return (
      <div className="flex flex-col gap-3">
        <p>No encontramos este alimento.</p>
        <Link to="/foods" className={`${button.secondary} self-start`}>
          Ir a Alimentos
        </Link>
      </div>
    )
  }
  if (reading.data !== undefined) return children(reading.data)
  if (reading.isError) {
    return (
      <div className="flex flex-col gap-3">
        <Notice tone="error" role="alert">
          <p>{LOAD_ERROR_MESSAGE}</p>
        </Notice>
        <button
          type="button"
          className={`${button.secondary} self-start`}
          disabled={reading.isFetching}
          onClick={() => void reading.refetch()}
        >
          Reintentar
        </button>
      </div>
    )
  }
  return <LoadingShapes shapes={SHAPES[screen]} />
}
