import { useId, useRef, useState, type FormEvent } from 'react'
import { FieldMessage } from '../../../components/FieldMessage.tsx'
import { focusFirstInvalid } from '../../../components/focusProblem.ts'
import { Notice } from '../../../components/Notice.tsx'
import { NumberInput } from '../../../components/NumberInput.tsx'
import { Sheet } from '../../../components/Sheet.tsx'
import { button, group, groupNote } from '../../../components/styles.ts'
import { SAVE_ERROR_MESSAGE, rangeErrorMessage } from '../../../lib/errors.ts'
import {
  RANGE_PART_FIELDS,
  checkRange,
  glucoseRange,
  shownRangeErrors,
  type GlucoseRange,
  type RangeCheck,
  type RangeField,
  type RangePart,
  type RangeTexts,
} from '../../../lib/glucoseRange.ts'
import type { Settings } from '../../../lib/settings.ts'
import { useUpdateSettings } from '../queries.ts'
import type { RangeSample } from '../types.ts'

const FIELD_TEXT = 'font-display text-xl font-semibold'

const NO_ERRORS: RangeCheck['errors'] = { low: null, high: null, lowLine: null }

/** What each sheet says: its title, the label of each field and its note. */
const PART_TEXTS: Record<
  RangePart,
  { title: string; note: string; labels: Partial<Record<RangeField, string>> }
> = {
  range: {
    title: 'Rango objetivo',
    note: 'La franja verde del gráfico.',
    labels: { low: 'Mínimo', high: 'Máximo' },
  },
  lowLine: {
    title: 'Glucosa baja',
    note: 'La línea se pinta de rojo debajo de este valor.',
    labels: { lowLine: 'Menos de' },
  },
}

function rangeTexts(range: GlucoseRange): RangeTexts {
  return {
    low: String(range.low),
    high: String(range.high),
    lowLine: String(range.lowLine),
  }
}

type Props = {
  /** Which part it edits: the band, or the red line (UX-176). */
  part: RangePart
  /** The settings in effect: the cache of useSettings. */
  saved: Settings
  /** The chart of example, drawn with the range being typed. */
  Sample: RangeSample
  /** Once the server confirms the save. */
  onSaved: () => void
  /** The ✕, Escape or a tap on the veil: closes without saving. */
  onClose: () => void
}

/**
 * "Rango objetivo" or "Glucosa baja" (spec §6.8, UX-164, UX-176): a sheet
 * with a chart of example on top, which follows what is typed while it is
 * valid (with an error, it stays as it was), and one row per number. The
 * other part keeps what was saved, and the rules between the two are
 * checked anyway, with the error on the field of this sheet. Saved with
 * "Guardar" (UX-165): "Guardado" only when the server confirms, and then
 * the sheet closes; if it fails, the sheet keeps what was typed.
 */
export function RangeSheet({ part, saved, Sample, onSaved, onClose }: Props) {
  const updateSettings = useUpdateSettings()
  const [texts, setTexts] = useState(() => rangeTexts(glucoseRange(saved)))
  // The last valid range typed: what the chart of example draws.
  const [sample, setSample] = useState(() => glucoseRange(saved))
  // The fields left at least once; the errors shown are the ones found
  // the last time a field was left (or on saving), not while typing.
  const [left, setLeft] = useState<ReadonlySet<RangeField>>(new Set())
  const [shown, setShown] = useState(NO_ERRORS)
  const formRef = useRef<HTMLFormElement>(null)
  const titleId = useId()
  const fieldId = useId()
  const fields = RANGE_PART_FIELDS[part]
  const partTexts = PART_TEXTS[part]

  const check = checkRange(texts, part)

  function edit(name: RangeField, value: string) {
    const next = { ...texts, [name]: value }
    setTexts(next)
    const range = checkRange(next, part).range
    if (range !== null) setSample(range)
  }

  function leave(name: RangeField) {
    const nextLeft = new Set(left).add(name)
    setLeft(nextLeft)
    setShown(shownRangeErrors(check, nextLeft))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (updateSettings.isPending) return
    if (check.range === null) {
      setLeft(new Set(fields))
      setShown(check.errors)
      // After the render that marks the fields.
      requestAnimationFrame(() => focusFirstInvalid(formRef.current))
      return
    }
    // Only this sheet's numbers: the others are the saved ones.
    const values =
      part === 'range'
        ? { range_low_mgdl: check.range.low, range_high_mgdl: check.range.high }
        : { low_line_mgdl: check.range.lowLine }
    updateSettings.mutate(
      { userId: saved.user_id, values },
      { onSuccess: onSaved },
    )
  }

  return (
    <Sheet labelledBy={titleId} onClose={onClose}>
      <h2 id={titleId} className="font-display text-xl font-semibold">
        {partTexts.title}
      </h2>
      <Sample range={sample} marks={part} />
      <form
        ref={formRef}
        className="flex flex-col gap-4"
        onSubmit={handleSubmit}
        noValidate
      >
        <div className="flex flex-col gap-2">
          <div className={group}>
            {fields.map((name) => {
              const id = `${fieldId}-${name}`
              const errorId = `${id}-error`
              const error = shown[name]
              return (
                <div key={name} className="flex flex-col">
                  <div className="flex min-h-14 items-center gap-3 px-4 py-2">
                    <label htmlFor={id} className="min-w-0 flex-1 text-ink">
                      {partTexts.labels[name]}
                    </label>
                    <div className="flex flex-col">
                      <NumberInput
                        id={id}
                        name={name}
                        value={texts[name]}
                        onValueChange={(value) => edit(name, value)}
                        onBlur={() => leave(name)}
                        invalid={error !== null}
                        describedBy={error !== null ? errorId : undefined}
                        suffix="mg/dL"
                        boxClassName="w-[8.5rem]"
                        className={FIELD_TEXT}
                      />
                    </div>
                  </div>
                  {error !== null && (
                    <div className="px-4 pb-3">
                      <FieldMessage id={errorId}>
                        {rangeErrorMessage(error)}
                      </FieldMessage>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
          <p className={groupNote}>{partTexts.note}</p>
        </div>
        {updateSettings.isError && (
          <Notice tone="error" role="alert">
            <p>{SAVE_ERROR_MESSAGE}</p>
          </Notice>
        )}
        <button
          type="submit"
          className={button.primary}
          disabled={updateSettings.isPending}
        >
          {updateSettings.isPending ? 'Guardando…' : 'Guardar'}
        </button>
      </form>
    </Sheet>
  )
}
