import {
  SETTINGS_COLUMNS,
  settingsSchema,
  type Settings,
} from '../../lib/settings.ts'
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
