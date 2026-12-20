import { useNavigate } from 'react-router'
import { useFoods } from '../../../lib/foods.ts'
import { sheetCloseDelta } from '../../../lib/mealSheetHistory.ts'
import { useSettings } from '../../../lib/settings.ts'
import { MEAL_TITLE, MealForm } from '../components/MealForm.tsx'
import { MealSheet } from '../components/MealSheet.tsx'
import { MealSheetGlucose } from '../components/MealSheetGlucose.tsx'
import { LoadingOrFailed } from '../components/mealForm/LoadingOrFailed.tsx'
import { formatMealDateTime } from '../eatenAt.ts'
import { useRecentMeals, useReferenceFoods } from '../queries.ts'
import { useNow } from '../useNow.ts'
import { GlucoseChartPage } from './GlucoseChartPage.tsx'

/**
 * `/meal`: Hoy with the sheet "Anotar" open over it (M17, M18, spec §6.6). The
 * URL stays so the screens that send a food to the meal (the photo, the
 * manual one) keep working. Hoy is behind the veil, inert.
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
      <MealNowSheet onClose={close} />
    </>
  )
}

/**
 * The sheet, with the time under the title following the clock, also while
 * what it needs loads (so nothing moves when it arrives), and the glucose of
 * the sensor beside it (UX-237), on the same clock. Apart from the
 * page, so the clock does not draw Hoy again behind the veil.
 */
function MealNowSheet({ onClose }: { onClose: () => void }) {
  const clock = useNow()
  return (
    <MealSheet
      title={MEAL_TITLE}
      time={formatMealDateTime(new Date(clock).toISOString(), new Date(clock))}
      glucose={<MealSheetGlucose now={clock} />}
      onClose={onClose}
    >
      <MealContent />
    </MealSheet>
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
      queries={[foods, referenceFoods, settings]}
      // The search field of an empty sheet.
      shapes={['h-12']}
    />
  )
}
