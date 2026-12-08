import { useId, useRef, useState, type FormEvent } from 'react'
import { FieldMessage } from '../../../components/FieldMessage.tsx'
import { focusFirstInvalid } from '../../../components/focusProblem.ts'
import { Notice } from '../../../components/Notice.tsx'
import { NumberInput } from '../../../components/NumberInput.tsx'
import { Sheet } from '../../../components/Sheet.tsx'
import { button, card } from '../../../components/styles.ts'
import { SAVE_ERROR_MESSAGE, rangeErrorMessage } from '../../../lib/errors.ts'
import {
  DEFAULT_GLUCOSE_RANGE,
  checkRange,
  glucoseRange,
  shownRangeErrors,
  type GlucoseRange,
  type RangeCheck,
  type RangeField,
  type RangeTexts,
} from '../../../lib/glucoseRange.ts'
import type { Settings } from '../../../lib/settings.ts'
import { useUpdateSettings } from '../queries.ts'
import type { RangeSample } from '../types.ts'

const FIELD_TEXT = 'font-display text-xl font-semibold'

const NO_ERRORS: RangeCheck['errors'] = { low: null, high: null, lowLine: null }

function rangeTexts(range: GlucoseRange): RangeTexts {
  return {
    low: String(range.low),
    high: String(range.high),
    lowLine: String(range.lowLine),
  }
}

type Props = {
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
 * "Rango objetivo" (spec §6.8, UX-144, form A; "Tu rango" until UX-154): a sheet with a chart of example
 * on top, which follows what is typed while it is valid (with an error, it
 * stays as it was), and two phrases with the numbers in the middle, like
 * the ratio. Saved with "Guardar rango" (UX-145): "Guardado" only when the
 * server confirms, and then the sheet closes; if it fails, the sheet keeps
 * what was typed. "Volver a…" only fills the fields.
 */
export function RangeSheet({ saved, Sample, onSaved, onClose }: Props) {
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
  const lowId = useId()
  const highId = useId()
  const lineId = useId()
  const lowErrorId = useId()
  const highErrorId = useId()
  const lineErrorId = useId()

  const check = checkRange(texts)

  function edit(name: RangeField, value: string) {
    const next = { ...texts, [name]: value }
    setTexts(next)
    const range = checkRange(next).range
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
      setLeft(new Set(['low', 'high', 'lowLine']))
      setShown(check.errors)
      // After the render that marks the fields.
      requestAnimationFrame(() => focusFirstInvalid(formRef.current))
      return
    }
    updateSettings.mutate(
      {
        userId: saved.user_id,
        values: {
          range_low_mgdl: check.range.low,
          range_high_mgdl: check.range.high,
          low_line_mgdl: check.range.lowLine,
        },
      },
      { onSuccess: onSaved },
    )
  }

  function reset() {
    setTexts(rangeTexts(DEFAULT_GLUCOSE_RANGE))
    setSample(DEFAULT_GLUCOSE_RANGE)
    setLeft(new Set())
    setShown(NO_ERRORS)
  }

  const field = (
    id: string,
    name: RangeField,
    errorId: string,
    invalid: boolean,
  ) => (
    <NumberInput
      id={id}
      name={name}
      value={texts[name]}
      onValueChange={(value) => edit(name, value)}
      onBlur={() => leave(name)}
      invalid={invalid}
      describedBy={invalid ? errorId : undefined}
      boxClassName="w-[5.5rem]"
      className={FIELD_TEXT}
    />
  )
  const reference = DEFAULT_GLUCOSE_RANGE

  return (
    <Sheet labelledBy={titleId} onClose={onClose}>
      <h2 id={titleId} className="font-display text-xl font-semibold">
        Rango objetivo
      </h2>
      <div className="flex flex-col gap-1">
        <Sample range={sample} />
        <p aria-hidden="true" className="px-1 text-xs text-ink-soft">
          Ejemplo
        </p>
      </div>
      <form
        ref={formRef}
        className="flex flex-col gap-4"
        onSubmit={handleSubmit}
        noValidate
      >
        <div className={`${card} flex flex-col gap-3`}>
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <label htmlFor={lowId}>
                Franja verde de
                <span className="sr-only"> cuántos mg/dL</span>
              </label>
              <div className="flex flex-col">
                {field(lowId, 'low', lowErrorId, shown.low !== null)}
              </div>
              <label htmlFor={highId}>
                a<span className="sr-only"> cuántos mg/dL</span>
              </label>
              <div className="flex flex-col">
                {field(highId, 'high', highErrorId, shown.high !== null)}
              </div>
              <span aria-hidden="true">mg/dL</span>
            </div>
            {shown.low !== null && (
              <FieldMessage id={lowErrorId}>
                {rangeErrorMessage(shown.low)}
              </FieldMessage>
            )}
            {shown.high !== null && (
              <FieldMessage id={highErrorId}>
                {rangeErrorMessage(shown.high)}
              </FieldMessage>
            )}
          </div>
          <hr className="border-line" />
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <label htmlFor={lineId}>
                Línea roja debajo de
                <span className="sr-only"> cuántos mg/dL</span>
              </label>
              <div className="flex flex-col">
                {field(lineId, 'lowLine', lineErrorId, shown.lowLine !== null)}
              </div>
              <span aria-hidden="true">mg/dL</span>
            </div>
            {shown.lowLine !== null && (
              <FieldMessage id={lineErrorId}>
                {rangeErrorMessage(shown.lowLine)}
              </FieldMessage>
            )}
          </div>
        </div>
        <p className="px-1 text-sm text-ink-soft">
          Es solo cómo se ve el gráfico y el color de arriba de Hoy. No cambia
          la dosis.
        </p>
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
          {updateSettings.isPending ? 'Guardando…' : 'Guardar rango'}
        </button>
        <button
          type="button"
          className={`${button.text} self-center`}
          disabled={updateSettings.isPending}
          onClick={reset}
        >
          {`Volver a ${reference.low} a ${reference.high} y ${reference.lowLine}`}
        </button>
      </form>
    </Sheet>
  )
}
