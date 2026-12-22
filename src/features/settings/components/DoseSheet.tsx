import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { Confirmation } from '../../../components/Confirmation.tsx'
import { FieldMessage } from '../../../components/FieldMessage.tsx'
import { focusFirstInvalid } from '../../../components/focusProblem.ts'
import { Notice } from '../../../components/Notice.tsx'
import { NumberInput } from '../../../components/NumberInput.tsx'
import { Sheet } from '../../../components/Sheet.tsx'
import { button, group, groupNote } from '../../../components/styles.ts'
import {
  formatUserNumber,
  parsePositiveUserNumber,
  type PositiveNumberError,
} from '../../../domain/dose/index.ts'
import {
  SAVE_ERROR_MESSAGE,
  positiveNumberErrorMessage,
  ratioErrorMessage,
} from '../../../lib/errors.ts'
import type { Settings } from '../../../lib/settings.ts'
import type { DoseField } from '../fields.ts'
import { useUpdateSettings } from '../queries.ts'
import { ratioChangeTexts, ratioExampleText } from '../ratio.ts'

/** The id of the field of each value (the capture script finds the ratio by it). */
function settingsFieldId(name: DoseField['name']): string {
  return `settings-${name}`
}

const FIELD_TEXT = 'font-display text-xl font-semibold'

// The grams fields take a short number and "g" ("1000 g" fits), so the
// label keeps one line; the dose alert takes "unidades".
const FIELD_WIDTH: Record<DoseField['name'], string> = {
  carb_ratio_g_per_unit: 'w-24',
  max_item_grams_warning: 'w-24',
  max_dose_warning_units: 'w-[8.5rem]',
}

type Props = {
  /** The value of the row that was tapped. */
  field: DoseField
  /**
   * The settings in effect: the cache of useSettings, which takes the row
   * the server returns on each save right away (afterSettingsSaved), even
   * if reading them again fails.
   */
  saved: Settings
  /** Once the server confirms the save; whether it changed the ratio. */
  onSaved: (changedRatio: boolean) => void
  /** The ✕, Escape or a tap on the veil: closes without saving. */
  onClose: () => void
}

/**
 * One value of "Dosis" (spec §6.8, UX-175) in its own sheet: the field to
 * the right of its label, with the focus when it opens; under it, for the
 * ratio, the dose of example while it is valid, and for an alert, what it
 * does. "Guardar" saves only this value; a new ratio asks first, in the
 * place of the button.
 */
export function DoseSheet({ field, saved, onSaved, onClose }: Props) {
  const { name, label, fieldLabel, accessibleNameRest, suffix, note } = field
  const isRatio = name === 'carb_ratio_g_per_unit'
  const updateSettings = useUpdateSettings()
  const savedValue = saved[name]
  // Initialized once: a refetch after saving does not overwrite what the
  // user is editing.
  const [text, setText] = useState(() =>
    savedValue === null ? '' : formatUserNumber(savedValue),
  )
  // The error found on the last blur or the last save attempt. It does not
  // change while the user types (CLAUDE.md).
  const [shownError, setShownError] = useState<PositiveNumberError | null>(null)
  // A new ratio asks for confirmation before saving (spec §6.8). The
  // confirmation takes the place of "Guardar": the focus goes to "No
  // cambiar" when it opens (Confirmation) and back to "Guardar" when that
  // closes it.
  const [confirmingRatio, setConfirmingRatio] = useState(false)
  const keepRatioButtonRef = useRef<HTMLButtonElement>(null)
  const saveButtonRef = useRef<HTMLButtonElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const titleId = useId()
  const inputId = settingsFieldId(name)
  const errorId = `${inputId}-error`
  const noteId = `${inputId}-note`

  // The field gets the focus when the sheet opens. This effect runs after
  // the one of the sheet, which focuses the sheet itself.
  useEffect(() => {
    document.getElementById(inputId)?.focus()
  }, [inputId])

  const result = parsePositiveUserNumber(text)
  const value = 'error' in result ? null : result.value
  const error = 'error' in result ? result.error : null

  function edit(next: string) {
    setText(next)
    setConfirmingRatio(false)
  }

  function save(toSave: number) {
    setConfirmingRatio(false)
    const changedRatio = isRatio && toSave !== saved.carb_ratio_g_per_unit
    updateSettings.mutate(
      { userId: saved.user_id, values: { [name]: toSave } },
      { onSuccess: () => onSaved(changedRatio) },
    )
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (updateSettings.isPending) return
    // Rendered right away, to take the user to the error (UX-14).
    flushSync(() => setShownError(error))
    if (value === null) {
      focusFirstInvalid(formRef.current)
      return
    }
    // The numbers are compared, not the texts: "15" and "15,0" are the same
    // ratio.
    if (isRatio && value !== saved.carb_ratio_g_per_unit) {
      setConfirmingRatio(true)
      return
    }
    save(value)
  }

  // "No cambiar": the field goes back to the ratio in effect, without saving.
  function keepRatio() {
    flushSync(() => {
      setConfirmingRatio(false)
      setText(formatUserNumber(saved.carb_ratio_g_per_unit))
      setShownError(null)
    })
    saveButtonRef.current?.focus()
  }

  // Under the ratio, the dose of example while it is valid; under an alert,
  // what it does.
  const noteText = isRatio
    ? value === null
      ? null
      : ratioExampleText(value)
    : note
  const change =
    confirmingRatio && value !== null
      ? ratioChangeTexts(saved.carb_ratio_g_per_unit, value)
      : null
  // VoiceOver reads the error and the note when entering the field.
  const describedBy = [
    ...(shownError !== null ? [errorId] : []),
    ...(noteText !== null ? [noteId] : []),
  ].join(' ')

  return (
    <Sheet labelledBy={titleId} title={label} onClose={onClose}>
      <form
        ref={formRef}
        className="flex flex-col gap-4"
        onSubmit={handleSubmit}
        noValidate
      >
        <div className="flex flex-col gap-2">
          <div className={group}>
            <div className="flex flex-col">
              <div className="flex min-h-14 items-center gap-3 px-4 py-2">
                <label
                  htmlFor={inputId}
                  className="min-w-0 flex-1 text-pretty text-ink"
                >
                  {fieldLabel}
                  {accessibleNameRest !== null && (
                    <span className="sr-only"> {accessibleNameRest}</span>
                  )}
                </label>
                <div className="flex flex-col">
                  <NumberInput
                    id={inputId}
                    name={name}
                    value={text}
                    onValueChange={edit}
                    onBlur={() => setShownError(error)}
                    invalid={shownError !== null}
                    describedBy={describedBy === '' ? undefined : describedBy}
                    suffix={suffix}
                    boxClassName={FIELD_WIDTH[name]}
                    className={FIELD_TEXT}
                  />
                </div>
              </div>
              {/* Inside the card, under the field, as in the range sheets. */}
              {shownError !== null && (
                <div className="px-4 pb-3">
                  <FieldMessage id={errorId}>
                    {isRatio
                      ? ratioErrorMessage(shownError)
                      : positiveNumberErrorMessage(shownError)}
                  </FieldMessage>
                </div>
              )}
            </div>
          </div>
          {noteText !== null && (
            <p id={noteId} className={groupNote}>
              {noteText}
            </p>
          )}
        </div>

        {change !== null && value !== null ? (
          <Confirmation focusRef={keepRatioButtonRef}>
            <p className="font-semibold">{change.question}</p>
            <p>{change.detail}</p>
            {/* Neither is the main one: a rare change, with consequences. */}
            <div className="flex flex-col gap-3">
              <button
                type="button"
                className={`${button.secondary} w-full`}
                onClick={() => save(value)}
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
    </Sheet>
  )
}
