import { QueryClient, useMutation, useQueryClient } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'
import { GlucoseError } from '../../lib/errors.ts'
import { glucoseKeys } from '../../lib/glucose.ts'
import { settingsKeys, type Settings } from '../../lib/settings.ts'
import { supabase } from '../../lib/supabase.ts'
import { updateSettings } from './api.ts'
import {
  useConnectDexcom,
  useConnectLibre,
  useConnectNightscout,
  useDisconnectLibre,
  useUpdateSettings,
} from './queries.ts'

vi.mock('../../lib/supabase.ts', () => ({ supabase: {} }))

// Only the hooks are replaced (to see what useUpdateSettings passes them);
// QueryClient stays the real one.
vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useMutation: vi.fn(),
  useQueryClient: vi.fn(),
}))

// Invented values.
const before: Settings = {
  user_id: '00000000-0000-4000-8000-000000000001',
  carb_ratio_g_per_unit: 15,
  max_dose_warning_units: null,
  max_item_grams_warning: 500,
  usage_notice_accepted_at: null,
  chart_default_period: '24',
  chart_show_extremes: true,
  range_low_mgdl: 80,
  range_high_mgdl: 170,
  low_line_mgdl: 70,
  rapid_insulin_name: null,
  basal_insulin_name: null,
  reference_tables: ['usda_fdc', 'ciqual'],
}
const saved: Settings = {
  ...before,
  carb_ratio_g_per_unit: 12,
  max_dose_warning_units: 15,
}

function client() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } })
}

describe('useUpdateSettings', () => {
  it('saves with updateSettings and, once confirmed, puts the row in the cache', async () => {
    const queryClient = client()
    queryClient.setQueryData(settingsKeys.detail, before)
    vi.mocked(useQueryClient).mockReturnValue(queryClient)
    vi.mocked(useMutation).mockClear()

    useUpdateSettings()
    const options = vi.mocked(useMutation).mock.calls[0]?.[0]
    expect(options?.mutationFn).toBe(updateSettings)
    await options?.onSuccess?.(
      saved as never,
      undefined as never,
      undefined as never,
      undefined as never,
    )
    expect(queryClient.getQueryData(settingsKeys.detail)).toEqual(saved)
  })

  it('without an optimistic update: nothing before the server confirms', () => {
    vi.mocked(useQueryClient).mockReturnValue(client())
    vi.mocked(useMutation).mockClear()
    useUpdateSettings()
    const options = vi.mocked(useMutation).mock.calls[0]?.[0]
    expect(options?.onMutate).toBeUndefined()
  })
})

describe('useConnectLibre, useConnectNightscout, useConnectDexcom and useDisconnectLibre', () => {
  // Invented reading.
  const latest = {
    reading: {
      mgdl: 118,
      trend: 'steady',
      measured_at: '2026-11-27T15:05:00.000Z',
    },
    email: null,
    source: 'librelink',
    site: null,
    address: null,
    region: null,
  }

  function setup(hook: () => unknown) {
    const queryClient = client()
    queryClient.setQueryData(glucoseKeys.latest, latest)
    queryClient.setQueryData(glucoseKeys.day, [])
    queryClient.setQueryData(settingsKeys.detail, before)
    vi.mocked(useQueryClient).mockReturnValue(queryClient)
    vi.mocked(useMutation).mockClear()
    hook()
    const options = vi.mocked(useMutation).mock.calls[0]?.[0]
    const state = (key: readonly unknown[]) => queryClient.getQueryState(key)
    return { queryClient, options, state }
  }

  const args = [
    undefined as never,
    undefined as never,
    undefined as never,
  ] as const

  it.each([
    ['useConnectLibre', useConnectLibre],
    ['useConnectNightscout', useConnectNightscout],
    ['useConnectDexcom', useConnectDexcom],
    ['useDisconnectLibre', useDisconnectLibre],
  ])(
    '%s, on success, resets the last reading and invalidates the rest of the glucose',
    (_name, useHook) => {
      const { queryClient, options, state } = setup(useHook)
      expect(options?.onSettled).toBeUndefined()
      void options?.onSuccess?.(undefined as never, ...args)

      // Reset: the reading of the account before is gone, and it is not
      // marked to be read a second time.
      expect(queryClient.getQueryData(glucoseKeys.latest)).toBeUndefined()
      expect(state(glucoseKeys.latest)?.isInvalidated).toBe(false)
      expect(state(glucoseKeys.day)?.isInvalidated).toBe(true)
      expect(state(settingsKeys.detail)?.isInvalidated).toBe(false)
    },
  )

  it('useConnectLibre with GLUCOSE_ACTION_NEEDED (the account was saved) resets the reading too', () => {
    const { queryClient, options, state } = setup(useConnectLibre)
    void options?.onError?.(
      new GlucoseError('GLUCOSE_ACTION_NEEDED', false) as never,
      ...args,
    )
    expect(queryClient.getQueryData(glucoseKeys.latest)).toBeUndefined()
    expect(state(glucoseKeys.day)?.isInvalidated).toBe(true)
  })

  it.each([
    new GlucoseError('GLUCOSE_LOGIN_FAILED', false),
    new GlucoseError('GLUCOSE_UNAVAILABLE', true),
    new Error('network'),
  ])(
    'useConnectLibre with another error ($message) keeps the reading of the account before',
    (error) => {
      const { queryClient, options, state } = setup(useConnectLibre)
      void options?.onError?.(error as never, ...args)
      expect(queryClient.getQueryData(glucoseKeys.latest)).toEqual(latest)
      expect(state(glucoseKeys.day)?.isInvalidated).toBe(false)
    },
  )

  it.each([
    ['useConnectNightscout', useConnectNightscout],
    ['useConnectDexcom', useConnectDexcom],
    ['useDisconnectLibre', useDisconnectLibre],
  ])(
    '%s with an error keeps the reading of the sensor before',
    (_name, useHook) => {
      const { queryClient, options, state } = setup(useHook)
      expect(options?.onError).toBeUndefined()
      expect(queryClient.getQueryData(glucoseKeys.latest)).toEqual(latest)
      expect(state(glucoseKeys.day)?.isInvalidated).toBe(false)
    },
  )

  it.each([
    ['useConnectLibre', useConnectLibre],
    ['useConnectNightscout', useConnectNightscout],
    ['useConnectDexcom', useConnectDexcom],
  ])(
    '%s does not keep the password or the key in the cache once it ended',
    (_name, useHook) => {
      const { options } = setup(useHook)
      expect(options?.gcTime).toBe(0)
    },
  )

  it('useConnectNightscout calls connect_nightscout with the address and the key', async () => {
    const { options } = setup(useConnectNightscout)
    const invoke = vi
      .fn()
      .mockResolvedValue({ data: { ok: true }, error: null })
    Object.assign(supabase, { functions: { invoke } })
    await options?.mutationFn?.(
      { url: 'https://prueba.example.test', secret: '' },
      undefined as never,
    )
    expect(invoke).toHaveBeenCalledWith('glucose-latest', {
      body: {
        action: 'connect_nightscout',
        url: 'https://prueba.example.test',
        secret: '',
      },
      timeout: 45_000,
    })
  })

  it('useConnectDexcom calls connect_dexcom with the user, the password and the region', async () => {
    const { options } = setup(useConnectDexcom)
    const invoke = vi
      .fn()
      .mockResolvedValue({ data: { ok: true }, error: null })
    Object.assign(supabase, { functions: { invoke } })
    await options?.mutationFn?.(
      { username: ' usuario.prueba ', password: ' clave ', region: 'us' },
      undefined as never,
    )
    expect(invoke).toHaveBeenCalledWith('glucose-latest', {
      body: {
        action: 'connect_dexcom',
        username: 'usuario.prueba',
        password: ' clave ',
        region: 'us',
      },
      timeout: 45_000,
    })
  })
})
