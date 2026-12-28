import { useParams } from 'react-router'
import { EditFood } from '../components/EditFood.tsx'
import { LoadedFood } from '../components/LoadedFood.tsx'
import { useFood } from '../queries.ts'

export function EditFoodPage() {
  const { foodId = '' } = useParams()
  return (
    <LoadedFood reading={useFood(foodId)} screen="edit">
      {(food) => <EditFood food={food} />}
    </LoadedFood>
  )
}
