import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query'
import { GlucoseError } from '../../lib/errors.ts'
import { glucoseKeys } from '../../lib/glucose.ts'
import { afterSettingsSaved, settingsKeys } from '../../lib/settings.ts'
import {
  connectDexcom,
  connectLibre,
  connectNightscout,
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
 * After the sensor saved changed (the LibreLink account, the Nightscout
 * site or the Dexcom account connected, changed or disconnected), the glucose is read again, so
 * Hoy and Configuración know at once (with GLUCOSE_NOT_CONFIGURED the read
 * stopped repeating). Connecting changes it on success and, with LibreLink,
 * with GLUCOSE_ACTION_NEEDED (the account is saved too); any other failure
 * leaves the sensor before, and its reading, as they were. The last reading
 * is reset, so the one of the sensor before is not shown, and left out of
 * the invalidation, so it is read once (each read may log in to
 * LibreLinkUp). The promises are not awaited, so the screen shows the
 * result without waiting for that read. These callbacks run even if the
 * user left the screen while it was checking.
 */
function afterSensorChange(queryClient: QueryClient) {
  void queryClient.resetQueries({ queryKey: glucoseKeys.latest })
  void queryClient.invalidateQueries({
    queryKey: glucoseKeys.all,
    predicate: (query) => query.queryKey[1] !== glucoseKeys.latest[1],
  })
}

/**
 * The password is in the variables of the mutation: with `gcTime: 0` the
 * cache drops it as soon as nothing observes it, and the screen calls
 * `reset()` once it handled the result, so it does not stay there while the
 * screen is open.
 */
export function useConnectLibre() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      connectLibre(email, password),
    gcTime: 0,
    onSuccess: () => afterSensorChange(queryClient),
    onError: (error) => {
      if (
        error instanceof GlucoseError &&
        error.code === 'GLUCOSE_ACTION_NEEDED'
      ) {
        afterSensorChange(queryClient)
      }
    },
  })
}

/**
 * Connecting the Nightscout site (M27). Only a success saves it: a refused
 * key or a site that does not answer leave the sensor before as it was. The
 * key is in the variables, as the password of LibreLink: `gcTime: 0` and
 * `reset()` from the screen.
 */
export function useConnectNightscout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ url, secret }: { url: string; secret: string }) =>
      connectNightscout(url, secret),
    gcTime: 0,
    onSuccess: () => afterSensorChange(queryClient),
  })
}

/**
 * Connecting the Dexcom account (M27). Only a good login saves it: a wrong
 * account or a locked one (GLUCOSE_UNAVAILABLE with retryAt) leave the
 * sensor before as it was. The password is in the variables, as the one of
 * LibreLink: `gcTime: 0` and `reset()` from the screen.
 */
export function useConnectDexcom() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: connectDexcom,
    gcTime: 0,
    onSuccess: () => afterSensorChange(queryClient),
  })
}

/** Removes every sensor: the function deletes the accounts and the site. */
export function useDisconnectLibre() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: disconnectLibre,
    onSuccess: () => afterSensorChange(queryClient),
  })
}
