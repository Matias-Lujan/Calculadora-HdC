import { FieldMessage } from '../../../components/FieldMessage.tsx'
import { InfoTip } from '../../../components/InfoTip.tsx'
import {
  field,
  fieldLabel,
  press,
  segmented as segmentedStyles,
} from '../../../components/styles.ts'
import {
  foodFieldErrorMessage,
  type FoodFieldError,
  type RequiredFoodField,
} from '../../../lib/errors.ts'

// Small building blocks of the food form. No logic: they only lay out a
// label, a control and its error.

type FieldErrorProps = {
  id: string
  error: FoodFieldError | undefined
  /** The field, so an empty one says what to write in it (UX-14). */
  field?: RequiredFoodField
}

export function FieldError({ id, error, field }: FieldErrorProps) {
  if (error === undefined) return null
  return (
    <FieldMessage id={id}>{foodFieldErrorMessage(error, field)}</FieldMessage>
  )
}

type TextFieldProps = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  error?: FoodFieldError | undefined
  /**
   * An example, under the field ("Por ejemplo: alfajor"): written inside it,
   * it would go away when typing and have little contrast (UX-26).
   */
  hint?: string
  multiline?: boolean
}

export function TextField({
  id,
  label,
  value,
  onChange,
  onBlur,
  error,
  hint,
  multiline = false,
}: TextFieldProps) {
  const errorId = `${id}-error`
  const hintId = `${id}-hint`
  const invalid = error !== undefined
  const describedBy = [
    hint !== undefined ? hintId : null,
    invalid ? errorId : null,
  ]
    .filter((value) => value !== null)
    .join(' ')
  const shared = {
    id,
    name: id,
    value,
    onBlur,
    'aria-invalid': invalid,
    'aria-describedby': describedBy === '' ? undefined : describedBy,
    className: field,
  }
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className={fieldLabel}>
        {label}
      </label>
      {multiline ? (
        <textarea
          {...shared}
          rows={3}
          className={`${shared.className} py-2`}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <input
          {...shared}
          type="text"
          autoComplete="off"
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      {hint !== undefined && (
        <p id={hintId} className="text-sm text-ink-soft">
          {hint}
        </p>
      )}
      <FieldError id={errorId} error={error} />
    </div>
  )
}

type RadioOption<T extends string> = {
  value: T
  label: string
  /** Smaller, under the label. Only one per line. */
  detail?: string | null
  /** A number to compare between the options, on the right. Only one per line. */
  amount?: string
}

type RadioGroupProps<T extends string> = {
  name: string
  legend: string
  /** Explanation behind an ⓘ next to the legend, if any. */
  info?: string
  options: readonly RadioOption<T>[]
  value: T | null
  onChange: (value: T) => void
  error?: FoodFieldError | undefined
  /**
   * Two short options side by side (Sí/No), instead of a box with one per
   * line (UX-252). In both, none is chosen until the user picks one.
   */
  segmented?: boolean
}

/** A box with an option per row: the whole row is tapped. */
const optionRows = {
  group: 'divide-y divide-line rounded-card border border-line bg-surface',
  option: `flex min-h-14 cursor-pointer items-center gap-3 px-4 py-1.5 text-base has-checked:font-semibold ${press}`,
} as const

export function RadioGroup<T extends string>({
  name,
  legend,
  info,
  options,
  value,
  onChange,
  error,
  segmented = false,
}: RadioGroupProps<T>) {
  const errorId = `${name}-error`
  const legendId = `${name}-legend`
  const invalid = error !== undefined
  return (
    // Named with aria-labelledby instead of a <legend>, so the ⓘ can sit
    // next to the text without becoming part of the group's name.
    <fieldset
      className="flex flex-col gap-1"
      aria-labelledby={legendId}
      aria-invalid={invalid}
      aria-describedby={invalid ? errorId : undefined}
    >
      <div className="flex flex-wrap items-center gap-x-1">
        <span id={legendId} className={fieldLabel}>
          {legend}
        </span>
        {info !== undefined && <InfoTip text={info} />}
      </div>
      <div className={segmented ? segmentedStyles.group : optionRows.group}>
        {options.map((option) => (
          <label
            key={option.value}
            className={
              segmented
                ? `${segmentedStyles.option} px-3 text-ink ${segmentedStyles.checked}`
                : optionRows.option
            }
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className={
                segmented ? 'sr-only' : 'size-5 shrink-0 accent-accent'
              }
            />
            {segmented ? (
              option.label
            ) : (
              // The amount never breaks in two lines: with large text, it
              // goes whole below the label.
              <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3">
                <span className="min-w-0 flex-1 basis-32">
                  {option.label}
                  {option.detail != null && (
                    <span className="block text-xs font-normal text-ink-soft">
                      {option.detail}
                    </span>
                  )}
                </span>{' '}
                {option.amount !== undefined && (
                  <span className="ml-auto max-w-full shrink-0 text-right tabular-nums">
                    {option.amount}
                  </span>
                )}
              </span>
            )}
          </label>
        ))}
      </div>
      <FieldError id={errorId} error={error} />
    </fieldset>
  )
}
