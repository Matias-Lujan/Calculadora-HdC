import { InfoTip } from '../../../../components/InfoTip.tsx'
import { Notice } from '../../../../components/Notice.tsx'
import { button } from '../../../../components/styles.ts'
import { ofMealMoment } from '../../eatenAt.ts'
import type { CorrectedEntry } from '../../mealCopy.ts'
import { CORRECTION_NOTICE_ID } from './formIds.ts'

// The ⓘ of the notice of a correction (UX-63), of a meal or an insulin
// (M18).
const CORRECTION_INFO =
  'Al guardar, la comida anterior se borra y queda esta. Se usan los valores de hoy de cada alimento.'
const INSULIN_CORRECTION_INFO =
  'Al guardar, la insulina anterior se borra y queda esta.'

/**
 * The notice of a correction (UX-63): "Reemplaza a la de hoy 00:17", split
 * before its last word, which goes with the ⓘ so it is never alone on a
 * line.
 */
function correctionNoticeText(eatenAt: string, now: Date) {
  const text = `Reemplaza a la ${ofMealMoment(eatenAt, now)}`
  const cut = text.lastIndexOf(' ') + 1
  return { lead: text.slice(0, cut), last: text.slice(cut) }
}

type Props = {
  correcting: CorrectedEntry
  now: Date
  onCancel: () => void
}

/**
 * Fixed until saving or cancelling (UX-63): one line with its ⓘ and
 * "Cancelar", and under it, in amber, the items not brought.
 */
export function CorrectionNotice({ correcting, now, onCancel }: Props) {
  const insulin = 'kind' in correcting
  const skipped = insulin ? [] : correcting.skipped
  return (
    <div
      id={CORRECTION_NOTICE_ID}
      tabIndex={-1}
      className="flex flex-col gap-3"
    >
      <div className="flex items-center gap-2 rounded-card border border-line bg-sunken py-1 pr-2 pl-4">
        {/* A div, not a p: the bubble of the ⓘ is a div. */}
        <div className="min-w-0 flex-1 text-sm font-semibold">
          {correctionNoticeText(correcting.eatenAt, now).lead}
          <span className="whitespace-nowrap">
            {correctionNoticeText(correcting.eatenAt, now).last}{' '}
            <InfoTip
              text={insulin ? INSULIN_CORRECTION_INFO : CORRECTION_INFO}
            />
          </span>
        </div>
        <button
          type="button"
          aria-label="Cancelar la corrección"
          className={`${button.text} shrink-0 px-2`}
          onClick={onCancel}
        >
          Cancelar
        </button>
      </div>
      {skipped.length > 0 && (
        <Notice tone="warning">
          <p>
            {`Al guardar, la comida nueva no va a tener: ${skipped.map((item) => `“${item.foodName}”`).join(', ')}.`}
          </p>
        </Notice>
      )}
    </div>
  )
}
