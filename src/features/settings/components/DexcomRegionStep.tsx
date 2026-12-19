import type { Ref } from 'react'
import type { DexcomRegion } from '../../../../supabase/functions/glucose-latest/contract.ts'
import {
  StepHeading,
  StepOptions,
  type StepIds,
  type StepOption,
} from './ConnectStepParts.tsx'

const OPTIONS: readonly StepOption<DexcomRegion>[] = [
  {
    value: 'ous',
    label: 'Fuera de Estados Unidos',
    detail: 'Argentina y el resto del mundo, salvo Japón',
  },
  { value: 'us', label: 'En Estados Unidos' },
]

type Props = StepIds & {
  /** The region marked, or null: none comes marked at first. */
  value: DexcomRegion | null
  error: boolean
  disabled: boolean
  firstOptionRef: Ref<HTMLButtonElement>
  onChange: (region: DexcomRegion) => void
}

/**
 * Dexcom, step 3 (UX-225): where the account was created, which is the
 * server Dexcom keeps it in.
 */
export function DexcomRegionStep({
  value,
  error,
  disabled,
  firstOptionRef,
  onChange,
  ...ids
}: Props) {
  return (
    <>
      <StepHeading
        {...ids}
        title="¿Dónde se creó tu cuenta de Dexcom?"
        help="Donde la creaste, no donde estás ahora. Dexcom guarda las cuentas en dos lugares distintos."
      />
      <StepOptions
        titleId={ids.titleId}
        helpId={ids.helpId}
        options={OPTIONS}
        value={value}
        error={error}
        disabled={disabled}
        firstRef={firstOptionRef}
        onChange={onChange}
      />
    </>
  )
}
