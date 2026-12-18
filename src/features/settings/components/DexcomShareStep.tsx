import { StepHeading, type StepIds } from './ConnectStepParts.tsx'
import { DexcomShareSteps } from './DexcomShareSteps.tsx'

/**
 * Dexcom, step 2 (UX-224): the two steps to share the glucose, done once in
 * the app of Dexcom. The sheet gives the button "Ya lo hice".
 */
export function DexcomShareStep(ids: StepIds) {
  return (
    <>
      <StepHeading
        {...ids}
        title="Primero, compartí la glucosa"
        help="Se hace una sola vez, en la app de Dexcom. Si alguien ya te sigue con Dexcom Follow, ya está."
      />
      <div className="rounded-card border border-line bg-surface">
        <DexcomShareSteps />
      </div>
    </>
  )
}
