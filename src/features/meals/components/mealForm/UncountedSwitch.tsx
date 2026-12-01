import { useId } from 'react'
import { press } from '../../../../components/styles.ts'

type Props = {
  checked: boolean
  /** Under the text, "No se calcula la dosis" (in the search, while off). */
  withHint: boolean
  onChange: (checked: boolean) => void
  id?: string
}

/**
 * "Hidratos desconocidos" (M17, spec §6.6): something eaten without
 * counting it. The whole row of 56 px is the switch, so it is easy to
 * reach; the track is the one of iOS, 51 × 31.
 */
export function UncountedSwitch({ checked, withHint, onChange, id }: Props) {
  const labelId = useId()
  const hintId = useId()
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelId}
      aria-describedby={withHint ? hintId : undefined}
      className={`mt-2 flex min-h-14 w-full items-center justify-between gap-3 text-left ${press}`}
      onClick={() => onChange(!checked)}
    >
      <span className="flex min-w-0 flex-col">
        <span id={labelId} className="text-base text-ink">
          Hidratos desconocidos
        </span>
        {withHint && (
          <span id={hintId} className="text-[13px] text-ink-soft">
            No se calcula la dosis
          </span>
        )}
      </span>
      <span
        aria-hidden="true"
        className={`relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors ${checked ? 'bg-accent' : 'bg-line-strong'}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 size-[27px] rounded-full bg-surface shadow-level-1 transition-transform motion-reduce:transition-none ${checked ? 'translate-x-5' : ''}`}
        />
      </span>
    </button>
  )
}
