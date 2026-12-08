import { useEffect, useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { Confirmation } from '../../../components/Confirmation.tsx'
import { FieldMessage } from '../../../components/FieldMessage.tsx'
import { Notice } from '../../../components/Notice.tsx'
import { NumberInput } from '../../../components/NumberInput.tsx'
import { button, fieldLabel } from '../../../components/styles.ts'
import {
  formatUserNumber,
  parsePositiveUserNumber,
  type PositiveNumberError,
  type PositiveNumberResult,
} from '../../../domain/dose/index.ts'
import { focusFirstInvalid } from '../../../components/focusProblem.ts'
import {
  SAVE_ERROR_MESSAGE,
  positiveNumberErrorMessage,
  ratioErrorMessage,
} from '../../../lib/errors.ts'
import type { Settings } from '../../../lib/settings.ts'
import { DOSE_FIELDS } from '../fields.ts'
import { useUpdateSettings } from '../queries.ts'
import { ratioChangeTexts, ratioExampleText } from '../ratio.ts'
import type { SettingsValues } from '../types.ts'

type FieldName = keyof SettingsValues

type FieldTexts = Record<FieldName, string>

function initialTexts(initial: Settings): FieldTexts {
  return {
    carb_ratio_g_per_unit: formatUserNumber(initial.carb_ratio_g_per_unit),
    max_dose_warning_units:
      initial.max_dose_warning_units === null
        ? ''
        : formatUserNumber(initial.max_dose_warning_units),
    max_item_grams_warning: formatUserNumber(initial.max_item_grams_warning),
  }
}

type FieldErrors = Record<FieldName, PositiveNumberError | null>

const NO_ERRORS: FieldErrors = {
  carb_ratio_g_per_unit: null,
  max_dose_warning_units: null,
  max_item_grams_warning: null,
}

/** The id of the field of each value (the capture script finds the ratio by it). */
function settingsFieldId(name: FieldName): string {
  return `settings-${name}`
}

const FIELD_TEXT = 'font-display text-xl font-semibold'

function errorOf(result: PositiveNumberResult): PositiveNumberError | null {
  return 'error' in result ? result.error : null
}

type Props = {
  /**
   * The settings in effect: the cache of useSettings, which takes the row
   * the server returns on each save right away (afterSettingsSaved), even
   * if reading them again fails.
   */
  saved: Settings
  /** The field of the row that opened the sheet: it gets the focus. */
  focusField: FieldName
  /** Once the server confirms the save; whether it changed the ratio. */
  onSaved: (changedRatio: boolean) => void
}

/**
 * The three values of "Dosis" (spec §6.8), in the sheet their rows open
 * (UX-153; until UX-155 gives each its own sheet): the ratio, with the
 * dose of example under it, and the two alerts, each with what it does
 * under it. One "Guardar" for the three; a new ratio asks first.
 */
export function SettingsForm({ saved, focusField, onSaved }: Props) {
  const updateSettings = useUpdateSettings()
  // Initialized once: a refetch after saving does not overwrite what the
  // user is editing.
  const [texts, setTexts] = useState(() => initialTexts(saved))
  // The error each field shows: the one found on its last blur or on the
  // last save attempt. It does not change while the user types (CLAUDE.md).
  const [shownErrors, setShownErrors] = useState(NO_ERRORS)
  // A new ratio asks for confirmation before saving (spec §6.8). The
  // confirmation takes the place of "Guardar": the focus goes to "No
  // cambiar" when it opens (Confirmation) and back to "Guardar" when that
  // closes it.
  const [confirmingRatio, setConfirmingRatio] = useState(false)
  const keepRatioButtonRef = useRef<HTMLButtonElement>(null)
  const saveButtonRef = useRef<HTMLButtonElement>(null)
  const formRef = useRef<HTMLFormElement>(null)

  // The field of the row that was tapped. Before the effect of the sheet,
  // which then leaves the focus where it is.
  useEffect(() => {
    document.getElementById(settingsFieldId(focusField))?.focus()
  }, [focusField])

  const results = {
    carb_ratio_g_per_unit: parsePositiveUserNumber(texts.carb_ratio_g_per_unit),
    max_dose_warning_units: parsePositiveUserNumber(
      texts.max_dose_warning_units,
    ),
    max_item_grams_warning: parsePositiveUserNumber(
      texts.max_item_grams_warning,
    ),
  }
  const ratio = results.carb_ratio_g_per_unit
  const dose = results.max_dose_warning_units
  const grams = results.max_item_grams_warning
  const values: SettingsValues | null =
    'error' in ratio || 'error' in dose || 'error' in grams
      ? null
      : {
          carb_ratio_g_per_unit: ratio.value,
          max_dose_warning_units: dose.value,
          max_item_grams_warning: grams.value,
        }

  function edit(name: FieldName, value: string) {
    setTexts((current) => ({ ...current, [name]: value }))
    setConfirmingRatio(false)
  }

  function save(toSave: SettingsValues) {
    setConfirmingRatio(false)
    const changedRatio =
      toSave.carb_ratio_g_per_unit !== saved.carb_ratio_g_per_unit
    updateSettings.mutate(
      { userId: saved.user_id, values: toSave },
      { onSuccess: () => onSaved(changedRatio) },
    )
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (updateSettings.isPending) return
    // Rendered right away, to take the user to the first error (UX-14).
    flushSync(() => {
      setShownErrors({
        carb_ratio_g_per_unit: errorOf(ratio),
        max_dose_warning_units: errorOf(dose),
        max_item_grams_warning: errorOf(grams),
      })
    })
    if (values === null) {
      focusFirstInvalid(formRef.current)
      return
    }
    // The numbers are compared, not the texts: "15" and "15,0" are the same
    // ratio. Only the alerts changed: saved right away.
    if (values.carb_ratio_g_per_unit !== saved.carb_ratio_g_per_unit) {
      setConfirmingRatio(true)
      return
    }
    save(values)
  }

  // "No cambiar": the field goes back to the ratio in effect, without saving.
  function keepRatio() {
    flushSync(() => {
      setConfirmingRatio(false)
      setTexts((current) => ({
        ...current,
        carb_ratio_g_per_unit: formatUserNumber(saved.carb_ratio_g_per_unit),
      }))
      setShownErrors((current) => ({ ...current, carb_ratio_g_per_unit: null }))
    })
    saveButtonRef.current?.focus()
  }

  const example = 'error' in ratio ? null : ratioExampleText(ratio.value)
  const change =
    confirmingRatio && values !== null
      ? ratioChangeTexts(
          saved.carb_ratio_g_per_unit,
          values.carb_ratio_g_per_unit,
        )
      : null

  return (
    <form
      ref={formRef}
      className="flex flex-col gap-5"
      onSubmit={handleSubmit}
      noValidate
    >
      {DOSE_FIELDS.map(({ name, label, accessibleNameRest, suffix, note }) => {
        const shownError = shownErrors[name]
        const inputId = settingsFieldId(name)
        const errorId = `${inputId}-error`
        const noteId = `${inputId}-note`
        // Under the ratio, the dose of example while it is valid; under an
        // alert, what it does.
        const noteText = name === 'carb_ratio_g_per_unit' ? example : note
        // VoiceOver reads the error and the note when entering the field.
        const describedBy = [
          ...(shownError !== null ? [errorId] : []),
          ...(noteText !== null ? [noteId] : []),
        ].join(' ')
        return (
          <div key={name} className="flex flex-col gap-1.5">
            <label htmlFor={inputId} className={fieldLabel}>
              {label}
              <span className="sr-only">, {accessibleNameRest}</span>
            </label>
            <div className="flex flex-col">
              <NumberInput
                id={inputId}
                name={name}
                value={texts[name]}
                onValueChange={(value) => edit(name, value)}
                onBlur={() =>
                  setShownErrors((current) => ({
                    ...current,
                    [name]: errorOf(results[name]),
                  }))
                }
                invalid={shownError !== null}
                describedBy={describedBy === '' ? undefined : describedBy}
                suffix={suffix}
                boxClassName="w-full"
                className={FIELD_TEXT}
              />
            </div>
            {shownError !== null && (
              <FieldMessage id={errorId}>
                {name === 'carb_ratio_g_per_unit'
                  ? ratioErrorMessage(shownError)
                  : positiveNumberErrorMessage(shownError)}
              </FieldMessage>
            )}
            {noteText !== null && (
              <p id={noteId} className="text-sm text-ink-soft">
                {noteText}
              </p>
            )}
          </div>
        )
      })}

      {change !== null && values !== null ? (
        <Confirmation focusRef={keepRatioButtonRef}>
          <p className="font-semibold">{change.question}</p>
          <p>{change.detail}</p>
          {/* Neither is the main one: a rare change, with consequences. */}
          <div className="flex flex-col gap-3">
            <button
              type="button"
              className={`${button.secondary} w-full`}
              onClick={() => save(values)}
            >
              Cambiar el ratio
            </button>
            <button
              ref={keepRatioButtonRef}
              type="button"
              className={`${button.secondary} w-full`}
              onClick={keepRatio}
            >
              No cambiar
            </button>
          </div>
        </Confirmation>
      ) : (
        <>
          {updateSettings.isError && (
            <Notice tone="error" role="alert">
              <p>{SAVE_ERROR_MESSAGE}</p>
            </Notice>
          )}
          <button
            ref={saveButtonRef}
            type="submit"
            className={button.primary}
            disabled={updateSettings.isPending}
          >
            {updateSettings.isPending ? 'Guardando…' : 'Guardar'}
          </button>
        </>
      )}
    </form>
  )
}
