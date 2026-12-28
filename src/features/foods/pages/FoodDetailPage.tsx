import { useParams } from 'react-router'
import { FoodDetailScreen } from '../components/FoodDetailScreen.tsx'
import { useFood } from '../queries.ts'

export function FoodDetailPage() {
  const { foodId = '' } = useParams()
  return <FoodDetailScreen reading={useFood(foodId)} />
}
