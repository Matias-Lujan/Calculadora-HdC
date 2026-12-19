import type { Ref } from 'react'
import type { GlucoseSource } from '../../../../supabase/functions/glucose-latest/contract.ts'
import {
  StepHeading,
  StepOptions,
  type StepIds,
  type StepOption,
} from './ConnectStepParts.tsx'

/** The sensor connected now says so in its option (UX-219). */
const CURRENT_DETAIL = 'Conectado ahora'

type Props = StepIds & {
  value: GlucoseSource | null
  /** The sensor connected now, when it is changed (UX-219); else null. */
  current: GlucoseSource | null
  error: boolean
  disabled: boolean
  firstOptionRef: Ref<HTMLButtonElement>
  onChange: (source: GlucoseSource) => void
}

/**
 * Step 1 of connecting a sensor: where the glucose is read from (UX-212),
 * in alphabetical order (UX-223).
 */
export function SourceStep({
  value,
  current,
  error,
  disabled,
  firstOptionRef,
  onChange,
  ...ids
}: Props) {
  const options: StepOption<GlucoseSource>[] = [
    {
      value: 'dexcom',
      label: 'Dexcom',
      detail:
        current === 'dexcom' ? CURRENT_DETAIL : 'Sensor Dexcom G7, ONE+ o G6',
    },
    {
      value: 'librelink',
      label: 'LibreLink',
      detail:
        current === 'librelink' ? CURRENT_DETAIL : 'Sensor FreeStyle Libre',
    },
    {
      value: 'nightscout',
      label: 'Nightscout',
      detail:
        current === 'nightscout'
          ? CURRENT_DETAIL
          : 'Tu propio sitio, con cualquier sensor',
    },
  ]
  return (
    <>
      <StepHeading
        {...ids}
        title="¿De dónde se lee tu glucosa?"
        help="Se puede cambiar después. Se usa uno a la vez."
      />
      <StepOptions
        titleId={ids.titleId}
        helpId={ids.helpId}
        options={options}
        value={value}
        error={error}
        disabled={disabled}
        firstRef={firstOptionRef}
        onChange={onChange}
      />
    </>
  )
}
