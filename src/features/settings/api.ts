import {
  SETTINGS_COLUMNS,
  settingsSchema,
  type Settings,
} from '../../lib/settings.ts'
import { z } from 'zod'
import {
  libreActionSuccessSchema,
  type DexcomRegion,
} from '../../../supabase/functions/glucose-latest/contract.ts'
import { GLUCOSE_TIMEOUT_MS, glucoseFailure } from '../../lib/glucose.ts'
import { supabase } from '../../lib/supabase.ts'
import type { SettingsUpdate } from './types.ts'

// RLS returns only the user's own row (spec §7.3). Reading it
// (fetchSettings) lives in lib/settings.ts, shared with the meal screen.

export type UpdateSettingsInput = {
  userId: string
  values: SettingsUpdate
}

// The payload only has columns users can update (the dose value of a
// sheet, the one of the chart or of the insulins that changed, or the
// numbers of a range sheet): user_id or updated_at would be
// rejected (42501). .single() fails if no row was updated, so "saved" is
// shown only when the server returns the row.
export async function updateSettings({
  userId,
  values,
}: UpdateSettingsInput): Promise<Settings> {
  const { data, error } = await supabase
    .from('user_settings')
    .update(
      'carb_ratio_g_per_unit' in values
        ? {
            carb_ratio_g_per_unit: values.carb_ratio_g_per_unit,
            max_dose_warning_units: values.max_dose_warning_units,
            max_item_grams_warning: values.max_item_grams_warning,
          }
        : 'range_low_mgdl' in values
          ? {
              range_low_mgdl: values.range_low_mgdl,
              range_high_mgdl: values.range_high_mgdl,
              low_line_mgdl: values.low_line_mgdl,
            }
          : values,
    )
    .eq('user_id', userId)
    .select(SETTINGS_COLUMNS)
    .single()
  if (error) throw error
  return settingsSchema.parse(data as unknown)
}

// Here and not in features/auth, because a feature does not import another
// feature's internals. scope 'local' signs out only this device: the default,
// 'global', would also end the session of the installed app on the iPhone
// (spec §10). onAuthStateChange emits SIGNED_OUT, which clears the
// react-query cache and sends the user to the login.
export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut({ scope: 'local' })
  if (error) throw error
}

// The personal key of the exercise shortcut (spec §6.8, §9.9). RLS returns
// only the user's own row; without a row, the user has no key yet.
const workoutKeyRowSchema = z.object({ key: z.string().min(1) }).nullable()
const workoutKeySchema = z.string().min(1)

export async function fetchWorkoutKey(): Promise<string | null> {
  const { data, error } = await supabase
    .from('workout_keys')
    .select('key')
    .maybeSingle()
  if (error) throw error
  return workoutKeyRowSchema.parse(data as unknown)?.key ?? null
}

// Creates the key, or replaces the one there is, and returns the new one.
export async function regenerateWorkoutKey(): Promise<string> {
  const { data, error } = await supabase.rpc('regenerate_workout_key')
  if (error) throw error
  return workoutKeySchema.parse(data as unknown)
}

// The last workout that arrived from the shortcut (UX-153, UX-155): the one
// that ended last, or null if none arrived yet. RLS returns only the user's
// own.
const lastWorkoutSchema = z
  .object({
    activity_type: z.string(),
    started_at: z.iso.datetime({ offset: true }),
    ended_at: z.iso.datetime({ offset: true }),
  })
  .nullable()

export type LastWorkout = NonNullable<z.infer<typeof lastWorkoutSchema>>

export async function fetchLastWorkout(): Promise<LastWorkout | null> {
  const { data, error } = await supabase
    .from('workouts')
    .select('activity_type, started_at, ended_at')
    .order('ended_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw error
  return lastWorkoutSchema.parse(data as unknown)
}

// Connecting the LibreLink account, the Nightscout site or the Dexcom
// account, and disconnecting (spec §9.8, UX-198 to UX-201, M27):
// glucose-latest checks it with one login or one read and saves it
// encrypted; the app never reads it back. One sensor at a time: the function deletes the other when it
// saves one. A 401 is UnauthorizedError (to the login), an expected error
// of §9.8 is a GlucoseError, anything else is thrown as it came.

/** The email goes without spaces around it; the password, as typed. */
export async function connectLibre(
  email: string,
  password: string,
): Promise<void> {
  const { data, error } = await supabase.functions.invoke('glucose-latest', {
    body: { action: 'connect', email: email.trim(), password },
    timeout: GLUCOSE_TIMEOUT_MS,
  })
  if (error) throw await glucoseFailure(error)
  libreActionSuccessSchema.parse(data as unknown)
}

/**
 * The address goes without spaces around it (glucose-latest reads it as
 * siteAddress.ts does); the key, as typed, empty if the site asks for none.
 */
export async function connectNightscout(
  url: string,
  secret: string,
): Promise<void> {
  const { data, error } = await supabase.functions.invoke('glucose-latest', {
    body: { action: 'connect_nightscout', url: url.trim(), secret },
    timeout: GLUCOSE_TIMEOUT_MS,
  })
  if (error) throw await glucoseFailure(error)
  libreActionSuccessSchema.parse(data as unknown)
}

export type DexcomAccountInput = {
  username: string
  password: string
  region: DexcomRegion
}

/**
 * The user goes without spaces around it; the password, as typed. Only a
 * good login saves the account (if the read after it fails, it is saved
 * too and the sensor has no reading yet). With the account locked by
 * Dexcom, the GlucoseError brings retryAt.
 */
export async function connectDexcom({
  username,
  password,
  region,
}: DexcomAccountInput): Promise<void> {
  const { data, error } = await supabase.functions.invoke('glucose-latest', {
    body: {
      action: 'connect_dexcom',
      username: username.trim(),
      password,
      region,
    },
    timeout: GLUCOSE_TIMEOUT_MS,
  })
  if (error) throw await glucoseFailure(error)
  libreActionSuccessSchema.parse(data as unknown)
}

/**
 * Removes the LibreLink account and its session, the Nightscout site and
 * the Dexcom account; also if there was none.
 */
export async function disconnectLibre(): Promise<void> {
  const { data, error } = await supabase.functions.invoke('glucose-latest', {
    body: { action: 'disconnect' },
    timeout: GLUCOSE_TIMEOUT_MS,
  })
  if (error) throw await glucoseFailure(error)
  libreActionSuccessSchema.parse(data as unknown)
}
