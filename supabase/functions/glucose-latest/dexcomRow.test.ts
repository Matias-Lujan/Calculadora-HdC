import { describe, expect, it } from 'vitest'
import {
  dexcomHistorySession,
  toDexcomSessionRow,
  toDexcomState,
} from './dexcomRow.ts'
import { GRAPH_SYNC_MS } from './sync.ts'

// Invented data only.

const NOW = Date.UTC(2026, 11, 18, 15, 0, 0)
const READING = {
  mgdl: 110,
  trend: 'steady' as const,
  measured_at: '2026-12-18T14:59:00.000Z',
}
const GOOD = { ok: true as const, reading: READING }
const SESSION = { sessionId: 'sesion', loginAfter: null, loginError: null }

describe('toDexcomState', () => {
  it('reads a saved session', () => {
    expect(
      toDexcomState({
        session_id: 'sesion',
        login_after: null,
        login_error: null,
      }),
    ).toEqual(SESSION)
  })

  it('reads a wait after a failed login', () => {
    expect(
      toDexcomState({
        session_id: null,
        login_after: '2026-12-18T15:15:00.000Z',
        login_error: 'GLUCOSE_LOGIN_FAILED',
      }),
    ).toEqual({
      sessionId: null,
      loginAfter: Date.UTC(2026, 11, 18, 15, 15, 0),
      loginError: 'GLUCOSE_LOGIN_FAILED',
    })
  })

  it('drops an empty session, an invalid time and an unknown code', () => {
    expect(
      toDexcomState({
        session_id: '',
        login_after: 'no es una fecha',
        login_error: 'OTRO_CODIGO',
      }),
    ).toEqual({ sessionId: null, loginAfter: null, loginError: null })
  })
})

describe('toDexcomSessionRow', () => {
  it('writes the times as ISO and keeps the nulls', () => {
    expect(
      toDexcomSessionRow({
        sessionId: null,
        loginAfter: Date.UTC(2026, 11, 18, 15, 15, 0),
        loginError: 'GLUCOSE_UNAVAILABLE',
      }),
    ).toEqual({
      session_id: null,
      login_after: '2026-12-18T15:15:00.000Z',
      login_error: 'GLUCOSE_UNAVAILABLE',
    })
    expect(toDexcomSessionRow(SESSION)).toEqual({
      session_id: 'sesion',
      login_after: null,
      login_error: null,
    })
  })

  it('goes back to the same state', () => {
    const state = {
      sessionId: 'sesion',
      loginAfter: NOW,
      loginError: 'GLUCOSE_LOGIN_FAILED' as const,
    }
    expect(toDexcomState(toDexcomSessionRow(state))).toEqual(state)
  })
})

describe('dexcomHistorySession', () => {
  const outcome = { result: GOOD, state: SESSION, loggedIn: false }

  it('reads the history if it was never saved', () => {
    expect(dexcomHistorySession(outcome, null, NOW)).toBe('sesion')
  })

  it('waits 15 min since the last save, the border included', () => {
    expect(
      dexcomHistorySession(outcome, NOW - GRAPH_SYNC_MS + 1, NOW),
    ).toBeNull()
    expect(dexcomHistorySession(outcome, NOW - GRAPH_SYNC_MS, NOW)).toBe(
      'sesion',
    )
  })

  it('reads it if the last save is in the future', () => {
    expect(dexcomHistorySession(outcome, NOW + 60_000, NOW)).toBe('sesion')
  })

  it('never in a call that logged in', () => {
    expect(
      dexcomHistorySession({ ...outcome, loggedIn: true }, null, NOW),
    ).toBeNull()
  })

  it('never after a failed read or without a session', () => {
    expect(
      dexcomHistorySession(
        {
          ...outcome,
          result: { ok: false, code: 'GLUCOSE_UNAVAILABLE' },
        },
        null,
        NOW,
      ),
    ).toBeNull()
    expect(
      dexcomHistorySession(
        { ...outcome, state: { ...SESSION, sessionId: null } },
        null,
        NOW,
      ),
    ).toBeNull()
  })

  it('also when the sensor has no reading right now', () => {
    expect(
      dexcomHistorySession(
        { ...outcome, result: { ok: true, reading: null } },
        null,
        NOW,
      ),
    ).toBe('sesion')
  })
})
