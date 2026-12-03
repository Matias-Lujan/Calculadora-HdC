import type { ReactNode, RefObject } from 'react'
import { FieldMessage } from '../../../../components/FieldMessage.tsx'
import { NumberInput } from '../../../../components/NumberInput.tsx'
import { fieldLabel } from '../../../../components/styles.ts'

type Props = {
  /** The id of the field; its label, line, error and warning hang from it. */
  id: string
  /** The group, focusable only from code, if the form takes the user there. */
  groupId?: string
  groupRef?: RefObject<HTMLDivElement | null>
  value: string
  onValueChange: (text: string) => void
  onBlur: () => void
  /** The error, already worded, or null. */
  error: string | null
  /** The dose warning, already worded, or null. */
  warning: string | null
  /** The label only for screen readers, where the sheet's title already
   * says "Insulina" (insulin alone, UX-105). */
  hideLabel?: boolean
  /** The line under the field, if any. */
  children?: ReactNode
}

/**
 * The big field "Insulina" in units (M17, spec §6.6), the same in a meal,
 * in insulin alone and in a meal not counted: the label, the field with
 * "unidades" inside, its error, a line under it and the dose warning, which
 * is announced as soon as it shows.
 */
export function InsulinUnitsField({
  id,
  groupId,
  groupRef,
  value,
  onValueChange,
  onBlur,
  error,
  warning,
  hideLabel = false,
  children,
}: Props) {
  const lineId = `${id}-line`
  const errorId = `${id}-error`
  const warningId = `${id}-warning`
  const describedBy = [
    ...(children !== undefined ? [lineId] : []),
    ...(error !== null ? [errorId] : []),
    ...(warning !== null ? [warningId] : []),
  ].join(' ')

  return (
    // A group named by its label: where a form can leave the focus without
    // opening the keyboard.
    <div
      ref={groupRef}
      id={groupId}
      role="group"
      aria-labelledby={`${id}-label`}
      tabIndex={-1}
      className="flex flex-col gap-2 outline-none"
    >
      <label
        id={`${id}-label`}
        htmlFor={id}
        className={hideLabel ? 'sr-only' : fieldLabel}
      >
        Insulina
        {/* "unidades" is written inside the field, only seen. */}
        <span className="sr-only"> (unidades)</span>
      </label>
      {/* NumberInput writes a value that changes from outside to the
          field (the calculated dose of a meal). */}
      <NumberInput
        id={id}
        name={id}
        value={value}
        onValueChange={onValueChange}
        onBlur={onBlur}
        invalid={error !== null}
        describedBy={describedBy}
        suffix="unidades"
        // `!`: the shared field sets text-base, which otherwise wins (UX-103).
        className="h-22 font-display text-5xl! font-semibold"
      />
      {error !== null && <FieldMessage id={errorId}>{error}</FieldMessage>}

      {children !== undefined && (
        <div id={lineId} className="text-[15px] text-ink-soft tabular-nums">
          {children}
        </div>
      )}

      {/* Always in the page, so the warning is announced when it shows
          (WCAG 4.1.3); empty, it takes no room. */}
      <div role="status" className="empty:-mt-2">
        {warning !== null && (
          <FieldMessage id={warningId} tone="warning">
            {warning}
          </FieldMessage>
        )}
      </div>
    </div>
  )
}
