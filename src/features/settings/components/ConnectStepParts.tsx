import type { ReactNode, Ref } from 'react'
import { FieldMessage } from '../../../components/FieldMessage.tsx'
import { press } from '../../../components/styles.ts'
import { CHOOSE_OPTION_ERROR_MESSAGE } from '../../../lib/errors.ts'

// The parts every step of the sheet that connects a sensor shares (UX-211):
// the question with its help, and the options to choose one.

/** The ids and the ref every step gets from the sheet. */
export type StepIds = {
  /** The title of the step, which names the sheet. */
  titleId: string
  /** The help under the title, which describes the field or the options. */
  helpId: string
  titleRef: Ref<HTMLHeadingElement>
}

type HeadingProps = StepIds & {
  title: string
  help: string
  /** A short line under the help, 8 px from it (UX-226), if it has one. */
  children?: ReactNode
}

/** The question as a large title and, under it, its help in gray. */
export function StepHeading({
  titleId,
  helpId,
  titleRef,
  title,
  help,
  children,
}: HeadingProps) {
  return (
    <div>
      <h2
        id={titleId}
        ref={titleRef}
        tabIndex={-1}
        className="text-title font-bold tracking-tight text-pretty outline-none"
      >
        {title}
      </h2>
      <p
        id={helpId}
        className={`mt-2 ${children === undefined ? 'mb-6' : 'mb-2'} text-sm text-pretty text-ink-soft`}
      >
        {help}
      </p>
      {children !== undefined && <div className="mb-6">{children}</div>}
    </div>
  )
}

export type StepOption<T extends string> = {
  value: T
  label: string
  /** The second line, in gray, if it has one. */
  detail?: string
}

type OptionsProps<T extends string> = {
  titleId: string
  helpId: string
  options: readonly StepOption<T>[]
  /** The option marked, or null: none comes marked unless it is the current. */
  value: T | null
  /** "Elegí una opción.", after "Seguir" without choosing. */
  error: boolean
  disabled: boolean
  /** The first option, which gets the focus with the error. */
  firstRef: Ref<HTMLButtonElement>
  /** A tap marks the option; it does not go on by itself. */
  onChange: (value: T) => void
}

/** Large options of one choice (UX-211), as a group of radios. */
export function StepOptions<T extends string>({
  titleId,
  helpId,
  options,
  value,
  error,
  disabled,
  firstRef,
  onChange,
}: OptionsProps<T>) {
  const errorId = `${titleId}-options-error`
  return (
    <div className="flex flex-col gap-3">
      <div
        role="radiogroup"
        aria-labelledby={titleId}
        aria-describedby={error ? `${helpId} ${errorId}` : helpId}
        aria-invalid={error}
        className="flex flex-col gap-3"
      >
        {options.map((option, index) => {
          const checked = option.value === value
          return (
            <button
              key={option.value}
              ref={index === 0 ? firstRef : undefined}
              type="button"
              role="radio"
              aria-checked={checked}
              disabled={disabled}
              className={`flex min-h-16 flex-col items-start justify-center rounded-card px-4 py-2 text-left disabled:opacity-60 ${
                checked
                  ? 'border-2 border-accent bg-accent-soft'
                  : 'border border-line-strong bg-surface'
              } ${press}`}
              onClick={() => onChange(option.value)}
            >
              <span className="text-base font-semibold text-ink">
                {option.label}
              </span>
              {option.detail !== undefined && (
                <span className="text-xs text-ink-soft">{option.detail}</span>
              )}
            </button>
          )
        })}
      </div>
      {error && (
        <FieldMessage id={errorId}>{CHOOSE_OPTION_ERROR_MESSAGE}</FieldMessage>
      )}
    </div>
  )
}
