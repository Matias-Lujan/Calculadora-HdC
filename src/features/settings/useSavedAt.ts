import { useEffect, useState } from 'react'

/** How long "✓ Guardado" stays next to the title of a group (UX-145). */
const SAVED_VISIBLE_MS = 2000

/**
 * When the last save of a group was confirmed, for its "✓ Guardado"
 * (UX-145): not null for 2 seconds after `markSaved`.
 */
export function useSavedAt(): {
  savedAt: number | null
  markSaved: () => void
} {
  const [savedAt, setSavedAt] = useState<number | null>(null)

  useEffect(() => {
    if (savedAt === null) return
    const timer = setTimeout(() => setSavedAt(null), SAVED_VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [savedAt])

  return { savedAt, markSaved: () => setSavedAt(Date.now()) }
}
