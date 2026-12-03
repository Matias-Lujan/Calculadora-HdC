import { Syringe } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useNavigate } from 'react-router'
import { FieldMessage } from '../../../components/FieldMessage.tsx'
import { revealAndFocus } from '../../../components/focusProblem.ts'
import { basalCircle, markCircle, press } from '../../../components/styles.ts'
import {
  parsePositiveUserNumber,
  type PositiveNumberError,
} from '../../../domain/dose/index.ts'
import {
  INSULIN_TYPE_REQUIRED_MESSAGE,
  insulinUnitsErrorMessage,
  mealLiveWarningMessage,
} from '../../../lib/errors.ts'
import type { Settings } from '../../../lib/settings.ts'
import {
  errorOnBlur,
  insulinOnlyWarning,
  toInsulinRecord,
} from '../mealDraft.ts'
import { insulinName, lastBasalText, NO_LAST_BASAL_TEXT } from '../history.ts'
import { useCreateMeal, useLastBasal } from '../queries.ts'
import {
  savedNoticeOf,
  savedNoticeState,
  type SavedNotice,
} from '../savedNotice.ts'
import { newClientKey } from '../storedDraft.ts'
import type { InsulinType } from '../types.ts'
import { useNow } from '../useNow.ts'
import { MEAL_SHEET_TITLE_ID, mealSheetTitle } from './MealSheet.tsx'
import { errorOf } from './mealForm/formIds.ts'
import { InsulinUnitsField } from './mealForm/InsulinUnitsField.tsx'
import { SaveSection } from './mealForm/SaveSection.tsx'

/** The field of the units: Hoy focuses it inside the tap on "Insulina". */
export const INSULIN_UNITS_ID = 'insulin-units'

// "Rápida" or "Lenta" (M18, #152, #154): the first option takes the focus
// when "Guardar" is tapped without choosing.
const INSULIN_TYPE_FIRST_ID = 'insulin-type-rapid'
const INSULIN_TYPE_ERROR_ID = 'insulin-type-error'
const LAST_BASAL_ID = 'insulin-last-basal'

// Each one with its mark of the glucose chart (UX-107).
const INSULIN_TYPE_OPTIONS: {
  value: InsulinType
  label: string
  circle: string
}[] = [
  { value: 'rapid', label: 'Rápida', circle: markCircle },
  { value: 'basal', label: 'Lenta', circle: basalCircle },
]

/**
 * A dose of insulin alone, without food (M17, spec §6.6, #145): which
 * insulin it is, "Rápida" or "Lenta" (M18, #152), and the units (greater
 * than 0). The choice goes first, in two rows with a round mark, one over
 * the other, and starts with none chosen, so a basal one is never saved as
 * rapid by mistake; the sheet opens without the keyboard, and choosing with
 * a tap moves the focus to the units inside that tap, so the keyboard opens
 * then (#154). Saved with the time of the moment "Guardar" is tapped.
 * Only a rapid one warns of a dose above the alert. It is not kept in
 * sessionStorage: it is one number. With "Lenta" chosen, the last basal one
 * is shown under it, as a fact (UX-109); "Guardar" says which insulin is
 * saved (UX-107).
 */
export function InsulinForm({ settings }: { settings: Settings }) {
  const navigate = useNavigate()
  const [text, setText] = useState('')
  const [insulinType, setInsulinType] = useState<InsulinType | null>(null)
  const [typeMissing, setTypeMissing] = useState(false)
  const [shownError, setShownError] = useState<PositiveNumberError | null>(null)
  const [confirming, setConfirming] = useState(false)
  const reviewButtonRef = useRef<HTMLButtonElement>(null)
  const saveButtonRef = useRef<HTMLButtonElement>(null)
  const [saved, setSaved] = useState<SavedNotice | null>(null)
  // A new key for each different value (spec §7.2, #85): a retry without
  // changes does not save it twice.
  const [clientKey, setClientKey] = useState(newClientKey)
  const keyed = `${text}|${insulinType}`
  const [keyedValue, setKeyedValue] = useState(keyed)
  if (keyedValue !== keyed) {
    setKeyedValue(keyed)
    setClientKey(newClientKey())
  }
  const createMeal = useCreateMeal()
  // Read when the sheet opens, so it is there when "Lenta" is chosen.
  const lastBasal = useLastBasal()
  const now = useNow()
  // Loading or failed: nothing is shown.
  const showLastBasal = insulinType === 'basal' && lastBasal.isSuccess
  // isPending disables the fieldset only after the next render.
  const savingRef = useRef(false)

  // Saved: to Hoy with the notice, replacing this entry (UX-59).
  useEffect(() => {
    if (saved === null) return
    void navigate('/', { replace: true, state: savedNoticeState(saved) })
  }, [saved, navigate])

  const units = parsePositiveUserNumber(text)
  const warning = insulinOnlyWarning(
    'value' in units ? units.value : null,
    insulinType,
    settings,
  )

  function choose(value: InsulinType) {
    setConfirming(false)
    setTypeMissing(false)
    setInsulinType(value)
  }

  function save() {
    if (savingRef.current) return
    if (insulinType === null) return
    // With the time of this moment.
    const built = toInsulinRecord(text, insulinType)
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
    flushSync(() => {
      setShownError(error)
      setTypeMissing(insulinType === null)
    })
    // The first problem on the screen takes the focus.
    if (insulinType === null) {
      revealAndFocus(document.getElementById(INSULIN_TYPE_FIRST_ID))
      return
    }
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
        <div className="flex flex-col gap-1">
          <div
            role="radiogroup"
            aria-label="Qué insulina"
            className="flex flex-col overflow-hidden rounded-control border-[1.5px] border-line-strong bg-surface shadow-level-1"
          >
            {INSULIN_TYPE_OPTIONS.map(({ value, label, circle }, index) => {
              const checked = insulinType === value
              const describedBy = [
                typeMissing ? INSULIN_TYPE_ERROR_ID : null,
                value === 'basal' && showLastBasal ? LAST_BASAL_ID : null,
              ]
                .filter((id) => id !== null)
                .join(' ')
              return (
                <label
                  key={value}
                  onClick={(event) => {
                    // A tap on the row (the arrows of a keyboard change the
                    // radio, not this; a tap has detail > 0, the click the
                    // row passes to its radio does not): chosen here, and on
                    // to the units inside the tap, so iOS opens the keyboard.
                    if (event.detail === 0) return
                    event.preventDefault()
                    flushSync(() => choose(value))
                    document.getElementById(INSULIN_UNITS_ID)?.focus()
                  }}
                  className={`flex min-h-14 cursor-pointer items-center gap-3 px-4 text-lg text-ink has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-accent ${index > 0 ? 'border-t border-line' : ''} ${checked ? 'font-semibold' : ''} ${press}`}
                >
                  <input
                    id={value === 'rapid' ? INSULIN_TYPE_FIRST_ID : undefined}
                    type="radio"
                    name="insulin-type"
                    value={value}
                    checked={checked}
                    aria-describedby={
                      describedBy === '' ? undefined : describedBy
                    }
                    className="sr-only"
                    onChange={() => choose(value)}
                  />
                  <span
                    aria-hidden="true"
                    className={`flex size-6 shrink-0 items-center justify-center rounded-full border-2 ${checked ? 'border-accent' : 'border-line-strong'}`}
                  >
                    {checked && (
                      <span className="size-3 rounded-full bg-accent" />
                    )}
                  </span>
                  <span className="flex-1">{label}</span>
                  <span aria-hidden="true" className={circle}>
                    <Syringe className="size-4" strokeWidth={2} />
                  </span>
                </label>
              )
            })}
            {showLastBasal && (
              // Aligned with the text of the rows, not with the round mark.
              <p
                id={LAST_BASAL_ID}
                className="-mt-2 pr-4 pb-3 pl-13 text-sm text-ink-soft"
              >
                {lastBasal.data === null ? (
                  NO_LAST_BASAL_TEXT
                ) : (
                  <>
                    Última lenta:{' '}
                    <span className="font-semibold text-ink tabular-nums">
                      {lastBasalText(lastBasal.data, new Date(now))}
                    </span>
                  </>
                )}
              </p>
            )}
          </div>
          {typeMissing && (
            <FieldMessage id={INSULIN_TYPE_ERROR_ID}>
              {INSULIN_TYPE_REQUIRED_MESSAGE}
            </FieldMessage>
          )}
        </div>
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
          <p>Se guarda con la hora actual.</p>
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
          saveLabel={
            insulinType === null
              ? 'Guardar'
              : `Guardar ${insulinName(insulinType).toLowerCase()}`
          }
        />
      </fieldset>
    </>
  )
}
