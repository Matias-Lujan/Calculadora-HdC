import { LoadingShapes } from '../../../components/LoadingShapes.tsx'
import { Notice } from '../../../components/Notice.tsx'
import { button, pageTitle } from '../../../components/styles.ts'
import { LOAD_ERROR_MESSAGE } from '../../../lib/errors.ts'
import { useFoods } from '../../../lib/foods.ts'
import { useSettings } from '../../../lib/settings.ts'
import { GlucoseRow } from '../components/GlucoseRow.tsx'
import { EMPTY_MEAL_TITLE, MealForm } from '../components/MealForm.tsx'
import {
  useLatestGlucose,
  useRecentMeals,
  useReferenceFoods,
} from '../queries.ts'

/** Comida (`/meal`): the meal being entered (spec §6.6, UX-53). */
export function NewMealPage() {
  const foods = useFoods()
  const referenceFoods = useReferenceFoods()
  const settings = useSettings()
  // Only for the shortcuts of an empty Comida: Comida does not wait for it,
  // and without it (loading or failed) they are not shown.
  const recentMeals = useRecentMeals()
  // Only a reference, apart from the meal (spec §6.9, UX-55): it never goes
  // into the calculation, and Comida does not wait for it.
  const glucose = useLatestGlucose()
  const queries = [foods, referenceFoods, settings]

  // A query fails "without data" only if it never loaded. With data, a later
  // refetch that fails keeps what it had, so the meal being entered is not
  // lost (like FoodsPage).
  const failed = queries.filter(
    (query) => query.data === undefined && query.isError,
  )

  const glucoseRow = (
    <GlucoseRow
      reading={glucose.data}
      error={glucose.error}
      isPending={glucose.isPending}
    />
  )

  return (
    <section className="flex flex-col gap-4">
      {/* With the meal loaded, MealForm writes the title ("Corregir comida"
          while correcting) and shows the row of the glucose on top. */}
      {foods.data !== undefined &&
      referenceFoods.data !== undefined &&
      settings.data !== undefined ? (
        <MealForm
          foods={foods.data}
          referenceFoods={referenceFoods.data}
          settings={settings.data}
          recentMeals={recentMeals.data}
          glucose={glucoseRow}
        />
      ) : failed.length > 0 ? (
        <>
          {glucoseRow}
          <div className="flex flex-col gap-3">
            <h1 className={pageTitle}>{EMPTY_MEAL_TITLE}</h1>
            <Notice tone="error" role="alert">
              <p>{LOAD_ERROR_MESSAGE}</p>
            </Notice>
            <button
              type="button"
              className={`${button.secondary} self-start`}
              disabled={queries.some((query) => query.isFetching)}
              onClick={() => {
                for (const query of failed) void query.refetch()
              }}
            >
              Reintentar
            </button>
          </div>
        </>
      ) : (
        <>
          {glucoseRow}
          <h1 className={pageTitle}>{EMPTY_MEAL_TITLE}</h1>
          {/* The search field and the shortcuts of an empty Comida. */}
          <LoadingShapes shapes={['h-12', 'h-24', 'h-24']} />
        </>
      )}
    </section>
  )
}
