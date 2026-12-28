import { useState } from 'react'
import { Navigate, useParams } from 'react-router'
import type { MealFood } from '../../../lib/foods.ts'
import { EditFood } from '../components/EditFood.tsx'
import { LoadedFood } from '../components/LoadedFood.tsx'
import { useTableFood } from '../queries.ts'
import { foodPath } from '../tableFood.ts'

/**
 * "Editar" of a food of the tables not saved yet (spec §6.5, UX-257): it is
 * saved in Alimentos with "Guardar". If the user already has a copy, it goes
 * to the edition of the copy.
 */
export function EditTableFoodPage() {
  const { db = '', code = '' } = useParams()
  return (
    <LoadedFood reading={useTableFood(db, code)} screen="edit">
      {(food) => <EditTableFood key={`${db}:${code}`} food={food} />}
    </LoadedFood>
  )
}

function EditTableFood({ food }: { food: MealFood }) {
  // Decided when it opens: a copy that shows up later (this form creates it,
  // and the list is read again before the save ends) does not take the form
  // away. Saving looks for the copy in the server anyway.
  const [opened] = useState(food)
  return opened.id === null ? (
    <EditFood food={opened} />
  ) : (
    <Navigate to={`${foodPath(opened)}/edit`} replace />
  )
}
