import { describe, expect, it } from 'vitest'
import {
  durationSpokenText,
  durationText,
  workoutDayText,
  workoutDistanceKm,
  workoutEndText,
  workoutExtraText,
  workoutMinutes,
  workoutName,
  workoutSpanText,
  workoutTimeText,
} from './workoutText.ts'

describe('workoutName', () => {
  it('translates the HealthKit types, without minding case nor spaces', () => {
    expect(workoutName('Running')).toBe('Correr')
    expect(workoutName('  traditional strength training ')).toBe('Fuerza')
    expect(workoutName('TraditionalStrengthTraining')).toBe('Fuerza')
    expect(workoutName('High_Intensity_Interval_Training')).toBe('Intervalos')
    expect(workoutName('SocialDance')).toBe('Baile')
    expect(workoutName('HKWorkoutActivityTypeHiking')).toBe(
      'Caminata de montaña',
    )
  })

  it('accepts the names in Spanish, with or without accents', () => {
    expect(workoutName('Natación')).toBe('Natación')
    expect(workoutName('natacion')).toBe('Natación')
    expect(workoutName('Fútbol')).toBe('Fútbol')
    expect(workoutName('Caminata de montaña')).toBe('Caminata de montaña')
  })

  it('keeps an unknown type with a capital first letter, and an empty one is "Ejercicio"', () => {
    expect(workoutName(' climbing ')).toBe('Climbing')
    expect(workoutName('')).toBe('Ejercicio')
    expect(workoutName('   ')).toBe('Ejercicio')
  })
})

describe('duration', () => {
  it('rounds the minutes, at least 1', () => {
    const start = '2026-12-07T21:10:00Z'
    expect(workoutMinutes(start, '2026-12-07T21:52:29Z')).toBe(42)
    expect(workoutMinutes(start, '2026-12-07T21:52:30Z')).toBe(43)
    expect(workoutMinutes(start, '2026-12-07T21:10:10Z')).toBe(1)
  })

  it('says hours from 60', () => {
    expect(durationText(42)).toBe('42 min')
    expect(durationText(59)).toBe('59 min')
    expect(durationText(60)).toBe('1 h')
    expect(durationText(65)).toBe('1 h 5 min')
    expect(durationSpokenText(1)).toBe('1 minuto')
    expect(durationSpokenText(42)).toBe('42 minutos')
    expect(durationSpokenText(61)).toBe('1 hora 1 minuto')
    expect(durationSpokenText(120)).toBe('2 horas')
  })
})

describe('workoutDistanceKm', () => {
  it('reads only a distance that says it is in km', () => {
    expect(workoutDistanceKm({ 'Total Distance': '5.24 km' })).toBe(5.24)
    expect(workoutDistanceKm({ total_distance: '5,2 km' })).toBe(5.2)
    expect(workoutDistanceKm({ distance_km: 3 })).toBe(3)
  })

  it('does not show a bare number, another unit, zero nor nonsense', () => {
    expect(workoutDistanceKm({ total_distance: 5.2 })).toBeNull()
    expect(workoutDistanceKm({ total_distance: '3.1 mi' })).toBeNull()
    expect(workoutDistanceKm({ total_distance: '5200 m' })).toBeNull()
    expect(workoutDistanceKm({ total_distance: '0 km' })).toBeNull()
    expect(workoutDistanceKm({ distance_km: 'mucho' })).toBeNull()
    expect(workoutDistanceKm({})).toBeNull()
  })
})

describe('workoutExtraText', () => {
  it('puts each one only if it arrived', () => {
    expect(workoutExtraText(380.4, { total_distance: '5.24 km' })).toBe(
      '380 calorías · 5,2 km',
    )
    expect(workoutExtraText(380.6, {})).toBe('381 calorías')
    expect(workoutExtraText(null, { total_distance: '12 km' })).toBe('12,0 km')
    expect(workoutExtraText(null, {})).toBeNull()
    expect(workoutExtraText(0.2, {})).toBeNull()
  })
})

describe('the day and time of a workout', () => {
  // 7 Dec 2026, 21:00 in Buenos Aires (UTC-3).
  const now = Date.parse('2026-12-08T00:00:00Z')

  it('says "hoy", "ayer" or the date, by the day in Buenos Aires', () => {
    expect(workoutDayText('2026-12-07T21:52:00Z', now)).toBe('hoy')
    // 00:30 of the 7th in Buenos Aires.
    expect(workoutDayText('2026-12-07T03:30:00Z', now)).toBe('hoy')
    // 23:59 of the 6th in Buenos Aires, already the 7th in UTC.
    expect(workoutDayText('2026-12-07T02:59:00Z', now)).toBe('ayer')
    expect(workoutDayText('2026-12-06T03:00:00Z', now)).toBe('ayer')
    expect(workoutDayText('2026-12-06T02:59:00Z', now)).toBe('05/12')
    expect(workoutDayText('2025-12-07T21:52:00Z', now)).toBe('07/12')
  })

  it('crosses a month and a year', () => {
    const newYear = Date.parse('2027-01-01T15:00:00Z')
    expect(workoutDayText('2026-12-31T20:00:00Z', newYear)).toBe('ayer')
    expect(workoutDayText('2026-12-30T20:00:00Z', newYear)).toBe('30/12')
    const march = Date.parse('2027-03-01T15:00:00Z')
    expect(workoutDayText('2027-02-28T20:00:00Z', march)).toBe('ayer')
  })

  it('writes the time in 24 hours, in Buenos Aires', () => {
    expect(workoutTimeText('2026-12-07T21:52:00Z')).toBe('18:52')
    expect(workoutTimeText('2026-12-07T03:05:00Z')).toBe('00:05')
  })

  it('writes the row and the span, by the day it ended', () => {
    const workout = {
      activity_type: 'Running',
      started_at: '2026-12-07T21:10:00Z',
      ended_at: '2026-12-07T21:52:00Z',
    }
    expect(workoutEndText(workout, now)).toBe('Correr, hoy 18:52')
    expect(workoutSpanText(workout, now)).toBe('Correr, hoy de 18:10 a 18:52')
    expect(
      workoutSpanText(
        {
          activity_type: 'Walking',
          started_at: '2026-12-07T02:40:00Z',
          ended_at: '2026-12-07T03:20:00Z',
        },
        now,
      ),
    ).toBe('Caminar, hoy de 23:40 a 00:20')
  })
})
