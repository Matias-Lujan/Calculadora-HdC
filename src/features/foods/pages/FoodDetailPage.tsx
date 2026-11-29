import { ChevronLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { LoadingShapes } from '../../../components/LoadingShapes.tsx'
import { Notice } from '../../../components/Notice.tsx'
import { backLink, button } from '../../../components/styles.ts'
import { LOAD_ERROR_MESSAGE } from '../../../lib/errors.ts'
import { FoodDetail } from '../components/FoodDetail.tsx'
import { useFood } from '../queries.ts'

export function FoodDetailPage() {
  const { foodId = '' } = useParams()
  const food = useFood(foodId)

  return (
    <section className="flex flex-col gap-4">
      {/* "Editar" at the top right, as in iOS (UX-68); only once the food is
          loaded. Archived foods can be edited too. */}
      <div className="flex items-center justify-between gap-4">
        <Link to="/foods" className={backLink}>
          <ChevronLeft aria-hidden="true" className="shrink-0" />
          Mis alimentos
        </Link>
        {food.data !== null && food.data !== undefined && (
          <Link
            to={`/foods/${food.data.id}/edit`}
            className="flex min-h-11 items-center px-1 text-base font-medium text-accent"
          >
            Editar
          </Link>
        )}
      </div>

      {food.data === null ? (
        <div className="flex flex-col gap-3">
          <p>No encontramos este alimento.</p>
          <Link to="/foods" className={`${button.secondary} self-start`}>
            Ir a mis alimentos
          </Link>
        </div>
      ) : food.data !== undefined ? (
        <FoodDetail food={food.data} />
      ) : food.isError ? (
        <div className="flex flex-col gap-3">
          <Notice tone="error" role="alert">
            <p>{LOAD_ERROR_MESSAGE}</p>
          </Notice>
          <button
            type="button"
            className={`${button.secondary} self-start`}
            disabled={food.isFetching}
            onClick={() => void food.refetch()}
          >
            Reintentar
          </button>
        </div>
      ) : (
        // The name, the card and the main button.
        <LoadingShapes shapes={['h-9 w-2/3', 'h-36', 'h-13']} />
      )}
    </section>
  )
}
