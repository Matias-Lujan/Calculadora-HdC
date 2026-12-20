import { Syringe } from 'lucide-react'
import { FieldMessage } from '../../../../components/FieldMessage.tsx'
import { NumberInput } from '../../../../components/NumberInput.tsx'
import { basalCircle, markCircle } from '../../../../components/styles.ts'
import type { PositiveNumberError } from '../../../../domain/dose/index.ts'
import { insulinUnitsErrorMessage } from '../../../../lib/errors.ts'
import { savedInsulinName } from '../../../../lib/insulins.ts'
import { useSettings } from '../../../../lib/settings.ts'
import { lastBasalText, NO_LAST_BASAL_TEXT } from '../../history.ts'
import {
  errorOnBlur,
  insulinUnitsError,
  type LoadedValue,
} from '../../mealDraft.ts'
import { useLastBasal } from '../../queries.ts'
import type { InsulinType } from '../../types.ts'
import { useNow } from '../../useNow.ts'
import { INSULIN_ROW_IDS } from './formIds.ts'

/** What a row of insulin has: the text as typed, and its error on screen. */
export type InsulinRowState = {
  text: string
  shownError: PositiveNumberError | null
  /** The value it was loaded with ("Editar"); null otherwise. */
  loaded: LoadedValue<number> | null
}

type Props = {
  rapid: InsulinRowState
  basal: InsulinRowState
  /** The warning of the rapid dose typed, already worded, or null. */
  rapidWarning: string | null
  /** "Última:" under "Lenta". */
  showLastBasal: boolean
  onTextChange: (insulinType: InsulinType, text: string) => void
  onShownErrorChange: (
    insulinType: InsulinType,
    error: PositiveNumberError | null,
  ) => void
}

// Each one with its mark of the glucose chart (UX-107): the rapid one
// light, the basal one filled.
const ROWS: { type: InsulinType; name: string; circle: string }[] = [
  { type: 'rapid', name: 'Rápida', circle: markCircle },
  { type: 'basal', name: 'Lenta', circle: basalCircle },
]

// 14 px, ink-soft, indented to the name (the 28 px mark and its gap).
const referenceLine = 'pb-3 pl-[38px] text-sm text-ink-soft tabular-nums'

/**
 * "Insulina" (M18, UX-125, UX-178, UX-235): a card for "Rápida" and,
 * further apart, another for "Lenta", each with its mark, its name, the
 * brand chosen in Configuración under it (none while the settings load) and
 * its number, empty (it is noted only if something is written). The whole
 * card row focuses the field. Under "Rápida", the warning of a dose typed
 * above the alert (what the calculation gives is in the dose display, and
 * never written in the field); under "Lenta", the last one noted. The
 * errors show when leaving the field.
 */
export function InsulinRows({
  rapid,
  basal,
  rapidWarning,
  showLastBasal,
  onTextChange,
  onShownErrorChange,
}: Props) {
  const lastBasal = useLastBasal()
  const now = useNow()
  const names = useSettings().data
  const rows = { rapid, basal }

  return (
    // 20 px between the two cards: the gap and the basal's margin.
    <div className="flex flex-col gap-3">
      {ROWS.map(({ type, name, circle }) => {
        const row = rows[type]
        const brand = names === undefined ? null : savedInsulinName(type, names)
        const id = INSULIN_ROW_IDS[type]
        const errorId = `${id}-error`
        const lineId = `${id}-line`
        const warningId = `${id}-warning`
        const lastLine =
          type === 'basal' && showLastBasal && lastBasal.isSuccess
        const describedBy = [
          row.shownError !== null ? errorId : null,
          lastLine ? lineId : null,
          type === 'rapid' && rapidWarning !== null ? warningId : null,
        ]
          .filter((part) => part !== null)
          .join(' ')
        return (
          <div
            key={type}
            className={`rounded-card border border-line bg-surface px-4${
              type === 'basal' ? ' mt-2' : ''
            }`}
          >
            <div className="flex min-h-16 items-center gap-2.5">
              <label
                htmlFor={id}
                className="flex min-h-16 min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-[17px] font-semibold text-ink"
              >
                <span aria-hidden="true" className={circle}>
                  <Syringe className="size-4" strokeWidth={2} />
                </span>
                <span className="flex min-w-0 flex-col py-2">
                  <span>
                    <span className="sr-only">Insulina </span>
                    {name}
                    {brand !== null && (
                      <span className="sr-only">, {brand}</span>
                    )}
                    {/* "unidades" is written inside the field, only seen. */}
                    <span className="sr-only"> (unidades)</span>
                  </span>
                  {brand !== null && (
                    // Already read above, after the name; a long one
                    // ("Otra…", up to 24 letters) wraps, the field stays.
                    <span
                      aria-hidden="true"
                      className="text-xs font-normal break-words text-ink-soft"
                    >
                      {brand}
                    </span>
                  )}
                </span>
              </label>
              <div className="flex shrink-0 flex-col">
                <NumberInput
                  id={id}
                  name={id}
                  value={row.text}
                  onValueChange={(text) => onTextChange(type, text)}
                  onBlur={() =>
                    onShownErrorChange(
                      type,
                      errorOnBlur(
                        row.text,
                        row.shownError,
                        insulinUnitsError(row.text, row.loaded),
                      ),
                    )
                  }
                  invalid={row.shownError !== null}
                  describedBy={describedBy === '' ? undefined : describedBy}
                  suffix="unidades"
                  boxClassName="w-37"
                  // `!`: the shared field sets its letter, which otherwise
                  // wins (UX-103). White like any field (UX-133).
                  className="h-12 font-display text-2xl! font-semibold"
                />
              </div>
            </div>
            {row.shownError !== null && (
              <div className="pb-3">
                <FieldMessage id={errorId}>
                  {insulinUnitsErrorMessage(row.shownError)}
                </FieldMessage>
              </div>
            )}
            {type === 'rapid' && (
              // Always in the page, so the warning is announced when it
              // shows (WCAG 4.1.3); empty, it takes no room.
              <div role="status" className="empty:hidden pb-3">
                {rapidWarning !== null && (
                  <FieldMessage id={warningId} tone="warning">
                    {rapidWarning}
                  </FieldMessage>
                )}
              </div>
            )}
            {lastLine && (
              <p id={lineId} className={referenceLine}>
                {lastBasal.data === null ? (
                  NO_LAST_BASAL_TEXT
                ) : (
                  <>
                    Última:{' '}
                    <span className="font-semibold text-ink">
                      {lastBasalText(lastBasal.data, new Date(now))}
                    </span>
                  </>
                )}
              </p>
            )}
          </div>
        )
      })}
    </div>
  )
}
