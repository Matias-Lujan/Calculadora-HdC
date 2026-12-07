import { Check, ChevronRight } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { Notice } from '../../../components/Notice.tsx'
import {
  group,
  groupTitle,
  press,
  segmented,
} from '../../../components/styles.ts'
import {
  CHART_PERIODS,
  chartPeriodSetting,
  chartPeriodText,
} from '../../../lib/chartPeriod.ts'
import { SAVE_ERROR_MESSAGE } from '../../../lib/errors.ts'
import type { Settings } from '../../../lib/settings.ts'
import { useUpdateSettings } from '../queries.ts'
import type { ChartSettingsValues, RangeSample } from '../types.ts'
import { RangeSheet } from './RangeSheet.tsx'

/** How long "✓ Guardado" stays next to the title of the group (UX-145). */
const SAVED_VISIBLE_MS = 2000

type Props = {
  /** The settings in effect: the cache of useSettings. */
  saved: Settings
  /** The chart of example of the sheet of the range (UX-144). */
  RangeSample: RangeSample
}

/**
 * The group "Gráfico" of Configuración (spec §6.8): the period the chart
 * opens with (UX-142) and whether it shows the highest and the lowest
 * (UX-143). Each one is saved as soon as it is touched, alone (UX-145):
 * while it saves, the control shows what was touched and cannot be touched
 * again; "✓ Guardado" appears only when the server confirms, and if it
 * fails, the control goes back to what was saved. The last row, "Tu
 * rango", opens its sheet (UX-144), saved with its own button; when it
 * saves, the sheet closes and "✓ Guardado" appears here too.
 */
export function ChartSettings({ saved, RangeSample }: Props) {
  const updateSettings = useUpdateSettings()
  // What is being saved, shown on the control until the server answers.
  const [sending, setSending] = useState<Partial<ChartSettingsValues>>({})
  // When the last save was confirmed: "✓ Guardado" while it is not null.
  const [savedAt, setSavedAt] = useState<number | null>(null)
  const titleId = useId()
  const periodId = useId()
  const radioName = useId()
  const extremesId = useId()
  const extremesNoteId = useId()
  const rangeId = useId()
  const rangeNoteId = useId()
  const [rangeOpen, setRangeOpen] = useState(false)
  const rangeRowRef = useRef<HTMLButtonElement>(null)

  function closeRange() {
    setRangeOpen(false)
    rangeRowRef.current?.focus()
  }

  useEffect(() => {
    if (savedAt === null) return
    const timer = setTimeout(() => setSavedAt(null), SAVED_VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [savedAt])

  const shown: ChartSettingsValues = {
    chart_default_period: saved.chart_default_period,
    chart_show_extremes: saved.chart_show_extremes,
    ...sending,
  }
  const busy = updateSettings.isPending

  function save(values: Partial<ChartSettingsValues>) {
    setSending(values)
    setSavedAt(null)
    updateSettings.mutate(
      { userId: saved.user_id, values },
      {
        onSuccess: () => setSavedAt(Date.now()),
        onSettled: () => setSending({}),
      },
    )
  }

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <h2 id={titleId} className={groupTitle}>
          Gráfico
        </h2>
        <p role="status" className="px-4 text-xs text-success">
          {savedAt !== null && (
            <span
              key={savedAt}
              className="inline-flex items-center gap-1 motion-safe:animate-fade"
            >
              <Check aria-hidden="true" className="size-3.5" />
              Guardado
            </span>
          )}
        </p>
      </div>
      <div className={group}>
        <div className="flex flex-col gap-2.5 px-4 pt-3 pb-3.5">
          <span id={periodId} className="text-base text-ink">
            Abre en
          </span>
          {/* The control of the header of the chart (UX-142), on surface. */}
          <div
            role="radiogroup"
            aria-labelledby={periodId}
            className={segmented.bare}
          >
            {CHART_PERIODS.map((option) => {
              const value = chartPeriodSetting(option)
              const text = chartPeriodText(option)
              return (
                <label
                  key={value}
                  className={`${segmented.bareOption} ${segmented.filledChecked} text-ink tabular-nums`}
                >
                  <input
                    type="radio"
                    name={radioName}
                    value={value}
                    className="sr-only"
                    checked={shown.chart_default_period === value}
                    disabled={busy}
                    onChange={() => save({ chart_default_period: value })}
                  />
                  <span aria-hidden="true">{text.short}</span>
                  <span className="sr-only">{text.spoken}</span>
                </label>
              )
            })}
          </div>
          {shown.chart_default_period === 'day' && (
            <p className="text-xs text-ink-soft">
              Desde las 0 h de hoy. Temprano a la mañana se ve poco.
            </p>
          )}
        </div>
        {/* The whole row is the switch (UX-143), as in the iPhone. */}
        <button
          type="button"
          role="switch"
          aria-checked={shown.chart_show_extremes}
          aria-labelledby={extremesId}
          aria-describedby={extremesNoteId}
          disabled={busy}
          className={`flex min-h-13 w-full items-center gap-3 px-4 py-2.5 text-left disabled:opacity-60 ${press}`}
          onClick={() =>
            save({ chart_show_extremes: !shown.chart_show_extremes })
          }
        >
          <span className="flex min-w-0 flex-1 flex-col">
            <span id={extremesId} className="text-base text-ink">
              Máximo y mínimo
            </span>
            <span id={extremesNoteId} className="text-xs text-ink-soft">
              El número de la más alta y la más baja
            </span>
          </span>
          <Switch on={shown.chart_show_extremes} />
        </button>
        <button
          ref={rangeRowRef}
          type="button"
          aria-labelledby={rangeId}
          aria-describedby={rangeNoteId}
          aria-haspopup="dialog"
          className={`flex min-h-13 w-full items-center gap-3 px-4 py-2.5 text-left ${press}`}
          onClick={() => setRangeOpen(true)}
        >
          <span className="flex min-w-0 flex-1 flex-col">
            <span id={rangeId} className="text-base text-ink">
              Tu rango
            </span>
            <span id={rangeNoteId} className="text-xs text-ink-soft">
              {`Franja de ${saved.range_low_mgdl} a ${saved.range_high_mgdl} · roja debajo de ${saved.low_line_mgdl}`}
            </span>
          </span>
          <ChevronRight aria-hidden="true" className="shrink-0 text-ink-soft" />
        </button>
      </div>
      {updateSettings.isError && (
        <Notice tone="error" role="alert">
          <p>{SAVE_ERROR_MESSAGE}</p>
        </Notice>
      )}
      <p className="px-4 text-xs text-ink-soft">
        Es solo cómo se ve el gráfico: no cambia la dosis.
      </p>
      {rangeOpen && (
        <RangeSheet
          saved={saved}
          Sample={RangeSample}
          onClose={closeRange}
          onSaved={() => {
            closeRange()
            setSavedAt(Date.now())
          }}
        />
      )}
    </section>
  )
}

/**
 * The drawing of a switch (51 × 31): on, filled with accent; off, sunken
 * with a 1.5 px border. The knob slides, unless "Reducir movimiento" is on.
 */
function Switch({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`relative h-7.75 w-12.75 shrink-0 rounded-full border-[1.5px] motion-safe:transition-colors motion-safe:duration-200 ${
        on ? 'border-accent bg-accent' : 'border-line-strong bg-sunken'
      }`}
    >
      <span
        className={`absolute top-px left-px size-6.5 rounded-full bg-surface shadow-level-1 motion-safe:transition-transform motion-safe:duration-200 ${
          on ? 'translate-x-5' : 'ring-1 ring-line-strong'
        }`}
      />
    </span>
  )
}
