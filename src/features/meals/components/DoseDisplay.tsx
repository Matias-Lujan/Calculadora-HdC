import { CircleAlert, TriangleAlert } from 'lucide-react'
import { useRef, useState } from 'react'
import {
  formatDose,
  unitsWord,
  type MealResult,
} from '../../../domain/dose/index.ts'
import {
  INVALID_RATIO_MESSAGE,
  MEAL_OUT_OF_RANGE_MESSAGE,
} from '../../../lib/errors.ts'
import { displayCarbsText, doseLine, ratioText } from '../breakdown.ts'
import { CalculationBubble, ChevronOpen } from './CalculationDetails.tsx'

type Props = {
  result: MealResult
  carbRatioGPerUnit: number
  /** The dose warning, already worded (mealLiveWarningMessage), or null. */
  warning: string | null
}

const CALCULATION_ID = 'meal-dose-calculation'

/** The letter of the calculated dose (48 px, up to 72 with the biggest). */
const DOSE_LETTER =
  'font-display text-[length:min(var(--text-5xl),72px)] font-bold tabular-nums'

/**
 * The "—" of the carbs, in the letter of the dose: both "—" are as wide and
 * sit on the same baseline (UX-61). Without a line height of its own, so the
 * row of the carbs keeps its height.
 */
function Dash() {
  return <span className={`${DOSE_LETTER} leading-[0]`}>—</span>
}

/**
 * Why there is no dose, said instead of the ratio line: an error of the
 * meal (spec §8.4, #45), or items to complete. null with a valid meal.
 */
function problemOf(
  result: MealResult,
): { error: boolean; text: string } | null {
  if (result.ok) return null
  if (result.errors.includes('INVALID_RATIO')) {
    return { error: true, text: INVALID_RATIO_MESSAGE }
  }
  if (result.errors.includes('INVALID_QUANTITY')) {
    return { error: true, text: MEAL_OUT_OF_RANGE_MESSAGE }
  }
  return {
    error: false,
    text: 'Para ver el total y la dosis, completá o corregí los alimentos.',
  }
}

/**
 * The dose display of Inicio (spec §6.6, docs/ux/revision-1.md UX-01): the
 * total carbs and the calculated dose, big and stuck to the top while the
 * screen scrolls, with the ratio always in sight and a "Ver la cuenta"
 * arrow that opens the calculation in a bubble under the display, without
 * making it taller (UX-60). With an item to complete or an error, "—"
 * instead of the numbers: never a partial dose. The message takes the place
 * of the ratio line, so the display keeps its height while typing. With the
 * biggest letters of the iPhone (UX-27), the numbers grow up to one and a
 * half times, so the dose and its word still fit on one line.
 */
export function DoseDisplay({ result, carbRatioGPerUnit, warning }: Props) {
  const [open, setOpen] = useState(false)
  // The bubble only exists with a valid dose: when the dose stops being
  // valid, React removes the open popover without a toggle event, so the
  // arrow is closed here too (otherwise it would come back as open).
  if (!result.ok && open) setOpen(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const dose = result.ok ? formatDose(result.doseUnits) : null
  const problem = problemOf(result)

  return (
    // Stuck to the top of the screen inside a band of paper as wide as the
    // page (-mx-4 undoes the margin of the page, AppLayout), 8 px over the
    // display, and under it 12 px that fade from paper to transparent: what
    // scrolls under it fades out instead of showing cut (UX-61). The fade is
    // behind the display (-z-10 inside the band), so its shadow stays whole,
    // and it lets touches through. -mt-2 keeps the place of the display in
    // the page. If its height changes, so does the scroll margin of Inicio.
    <div className="sticky top-[env(safe-area-inset-top)] z-10 -mx-4 -mt-2 bg-paper px-4 pt-2 after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:-z-10 after:h-3 after:bg-linear-to-b after:from-paper after:to-transparent">
      {/* In dark mode, an accent line keeps it apart from the background
          (UX-21), which is almost as dark. A size container, so the dose
          can go under the carbs when they do not fit side by side. */}
      <div className="@container flex flex-col gap-2 rounded-display border border-transparent bg-display p-4 text-on-display shadow-level-2 dark:border-accent">
        {/* A grid of two rows (UX-61): the labels on the first, at the same
            height, and the numbers on the second, on one baseline, so
            "128,3 g", "8,55" and "unidades" share it. A minimum width, so
            "Dosis calculada" does not jump when the carbs turn into "—".
            Narrower than 16rem (the rem follows the letter of the iPhone,
            UX-27: the biggest letters, or a narrow screen), one column: the
            dose goes under the carbs, never cut. */}
        <dl className="grid grid-cols-[minmax(5.5rem,auto)_1fr] items-baseline gap-x-6 @max-[16rem]:grid-cols-1">
          <dt className="col-start-1 row-start-1 text-xs text-on-display-soft">
            Hidratos
          </dt>
          <dd className="col-start-1 row-start-2 font-display text-[length:min(var(--text-2xl),36px)] leading-[1.33] font-semibold whitespace-nowrap tabular-nums">
            {result.ok ? displayCarbsText(result.totalCarbsG) : <Dash />}
          </dd>
          <dt className="col-start-2 row-start-1 text-xs text-on-display-soft @max-[16rem]:col-start-1 @max-[16rem]:row-start-3 @max-[16rem]:mt-2">
            Dosis calculada
          </dt>
          {/* The number and its word on the same baseline; with the biggest
              letters, the word goes under the number, never the number
              cut. */}
          <dd className="col-start-2 row-start-2 flex flex-wrap items-baseline gap-x-1.5 @max-[16rem]:col-start-1 @max-[16rem]:row-start-4">
            {/* When the dose changes, the background of the number lights up
                for an instant (UX-22): a new span each time. The digits
                themselves never move. */}
            <span
              key={dose ?? '—'}
              className={`-mx-1 rounded-lg px-1 ${DOSE_LETTER} leading-none motion-safe:animate-dose-flash`}
            >
              {dose ?? '—'}
            </span>
            {dose !== null && (
              <span className="text-[length:min(1rem,26px)]">
                {unitsWord(dose)}
              </span>
            )}
          </dd>
        </dl>

        {problem === null ? (
          <div className="flex min-h-11 items-center justify-between gap-2">
            <p className="text-xs text-on-display-soft">
              {ratioText(carbRatioGPerUnit)}
            </p>
            {/* ⌄ closed and ⌃ open: alone at the end of a line, a › would
              look like it goes to another screen. */}
            <button
              ref={buttonRef}
              type="button"
              aria-label="Ver la cuenta"
              aria-expanded={open}
              aria-controls={CALCULATION_ID}
              popoverTarget={CALCULATION_ID}
              className="-mr-2.5 inline-flex size-11 shrink-0 scroll-mt-0! items-center justify-center rounded-full text-on-display focus-visible:outline-on-display"
            >
              <ChevronOpen open={open} className="size-6" />
            </button>
          </div>
        ) : (
          <p
            className={`flex min-h-11 items-center gap-1.5 text-sm ${problem.error ? 'text-on-display' : 'text-on-display-soft'}`}
          >
            {problem.error && (
              <CircleAlert aria-hidden="true" className="shrink-0" />
            )}
            <span className="min-w-0">{problem.text}</span>
          </p>
        )}

        {/* The bubble points to the arrow, under the display (UX-60). */}
        {result.ok && (
          <CalculationBubble
            id={CALCULATION_ID}
            anchorRef={buttonRef}
            open={open}
            onOpenChange={setOpen}
            lines={[
              doseLine(result.totalCarbsG, carbRatioGPerUnit, result.doseUnits),
            ]}
          />
        )}

        {/* Always in the page, so the warning is announced when it shows
          (WCAG 4.1.3); empty, it takes no room. Only the warning: the
          numbers change with every key. */}
        <div role="status" className="empty:-mt-2">
          {warning !== null && (
            <p className="flex items-start gap-1.5 text-sm text-on-display-warning">
              <TriangleAlert aria-hidden="true" className="shrink-0" />
              <span className="min-w-0">{warning}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
