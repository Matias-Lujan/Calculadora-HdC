import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router'
import { backLink } from '../../../components/styles.ts'
import { useBackToFoods } from '../searchReturn.ts'
import { foodPath } from '../tableFood.ts'
import { FoodDetail } from './FoodDetail.tsx'
import { LoadedFood, type FoodReading } from './LoadedFood.tsx'

/**
 * The screen of a food, saved or not (spec §6.5, UX-257). "‹ Alimentos" goes
 * back to the search it was opened from, with its text and its scroll.
 */
export function FoodDetailScreen({ reading }: { reading: FoodReading }) {
  const backToFoods = useBackToFoods()
  return (
    <section className="flex flex-col gap-4">
      {/* "Editar" at the top right, as in iOS (UX-68); only once the food is
          loaded. Archived foods can be edited too. */}
      <div className="flex items-center justify-between gap-4">
        <Link to="/foods" onClick={backToFoods} className={backLink}>
          <ChevronLeft aria-hidden="true" className="shrink-0" />
          Alimentos
        </Link>
        {reading.data !== null && reading.data !== undefined && (
          <Link
            to={`${foodPath(reading.data)}/edit`}
            className="flex min-h-11 items-center text-base font-medium text-accent"
          >
            Editar
          </Link>
        )}
      </div>

      <LoadedFood reading={reading} screen="detail">
        {(food) => <FoodDetail food={food} />}
      </LoadedFood>
    </section>
  )
}
