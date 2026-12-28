import { Navigate, useParams } from 'react-router'
import { FoodDetailScreen } from '../components/FoodDetailScreen.tsx'
import { useTableFood } from '../queries.ts'
import { foodPath } from '../tableFood.ts'

/**
 * A food of the tables not saved yet (spec §6.5, UX-257): the same screen as
 * any other. If the user already has a copy, it goes to the copy.
 */
export function TableFoodPage() {
  const { db = '', code = '' } = useParams()
  const reading = useTableFood(db, code)
  const food = reading.data
  if (food !== null && food !== undefined && food.id !== null) {
    return <Navigate to={foodPath(food)} replace />
  }
  return <FoodDetailScreen reading={reading} />
}
