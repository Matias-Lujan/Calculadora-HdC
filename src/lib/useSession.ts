import type { Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { supabase } from './supabase.ts'

// Emits the current session right away (INITIAL_SESSION) and then every
// change. The callback stays synchronous: supabase-js recommends not
// calling other Supabase methods inside it.
function onSessionChange(
  callback: (session: Session | null) => void,
): () => void {
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session)
  })
  return () => subscription.unsubscribe()
}

/**
 * The session of Supabase Auth, shared by the login, the guard of the
 * routes and Configuración (the email of "Cuenta", UX-153).
 * undefined: not known yet (supabase-js is still reading the stored session).
 * null: no session.
 */
export function useSession(): Session | null | undefined {
  const [session, setSession] = useState<Session | null | undefined>(undefined)

  useEffect(() => onSessionChange(setSession), [])

  return session
}
