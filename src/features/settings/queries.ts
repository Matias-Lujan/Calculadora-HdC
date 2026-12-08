import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { afterSettingsSaved, settingsKeys } from '../../lib/settings.ts'
import {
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
