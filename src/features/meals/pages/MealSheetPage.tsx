import { useNavigate } from 'react-router'
import { LoadingShapes } from '../../../components/LoadingShapes.tsx'
import { Notice } from '../../../components/Notice.tsx'
import { button } from '../../../components/styles.ts'
import { LOAD_ERROR_MESSAGE } from '../../../lib/errors.ts'
import { useFoods } from '../../../lib/foods.ts'
import { sheetCloseDelta } from '../../../lib/mealSheetHistory.ts'
import { useSettings } from '../../../lib/settings.ts'
import { MEAL_TITLE, MealForm } from '../components/MealForm.tsx'
import {
  MEAL_SHEET_TITLE_ID,
  MealSheet,
  mealSheetTitle,
} from '../components/MealSheet.tsx'
import { useRecentMeals, useReferenceFoods } from '../queries.ts'
import { GlucoseChartPage } from './GlucoseChartPage.tsx'

/**
 * `/meal`: Hoy with the sheet "Anotar" open over it (M17, M18, spec §6.6). The
 * URL stays so the screens that send a food or a saved meal to the meal
 * (the photo, the manual one, "Repetir", "Corregir") keep working. Hoy is
 * behind the veil, inert.
 */
export function MealSheetPage() {
  const navigate = useNavigate()

  // Closing does not throw the meal away: it stays stored (spec §6.6) and
  // comes back when the sheet opens again. Back to the entry of Hoy that
  // opened the sheet, as "atrás" would; without it, Hoy replaces the sheet.
  function close() {
    const delta = sheetCloseDelta()
    if (delta !== null) void navigate(delta)
    else void navigate('/', { replace: true })
  }

  return (
    <>
      <div inert>
        <GlucoseChartPage />
      </div>
      <MealSheet onClose={close}>
        <MealContent />
      </MealSheet>
    </>
  )
}

/** The sheet, with the loading and the error of what it needs. */
function MealContent() {
  const foods = useFoods()
  const referenceFoods = useReferenceFoods()
  const settings = useSettings()
  // Only for the recent foods of the search: the sheet does not wait for
  // it, and without it (loading or failed) they are not shown.
  const recentMeals = useRecentMeals()
  // Loaded, MealForm writes the title ("Corregir" while correcting).
  if (
    foods.data !== undefined &&
    referenceFoods.data !== undefined &&
    settings.data !== undefined
  ) {
    return (
      <MealForm
        foods={foods.data}
        referenceFoods={referenceFoods.data}
        settings={settings.data}
        recentMeals={recentMeals.data}
      />
    )
  }

  return (
    <LoadingOrFailed
      title={MEAL_TITLE}
      queries={[foods, referenceFoods, settings]}
      // The search field of an empty sheet.
      shapes={['h-12']}
    />
  )
}

type LoadingQuery = {
  data: unknown
  isError: boolean
  isFetching: boolean
  refetch: () => Promise<unknown>
}

/** The sheet while what it needs loads, or failed to load, with "Reintentar". */
function LoadingOrFailed({
  title: titleText,
  queries,
  shapes,
}: {
  title: string
  queries: LoadingQuery[]
  shapes: string[]
}) {
  // A query fails "without data" only if it never loaded. With data, a later
  // refetch that fails keeps what it had, so the meal being entered is not
  // lost (like FoodsPage).
  const failed = queries.filter(
    (query) => query.data === undefined && query.isError,
  )
  const title = (
    <h1 id={MEAL_SHEET_TITLE_ID} className={mealSheetTitle}>
      {titleText}
    </h1>
  )
  if (failed.length > 0) {
    return (
      <div className="flex flex-col gap-3">
        {title}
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
    )
  }
  return (
    <>
      {title}
      <LoadingShapes shapes={shapes} />
    </>
  )
}
