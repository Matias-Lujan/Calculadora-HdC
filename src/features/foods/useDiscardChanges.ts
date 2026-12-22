import { useEffect, useRef, useState } from 'react'
import { useBlocker } from 'react-router'

type Options = {
  /** There is something to lose: leaving asks first. */
  changed: boolean
  /** The save is on its way: leaving does nothing, not even ask. */
  saving: boolean
  /** Runs when the user discards, before leaving. */
  onDiscard?: () => void
  /**
   * In a step inside the form: the gesture back goes to the step before
   * instead of asking (UX-250). A link or a tab still asks.
   */
  onStepBack?: (() => void) | undefined
}

/**
 * Leaving a food form (M14, UX-241, spec §6.5): "‹", a tab or the gesture
 * back ask first when something would be lost. While `asking`, the form
 * shows DiscardChangesSheet. Call `letGo` before navigating after a save.
 *
 * A session that ends is not held: RequireAuth takes the form away, and its
 * blocker with it, before going to the login.
 */
export function useDiscardChanges({
  changed,
  saving,
  onDiscard,
  onStepBack,
}: Options) {
  // Leaving on purpose (saved or discarded).
  const leavingRef = useRef(false)
  // The navigation held last only goes back a step: decided when it happens,
  // because by the next render the step may be another one.
  const [steppingBack, setSteppingBack] = useState(false)
  const blocker = useBlocker(
    ({ currentLocation, nextLocation, historyAction }) => {
      if (leavingRef.current) return false
      // The same screen, with another navigation state.
      if (nextLocation.pathname === currentLocation.pathname) return false
      setSteppingBack(historyAction === 'POP' && onStepBack !== undefined)
      return saving || changed
    },
  )

  // What was tapped while saving is forgotten: it does not ask afterwards.
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (saving) {
      blocker.reset()
    } else if (steppingBack) {
      blocker.reset()
      onStepBack?.()
    }
  }, [blocker, saving, steppingBack, onStepBack])

  function letGo() {
    leavingRef.current = true
  }

  function discard() {
    if (blocker.state !== 'blocked') return
    letGo()
    onDiscard?.()
    blocker.proceed()
  }

  function keepEditing() {
    if (blocker.state === 'blocked') blocker.reset()
  }

  return {
    asking: blocker.state === 'blocked' && !saving && !steppingBack,
    letGo,
    discard,
    keepEditing,
  }
}
