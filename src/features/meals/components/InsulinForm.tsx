import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useNavigate } from 'react-router'
import { revealAndFocus } from '../../../components/focusProblem.ts'
import {
  parsePositiveUserNumber,
  type PositiveNumberError,
} from '../../../domain/dose/index.ts'
import {
  insulinUnitsErrorMessage,
  mealLiveWarningMessage,
} from '../../../lib/errors.ts'
import type { Settings } from '../../../lib/settings.ts'
import {
  appliedDoseWarning,
  errorOnBlur,
  toInsulinRecord,
} from '../mealDraft.ts'
import { useCreateMeal } from '../queries.ts'
import {
  savedNoticeOf,
  savedNoticeState,
  type SavedNotice,
} from '../savedNotice.ts'
import { newClientKey } from '../storedDraft.ts'
import { MEAL_SHEET_TITLE_ID, mealSheetTitle } from './MealSheet.tsx'
import { errorOf } from './mealForm/formIds.ts'
import { InsulinUnitsField } from './mealForm/InsulinUnitsField.tsx'
import { SaveSection } from './mealForm/SaveSection.tsx'

/** The field of the units: Hoy focuses it inside the tap on "Insulina". */
export const INSULIN_UNITS_ID = 'insulin-units'

/**
 * A dose of insulin alone, without food (M17, spec §6.6, #145): the units
 * (greater than 0), saved with the time of the moment "Guardar" is tapped.
 * It is not kept in sessionStorage: it is one number.
 */
export function InsulinForm({ settings }: { settings: Settings }) {
  const navigate = useNavigate()
  const [text, setText] = useState('')
  const [shownError, setShownError] = useState<PositiveNumberError | null>(null)
  const [confirming, setConfirming] = useState(false)
  const reviewButtonRef = useRef<HTMLButtonElement>(null)
  const saveButtonRef = useRef<HTMLButtonElement>(null)
  const [saved, setSaved] = useState<SavedNotice | null>(null)
  // A new key for each different value (spec §7.2, #85): a retry without
  // changes does not save it twice.
  const [clientKey, setClientKey] = useState(newClientKey)
  const [keyedText, setKeyedText] = useState(text)
  if (keyedText !== text) {
    setKeyedText(text)
    setClientKey(newClientKey())
  }
  const createMeal = useCreateMeal()
  // isPending disables the fieldset only after the next render.
  const savingRef = useRef(false)

  // Saved: to Hoy with the notice, replacing this entry (UX-59).
  useEffect(() => {
    if (saved === null) return
    void navigate('/', { replace: true, state: savedNoticeState(saved) })
  }, [saved, navigate])

  const units = parsePositiveUserNumber(text)
  const warning = appliedDoseWarning(
    'value' in units ? units.value : null,
    settings,
  )

  function save() {
    if (savingRef.current) return
    // With the time of this moment.
    const built = toInsulinRecord(text)
    if ('error' in built) return
    const { record } = built
    setConfirming(false)
    savingRef.current = true
    createMeal.mutate(
      { record, replaces: null, clientKey },
      {
        onSuccess: (result) =>
          setSaved(
            savedNoticeOf({ record, replaces: null, clientKey }, result),
          ),
        onSettled: () => {
          savingRef.current = false
        },
      },
    )
  }

  function handleSave() {
    if (savingRef.current) return
    const error = errorOf(units)
    flushSync(() => setShownError(error))
    if (error !== null) {
      // Inside the tap: iOS opens the keyboard only that way.
      revealAndFocus(document.getElementById(INSULIN_UNITS_ID))
      return
    }
    if (warning !== null) {
      setConfirming(true)
      return
    }
    save()
  }

  return (
    <>
      <h1 id={MEAL_SHEET_TITLE_ID} className={mealSheetTitle}>
        Insulina
      </h1>
      <fieldset
        className="flex min-w-0 flex-col gap-4"
        disabled={createMeal.isPending}
      >
        <InsulinUnitsField
          id={INSULIN_UNITS_ID}
          hideLabel
          value={text}
          onValueChange={(value) => {
            setConfirming(false)
            setText(value)
          }}
          onBlur={() =>
            setShownError(errorOnBlur(text, shownError, errorOf(units)))
          }
          error={
            shownError === null ? null : insulinUnitsErrorMessage(shownError)
          }
          warning={warning === null ? null : mealLiveWarningMessage(warning)}
        >
          <p>Sin comida. Se guarda con la hora actual.</p>
        </InsulinUnitsField>
        <SaveSection
          warnings={confirming && warning !== null ? [warning] : []}
          reviewButtonRef={reviewButtonRef}
          saveButtonRef={saveButtonRef}
          onReview={() => {
            flushSync(() => setConfirming(false))
            saveButtonRef.current?.focus()
          }}
          onSaveAnyway={save}
          blockedProblem={null}
          saveFailed={createMeal.isError}
          saving={createMeal.isPending}
          onSave={handleSave}
        />
      </fieldset>
    </>
  )
}
