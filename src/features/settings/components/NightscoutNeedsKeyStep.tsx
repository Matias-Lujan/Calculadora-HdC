import type { Ref } from 'react'
import {
  StepHeading,
  StepOptions,
  type StepIds,
  type StepOption,
} from './ConnectStepParts.tsx'

type Answer = 'yes' | 'no'

const OPTIONS: readonly StepOption<Answer>[] = [
  {
    value: 'yes',
    label: 'Sí, tengo una clave',
    detail: 'La principal o una de acceso',
  },
  { value: 'no', label: 'No, se ve sin clave' },
]

type Props = StepIds & {
  /** Whether the site asks for a key, or null while not answered. */
  value: boolean | null
  error: boolean
  disabled: boolean
  firstOptionRef: Ref<HTMLButtonElement>
  onChange: (needsKey: boolean) => void
}

/** Nightscout, step 3: whether the site asks for a key (UX-214). */
export function NightscoutNeedsKeyStep({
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
        title="¿Tu sitio pide una clave?"
        help="Si para ver tu Nightscout en el navegador tenés que poner una clave, sí."
      />
      <StepOptions
        titleId={ids.titleId}
        helpId={ids.helpId}
        options={OPTIONS}
        value={value === null ? null : value ? 'yes' : 'no'}
        error={error}
        disabled={disabled}
        firstRef={firstOptionRef}
        onChange={(answer) => onChange(answer === 'yes')}
      />
    </>
  )
}
