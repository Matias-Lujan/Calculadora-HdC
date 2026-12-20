import { useEffect, useMemo, useRef } from 'react'
import { mealLiveWarningMessage } from '../../../../lib/errors.ts'
import type { Food } from '../../../../lib/foods.ts'
import { appliedDoseWarning, insulinUnits } from '../../mealDraft.ts'
import type { EditSkippedItem } from '../../mealCopy.ts'
import { recentFoods } from '../../recentMeals.ts'
import type { InitialEntryForm } from '../../storedDraft.ts'
import { enabledTableFoods, tableFoodAsMealFood } from '../../tableFoods.ts'
import type { RecentMeal, ReferenceFood } from '../../types.ts'
import { FoodSearchSheet } from '../FoodSearchSheet.tsx'
import { AddFoodSection } from './AddFoodSection.tsx'
import { InsulinRows } from './InsulinRows.tsx'
import { MealDoseDisplay } from './MealDoseDisplay.tsx'
import { MealItemList } from './MealItemList.tsx'
import { MealNotices } from './MealNotices.tsx'
import { SaveSection } from './SaveSection.tsx'
import { UncountedSection } from './UncountedSection.tsx'
import type { EntryFieldsState } from './useEntryFields.ts'

type Props = {
  fields: EntryFieldsState
  foods: Food[]
  /** The reference table (spec §5.2), picked directly (spec §6.2). */
  referenceFoods: ReferenceFood[]
  /**
   * The last meals, for the recent foods of the search; undefined while
   * they load (or if they could not be read): then they are not shown.
   */
  recentMeals: RecentMeal[] | undefined
  /** A save is in progress: the fields are disabled. */
  saving: boolean
  /** The last save failed: its error stays until the next one. */
  saveFailed: boolean
  /** A food from the photo that could not be added, or null. */
  notUsableFood: InitialEntryForm['notUsableFood']
  /** "Editar": the foods of the saved meal that could not be brought. */
  skipped?: readonly EditSkippedItem[]
  /** Whether "Lenta" shows the last one saved. */
  showLastBasal: boolean
  /** The path of this sheet: a new food from the search goes back to it. */
  returnTo: string
  /** "Guardar": the caller checks its lock and calls fields.submit. */
  onSave: () => void
}

// The title of each group of the sheet: small, in capitals and gray, like
// the Settings of the iPhone (UX-132).
const groupTitle = 'text-xs font-semibold tracking-wide text-ink-soft uppercase'

// The scroll margin of everything under the dose display, set while it is
// there: its height and 20 px more (UX-233).
const SCROLL_MARGIN_VAR = '--entry-scroll-margin'

/**
 * The fields of "Anotar" and "Editar" (M18, UX-125, spec §6.6): always the
 * same two groups, in sight and in the same order. "Comida": the items with
 * the carbs of each (§8.3), or something eaten without counting it.
 * "Insulina": "Rápida" and "Lenta", each noted only if something is
 * written. Then "Guardar", and the search over the sheet while it is open.
 * With foods, the dose display goes first and stays on top while the rest
 * scrolls (UX-233).
 */
export function EntryFields({
  fields,
  foods,
  referenceFoods,
  recentMeals,
  saving,
  saveFailed,
  notUsableFood,
  skipped = [],
  showLastBasal,
  returnTo,
  onSave,
}: Props) {
  const { items, inputs, result, settings, uncounted, removed } = fields
  // Only the tables the user has on (M26); turning one off does not take
  // out what is already in the meal.
  const tableFoods = useMemo(
    () =>
      enabledTableFoods(referenceFoods, settings.reference_tables).map(
        tableFoodAsMealFood,
      ),
    [referenceFoods, settings.reference_tables],
  )
  // The foods of always of the search (M17), from the last meals and today's
  // catalog.
  const recents = useMemo(
    () => recentFoods(recentMeals ?? [], foods),
    [recentMeals, foods],
  )
  // The warning of the rapid dose typed, in sight as soon as it appears
  // (spec §8.5); the calculated dose no longer warns (M18).
  const rapidUnits = insulinUnits(fields.rapidText, fields.loaded.rapid)
  const rapidWarning = appliedDoseWarning(
    'value' in rapidUnits ? rapidUnits.value : null,
    settings,
  )

  // The dose display, only with foods (without them, "Comida" goes first).
  const showDisplay = items.length > 0 && uncounted === null
  const displayRef = useRef<HTMLDivElement>(null)
  const belowRef = useRef<HTMLDivElement>(null)
  // What gets the focus never stays under the display (WCAG 2.4.11): the
  // scroll margin of what is under it is its height, measured (it changes
  // with the size of the letter and its messages), and 20 px more. Without
  // the display, the usual one.
  useEffect(() => {
    const display = displayRef.current
    const below = belowRef.current
    if (!showDisplay || display === null || below === null) return
    const observer = new ResizeObserver(() => {
      below.style.setProperty(
        SCROLL_MARGIN_VAR,
        `${display.offsetHeight + 20}px`,
      )
    })
    observer.observe(display)
    return () => {
      observer.disconnect()
      below.style.removeProperty(SCROLL_MARGIN_VAR)
    }
  }, [showDisplay])

  return (
    <>
      {/* While the search is open over the sheet, the rest of the
          page is inert (the bar too, in an effect). */}
      <fieldset
        className="flex min-w-0 flex-col gap-6"
        disabled={saving}
        inert={fields.searchOpen}
      >
        {showDisplay && (
          // Stuck to the top of the part that scrolls, under the time,
          // over the background of the sheet; what passes under it fades
          // in a strip of 12 px that does not catch the taps (UX-61).
          <div
            ref={displayRef}
            className="sticky top-0 z-10 -mx-4 bg-paper px-4"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-full h-3 bg-linear-to-b from-paper to-transparent"
            />
            {/* Positioned, so its shadow goes over the strip. */}
            <div className="relative">
              <MealDoseDisplay result={result} settings={settings} />
            </div>
          </div>
        )}

        <div
          ref={belowRef}
          className="flex flex-col gap-6 [&_*]:scroll-mt-[var(--entry-scroll-margin,0px)]"
        >
          <MealNotices
            doseAlertMissing={settings.max_dose_warning_units === null}
            notUsableFood={notUsableFood}
          />

          <section
            aria-labelledby="entry-meal-title"
            className="flex flex-col gap-3"
          >
            <h2 id="entry-meal-title" className={groupTitle}>
              Comida
            </h2>
            {uncounted === null && (
              <>
                {(items.length > 0 ||
                  removed !== null ||
                  skipped.length > 0) && (
                  <MealItemList
                    items={items}
                    inputs={inputs}
                    result={result}
                    settings={settings}
                    shownErrors={fields.shownErrors}
                    removed={removed}
                    skipped={skipped}
                    undoButtonRef={fields.undoButtonRef}
                    onUndo={fields.undoRemove}
                    onQuantityChange={fields.changeQuantity}
                    onShownError={fields.setShownError}
                    onModeChange={fields.changeMode}
                    onRemove={fields.remove}
                  />
                )}
                <AddFoodSection
                  hasItems={items.length > 0}
                  onOpenSearch={fields.openSearch}
                />
              </>
            )}
            {/* Only for a meal without foods: with one, it has its count. */}
            {items.length === 0 && (
              <UncountedSection
                checked={uncounted !== null}
                notesText={uncounted?.notesText ?? fields.parkedNotes}
                onCheckedChange={fields.changeUncounted}
                onNotesChange={fields.changeNotes}
              />
            )}
          </section>

          <section
            aria-labelledby="entry-insulin-title"
            className="flex flex-col gap-3"
          >
            <h2 id="entry-insulin-title" className={groupTitle}>
              Insulina
            </h2>
            <InsulinRows
              rapid={{
                text: fields.rapidText,
                shownError: fields.rowErrors.rapid,
                loaded: fields.loaded.rapid,
              }}
              basal={{
                text: fields.basalText,
                shownError: fields.rowErrors.basal,
                loaded: fields.loaded.basal,
              }}
              rapidWarning={
                rapidWarning === null
                  ? null
                  : mealLiveWarningMessage(rapidWarning)
              }
              showLastBasal={showLastBasal}
              onTextChange={fields.setRowText}
              onShownErrorChange={fields.setRowError}
            />
          </section>

          <div className="flex flex-col gap-4">
            <SaveSection
              blockedProblem={fields.blockedProblem}
              saveFailed={saveFailed}
              saving={saving}
              onSave={onSave}
            />
          </div>
        </div>
      </fieldset>

      {/* Outside the fieldset, which is inert while it is open. */}
      {fields.searchOpen && (
        <FoodSearchSheet
          foods={foods}
          tableFoods={tableFoods}
          recents={recents}
          onPick={fields.pick}
          onClose={fields.closeSearch}
          returnTo={returnTo}
        />
      )}
    </>
  )
}
