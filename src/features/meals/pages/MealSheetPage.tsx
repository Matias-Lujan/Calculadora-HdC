import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { LoadingShapes } from '../../../components/LoadingShapes.tsx'
import { Notice } from '../../../components/Notice.tsx'
import { button } from '../../../components/styles.ts'
import { LOAD_ERROR_MESSAGE } from '../../../lib/errors.ts'
import { useFoods } from '../../../lib/foods.ts'
import { sheetCloseDelta } from '../../../lib/mealSheetHistory.ts'
import { useSettings } from '../../../lib/settings.ts'
import { InsulinForm } from '../components/InsulinForm.tsx'
import { MEAL_TITLE, MealForm } from '../components/MealForm.tsx'
import {
  MEAL_SHEET_TITLE_ID,
  MealSheet,
  mealSheetTitle,
} from '../components/MealSheet.tsx'
import { isInsulinSheetState } from '../mealSheetState.ts'
import { useRecentMeals, useReferenceFoods } from '../queries.ts'
import { GlucoseChartPage } from './GlucoseChartPage.tsx'

/**
 * `/meal`: Hoy with the sheet of the meal open over it (M17, spec §6.6). The
 * URL stays so the screens that send a food or a saved meal to the meal
 * (the photo, the manual one, "Repetir", "Corregir") keep working. Hoy is
 * behind the veil, inert.
 */
export function MealSheetPage() {
  const location = useLocation()
  const navigate = useNavigate()
  // Read once: the meal replaces the state of its entry when it opens.
  const [insulin] = useState(() => isInsulinSheetState(location.state))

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
        {insulin ? <InsulinContent /> : <MealContent onClose={close} />}
      </MealSheet>
    </>
  )
}

/** Insulin alone (M17), with the loading and the error of the settings. */
function InsulinContent() {
  const settings = useSettings()
  if (settings.data !== undefined) {
    return <InsulinForm settings={settings.data} />
  }
  return (
    <LoadingOrFailed title="Insulina" queries={[settings]} shapes={['h-22']} />
  )
}

/** The meal being entered, with the loading and the error of what it needs. */
function MealContent({ onClose }: { onClose: () => void }) {
  const foods = useFoods()
  const referenceFoods = useReferenceFoods()
  const settings = useSettings()
  // Only for the recent foods of the search: the sheet does not wait for
  // it, and without it (loading or failed) they are not shown.
  const recentMeals = useRecentMeals()
  // With the meal loaded, MealForm writes the title ("Corregir comida"
  // while correcting).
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
        onClose={onClose}
      />
    )
  }

  return (
    <LoadingOrFailed
      title={MEAL_TITLE}
      queries={[foods, referenceFoods, settings]}
      // The search field of an empty meal.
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
