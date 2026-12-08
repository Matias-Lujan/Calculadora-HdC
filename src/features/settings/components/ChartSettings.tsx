import { ChevronsUpDown } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { Notice } from '../../../components/Notice.tsx'
import { ValueRow } from '../../../components/ValueRow.tsx'
import { group, groupNote, valueRow } from '../../../components/styles.ts'
import {
  CHART_PERIODS,
  CHART_PERIOD_SETTINGS,
  chartPeriodFromSetting,
  chartPeriodSetting,
  chartPeriodText,
  type ChartPeriodSetting,
} from '../../../lib/chartPeriod.ts'
import { SAVE_ERROR_MESSAGE } from '../../../lib/errors.ts'
import type { RangePart } from '../../../lib/glucoseRange.ts'
import type { Settings } from '../../../lib/settings.ts'
import { rangeRowValues } from '../fields.ts'
import { useUpdateSettings } from '../queries.ts'
import type { ChartSettingsValues, RangeSample } from '../types.ts'
import { useSavedAt } from '../useSavedAt.ts'
import { GroupHeader } from './GroupHeader.tsx'
import { RangeSheet } from './RangeSheet.tsx'

type Props = {
  /** The settings in effect: the cache of useSettings. */
  saved: Settings
  /** The chart of example of the sheets of the range (UX-164, UX-176). */
  RangeSample: RangeSample
}

/** The row that opened its sheet, to give it the focus back. */
type RangeRow = RangePart

function isPeriodSetting(value: string): value is ChartPeriodSetting {
  return (CHART_PERIOD_SETTINGS as readonly string[]).includes(value)
}

/**
 * The group "Gráfico" of Configuración (spec §6.8, UX-173): the period the
 * chart opens with (UX-162), in the menu of the iPhone, and whether it
 * shows the highest and the lowest (UX-163). Each one is saved as soon as
 * it is touched, alone (UX-165): while it saves, the control shows what was
 * touched and cannot be touched again; "✓ Guardado" appears only when the
 * server confirms, and if it fails, the control goes back to what was
 * saved. The last two rows, "Rango objetivo" and "Glucosa baja", open each
 * its sheet (UX-164, UX-176), saved with its own button; when it saves,
 * the sheet closes and "✓ Guardado" appears here too.
 */
export function ChartSettings({ saved, RangeSample }: Props) {
  const updateSettings = useUpdateSettings()
  // What is being saved, shown on the control until the server answers.
  const [sending, setSending] = useState<Partial<ChartSettingsValues>>({})
  const { savedAt, markSaved } = useSavedAt()
  const titleId = useId()
  const extremesId = useId()
  const [rangeOpen, setRangeOpen] = useState<RangeRow | null>(null)
  const rangeRowRef = useRef<HTMLButtonElement>(null)
  const lowLineRowRef = useRef<HTMLButtonElement>(null)

  function closeRange() {
    const row = rangeOpen === 'lowLine' ? lowLineRowRef : rangeRowRef
    setRangeOpen(null)
    row.current?.focus()
  }

  const shown: ChartSettingsValues = {
    chart_default_period: saved.chart_default_period,
    chart_show_extremes: saved.chart_show_extremes,
    ...sending,
  }
  const busy = updateSettings.isPending
  const period = chartPeriodText(
    chartPeriodFromSetting(shown.chart_default_period),
  )
  const range = rangeRowValues(saved)

  function save(values: Partial<ChartSettingsValues>) {
    setSending(values)
    updateSettings.mutate(
      { userId: saved.user_id, values },
      {
        onSuccess: markSaved,
        onSettled: () => setSending({}),
      },
    )
  }

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-2">
      <GroupHeader id={titleId} title="Gráfico" savedAt={savedAt} />
      <div className={group}>
        {/* The menu of the iPhone (UX-173): the native select covers the
            whole row, invisible; the row shows its value and the ↕. */}
        <label
          className={`relative ${valueRow.row} cursor-pointer has-disabled:opacity-60 has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-accent`}
        >
          <span className={valueRow.label}>Período predeterminado</span>
          <span aria-hidden="true" className={valueRow.value}>
            {period.short}
          </span>
          <ChevronsUpDown aria-hidden="true" className={valueRow.chevron} />
          <select
            className="absolute inset-0 size-full cursor-pointer appearance-none opacity-0"
            value={shown.chart_default_period}
            disabled={busy}
            onChange={(event) => {
              const value = event.target.value
              if (isPeriodSetting(value)) save({ chart_default_period: value })
            }}
          >
            {CHART_PERIODS.map((option) => (
              <option
                key={chartPeriodSetting(option)}
                value={chartPeriodSetting(option)}
              >
                {chartPeriodText(option).short}
              </option>
            ))}
          </select>
        </label>
        {/* The whole row is the switch (UX-163), as in the iPhone. */}
        <button
          type="button"
          role="switch"
          aria-checked={shown.chart_show_extremes}
          aria-labelledby={extremesId}
          disabled={busy}
          className={valueRow.row}
          onClick={() =>
            save({ chart_show_extremes: !shown.chart_show_extremes })
          }
        >
          <span id={extremesId} className="min-w-0 flex-1 text-base text-ink">
            Mostrar máximo y mínimo
          </span>
          <Switch on={shown.chart_show_extremes} />
        </button>
        <ValueRow
          ref={rangeRowRef}
          label="Rango objetivo"
          value={range.range}
          onClick={() => setRangeOpen('range')}
        />
        <ValueRow
          ref={lowLineRowRef}
          label="Glucosa baja"
          value={range.lowLine}
          onClick={() => setRangeOpen('lowLine')}
        />
      </div>
      {updateSettings.isError && (
        <Notice tone="error" role="alert">
          <p>{SAVE_ERROR_MESSAGE}</p>
        </Notice>
      )}
      <p className={groupNote}>
        Solo cambian cómo se ve el gráfico, no la dosis.
      </p>
      {rangeOpen !== null && (
        <RangeSheet
          part={rangeOpen}
          saved={saved}
          Sample={RangeSample}
          onClose={closeRange}
          onSaved={() => {
            closeRange()
            markSaved()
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
