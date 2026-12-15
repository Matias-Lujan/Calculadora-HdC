import { Bike, Footprints, SportShoe } from 'lucide-react'
import { describe, expect, it } from 'vitest'
import { sharedWorkoutIcon, workoutIcon } from './workoutIcon.ts'

describe('workoutIcon', () => {
  it('gives the icon by type, in English or Spanish, or by name', () => {
    expect(workoutIcon('HKWorkoutActivityTypeCycling')).toBe(Bike)
    expect(workoutIcon('ciclismo')).toBe(Bike)
    expect(workoutIcon('Bicicleta')).toBe(Bike)
  })

  it('gives the shoe for one without its own icon or unknown', () => {
    expect(workoutIcon('Running')).toBe(SportShoe)
    expect(workoutIcon('Curling')).toBe(SportShoe)
    expect(workoutIcon('')).toBe(SportShoe)
  })
})

describe('sharedWorkoutIcon', () => {
  it('gives the shared icon, or the shoe when they differ', () => {
    expect(sharedWorkoutIcon(['Walking', 'caminata'])).toBe(Footprints)
    expect(sharedWorkoutIcon(['Walking', 'Cycling'])).toBe(SportShoe)
    expect(sharedWorkoutIcon([])).toBe(SportShoe)
  })
})
