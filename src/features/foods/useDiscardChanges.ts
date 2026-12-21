import { useEffect, useRef } from 'react'
import { useBlocker } from 'react-router'

type Options = {
  /** There is something to lose: leaving asks first. */
  changed: boolean
  /** The save is on its way: leaving does nothing, not even ask. */
  saving: boolean
  /** Runs when the user discards, before leaving. */
  onDiscard?: () => void
}

/**
 * Leaving a food form (M14, UX-241, spec §6.5): "‹", a tab or the gesture
 * back ask first when something would be lost. While `asking`, the form
 * shows DiscardChangesSheet. Call `letGo` before navigating after a save.
 *
 * A session that ends is not held: RequireAuth takes the form away, and its
 * blocker with it, before going to the login.
 */
export function useDiscardChanges({ changed, saving, onDiscard }: Options) {
  // Leaving on purpose (saved or discarded).
  const leavingRef = useRef(false)
  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    if (leavingRef.current) return false
    // The same screen, with another navigation state.
    if (nextLocation.pathname === currentLocation.pathname) return false
    return saving || changed
  })

  // What was tapped while saving is forgotten: it does not ask afterwards.
  useEffect(() => {
    if (blocker.state === 'blocked' && saving) blocker.reset()
  }, [blocker, saving])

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
    asking: blocker.state === 'blocked' && !saving,
    letGo,
    discard,
    keepEditing,
  }
}
