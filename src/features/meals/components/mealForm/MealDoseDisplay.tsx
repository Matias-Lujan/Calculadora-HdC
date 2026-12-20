import { CircleAlert } from 'lucide-react'
import { DoseDisplay } from '../../../../components/DoseDisplay.tsx'
import {
  formatCarbsWhole,
  formatDoseCompact,
  type MealResult,
} from '../../../../domain/dose/index.ts'
import {
  INVALID_RATIO_MESSAGE,
  MEAL_OUT_OF_RANGE_MESSAGE,
  mealLiveWarningMessage,
} from '../../../../lib/errors.ts'
import type { Settings } from '../../../../lib/settings.ts'
import { doseLine, ratioText } from '../../breakdown.ts'
import { calculatedDoseWarning } from '../../mealDraft.ts'
import { CalculationButton } from '../CalculationDetails.tsx'
import { MEAL_LINE_ID } from './formIds.ts'

type Props = {
  /** calculateMeal of the items (there is at least one). */
  result: MealResult
  settings: Settings
}

/**
 * The dose display of "Anotar" and "Editar" (UX-233, UX-244, spec §6.6):
 * the total and the dose of the calculation (never written in "Rápida",
 * #161) and, under them, the ratio with the ⌄ that opens the calculation,
 * or why there is none (spec §8.4, #45). If the calculation is above the
 * alert, its warning, without asking for anything (#169).
 */
export function MealDoseDisplay({ result, settings }: Props) {
  const warning = calculatedDoseWarning(result, settings)
  return (
    <DoseDisplay
      carbs={result.ok ? formatCarbsWhole(result.totalCarbsG) : null}
      dose={{
        of: 'calculation',
        units: result.ok ? formatDoseCompact(result.doseUnits) : null,
      }}
      footer={{
        content: (
          <Footer result={result} ratio={settings.carb_ratio_g_per_unit} />
        ),
      }}
      warning={warning === null ? null : mealLiveWarningMessage(warning)}
    />
  )
}

/**
 * The row under the numbers. With a calculation, the ratio as the button
 * of the calculation: the total is shown rounded, and the division with it
 * does not always give the dose. Without one, why: focusable from code,
 * where a problem of the meal itself takes the user (MEAL_LINE_ID).
 */
function Footer({ result, ratio }: { result: MealResult; ratio: number }) {
  if (result.ok) {
    return (
      <CalculationButton
        label={ratioText(ratio)}
        foodName="la dosis"
        lines={[doseLine(result.totalCarbsG, ratio, result.doseUnits)]}
        className="w-full justify-between"
        chevronClassName="size-4 text-on-display"
      />
    )
  }
  const error = result.errors.includes('INVALID_RATIO')
    ? INVALID_RATIO_MESSAGE
    : result.errors.includes('INVALID_QUANTITY')
      ? MEAL_OUT_OF_RANGE_MESSAGE
      : null
  if (error === null) {
    return (
      <p id={MEAL_LINE_ID} tabIndex={-1} className="outline-none">
        Se calcula al completar los alimentos.
      </p>
    )
  }
  return (
    <p
      id={MEAL_LINE_ID}
      tabIndex={-1}
      className="flex items-start gap-2 py-2 text-on-display-danger outline-none"
    >
      <CircleAlert aria-hidden="true" className="size-4.5 shrink-0" />
      {error}
    </p>
  )
}
