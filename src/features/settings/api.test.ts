import { describe, expect, it, vi } from 'vitest'
import type { Settings } from '../../lib/settings.ts'
import { supabase } from '../../lib/supabase.ts'
import { fetchWorkoutKey, regenerateWorkoutKey, updateSettings } from './api.ts'

vi.mock('../../lib/supabase.ts', () => ({
  supabase: { from: vi.fn(), rpc: vi.fn() },
}))

// Invented values.
const saved: Settings = {
  user_id: '00000000-0000-4000-8000-000000000001',
  carb_ratio_g_per_unit: 12,
  max_dose_warning_units: 10,
  max_item_grams_warning: 500,
  usage_notice_accepted_at: '2026-11-18T12:00:00+00:00',
}

describe('updateSettings', () => {
  it('does not send the usage notice date, so saving the form keeps it accepted', async () => {
    const update = vi.fn()
    const builder = {
      update: (payload: unknown) => {
        update(payload)
        return builder
      },
      eq: () => builder,
      select: () => builder,
      single: () => Promise.resolve({ data: saved, error: null }),
    }
    vi.mocked(supabase.from).mockReturnValue(builder as never)

    await expect(
      updateSettings({
        userId: saved.user_id,
        values: {
          carb_ratio_g_per_unit: 12,
          max_dose_warning_units: 10,
          max_item_grams_warning: 500,
        },
      }),
    ).resolves.toEqual(saved)
    const payload = update.mock.calls[0]?.[0] as object
    expect(Object.keys(payload).sort()).toEqual([
      'carb_ratio_g_per_unit',
      'max_dose_warning_units',
      'max_item_grams_warning',
    ])
  })
})

// An invented key.
const KEY = 'k3y-1nv3nt4d4-0000000000000000'

function workoutKeyBuilder(result: { data: unknown; error: unknown }) {
  const builder = {
    select: () => builder,
    maybeSingle: () => Promise.resolve(result),
  }
  vi.mocked(supabase.from).mockReturnValue(builder as never)
}

describe('fetchWorkoutKey', () => {
  it('returns the key of the row', async () => {
    workoutKeyBuilder({ data: { key: KEY }, error: null })
    await expect(fetchWorkoutKey()).resolves.toBe(KEY)
    expect(supabase.from).toHaveBeenLastCalledWith('workout_keys')
  })

  it('returns null when the user has no key yet', async () => {
    workoutKeyBuilder({ data: null, error: null })
    await expect(fetchWorkoutKey()).resolves.toBeNull()
  })

  it('throws the error of the read', async () => {
    const error = new Error('read failed')
    workoutKeyBuilder({ data: null, error })
    await expect(fetchWorkoutKey()).rejects.toBe(error)
  })

  it('rejects a row without a key', async () => {
    workoutKeyBuilder({ data: { key: '' }, error: null })
    await expect(fetchWorkoutKey()).rejects.toThrow()
  })
})

describe('regenerateWorkoutKey', () => {
  it('returns the new key', async () => {
    vi.mocked(supabase.rpc).mockResolvedValue({
      data: KEY,
      error: null,
    } as never)
    await expect(regenerateWorkoutKey()).resolves.toBe(KEY)
    expect(supabase.rpc).toHaveBeenLastCalledWith('regenerate_workout_key')
  })

  it('throws the error of the call', async () => {
    const error = new Error('rpc failed')
    vi.mocked(supabase.rpc).mockResolvedValue({ data: null, error } as never)
    await expect(regenerateWorkoutKey()).rejects.toBe(error)
  })

  it('rejects an answer that is not a key', async () => {
    vi.mocked(supabase.rpc).mockResolvedValue({
      data: null,
      error: null,
    } as never)
    await expect(regenerateWorkoutKey()).rejects.toThrow()
  })
})
