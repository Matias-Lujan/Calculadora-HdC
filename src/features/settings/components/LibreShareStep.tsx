import { StepHeading, type StepIds } from './ConnectStepParts.tsx'
import { LibreSteps } from './LibreSteps.tsx'

/**
 * LibreLink, step 2 (UX-215): the two steps to share the glucose with
 * oneself, done once in the apps of LibreLink. The sheet gives the button
 * "Ya lo hice".
 */
export function LibreShareStep(ids: StepIds) {
  return (
    <>
      <StepHeading
        {...ids}
        title="Primero, compartí la glucosa"
        help="Se hace una sola vez, en las apps de LibreLink."
      />
      <div className="rounded-card border border-line bg-surface">
        <LibreSteps />
      </div>
    </>
  )
}
