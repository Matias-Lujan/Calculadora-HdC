import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query'
import { glucoseKeys } from '../../lib/glucose.ts'
import { afterSettingsSaved, settingsKeys } from '../../lib/settings.ts'
import {
  connectLibre,
  disconnectLibre,
  fetchLastWorkout,
  fetchWorkoutKey,
  regenerateWorkoutKey,
  signOut,
  updateSettings,
} from './api.ts'

// Only the settings screen reads the key of the exercise shortcut.
export const workoutKeyKeys = {
  detail: [...settingsKeys.all, 'workoutKey'] as const,
  // The last workout that arrived, for the row and the screen Ejercicio.
  lastWorkout: [...settingsKeys.all, 'lastWorkout'] as const,
}

// settingsKeys, useSettings (the read) and afterSettingsSaved live in
// lib/settings.ts, shared with the meal screen and the usage notice.

// No optimistic update: the form shows "Guardado." only when the server
// confirms (CLAUDE.md).
export function useUpdateSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateSettings,
    onSuccess: (row) => afterSettingsSaved(queryClient, row),
  })
}

export function useSignOut() {
  return useMutation({ mutationFn: signOut })
}

export function useWorkoutKey() {
  return useQuery({
    queryKey: workoutKeyKeys.detail,
    queryFn: fetchWorkoutKey,
  })
}

/**
 * The last workout that arrived (UX-153, UX-155), read again when going
 * back to the app (refetchOnWindowFocus, on by default, listens to
 * visibilitychange), as after trying the shortcut.
 */
export function useLastWorkout() {
  return useQuery({
    queryKey: workoutKeyKeys.lastWorkout,
    queryFn: fetchLastWorkout,
  })
}

// No optimistic update: the new key is shown once the server returns it.
// It goes into the cache at once, so the old one does not stay on screen
// if the read that follows fails.
export function useRegenerateWorkoutKey() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: regenerateWorkoutKey,
    onSuccess: (key) => {
      queryClient.setQueryData(workoutKeyKeys.detail, key)
      return queryClient.invalidateQueries({
        queryKey: workoutKeyKeys.detail,
      })
    },
  })
}

/**
 * After connecting or disconnecting, the glucose is read again, so Hoy and
 * Configuración know at once (with GLUCOSE_NOT_CONFIGURED the read stopped
 * repeating). On settled and not on success: GLUCOSE_ACTION_NEEDED saves
 * the account too. The last reading is reset, so the one of the account
 * before is not shown, and left out of the invalidation, so it is read
 * once (each read may log in to LibreLinkUp). The promises are not
 * awaited, so the screen shows the result without waiting for that read.
 * These callbacks run even if the user left the screen while it was
 * checking.
 */
function afterLibreChange(queryClient: QueryClient) {
  void queryClient.resetQueries({ queryKey: glucoseKeys.latest })
  void queryClient.invalidateQueries({
    queryKey: glucoseKeys.all,
    predicate: (query) => query.queryKey[1] !== glucoseKeys.latest[1],
  })
}

export function useConnectLibre() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      connectLibre(email, password),
    onSettled: () => afterLibreChange(queryClient),
  })
}

export function useDisconnectLibre() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: disconnectLibre,
    onSettled: () => afterLibreChange(queryClient),
  })
}
