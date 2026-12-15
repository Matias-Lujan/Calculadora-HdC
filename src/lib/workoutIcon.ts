import {
  Bike,
  Dumbbell,
  Footprints,
  Kayak,
  Mountain,
  Music,
  PersonStanding,
  SportShoe,
  Timer,
  Waves,
  type LucideIcon,
} from 'lucide-react'
import { workoutName } from './workoutText.ts'

// The icon of a workout, by its name in Spanish: only for the sports that
// read at a glance even small; the shoe for the rest (lucide has no ball
// nor racket that says them).
const ICONS: Record<string, LucideIcon> = {
  Caminar: Footprints,
  'Caminata de montaña': Mountain,
  Bicicleta: Bike,
  Natación: Waves,
  Fuerza: Dumbbell,
  Intervalos: Timer,
  Yoga: PersonStanding,
  Pilates: PersonStanding,
  Remo: Kayak,
  Baile: Music,
}

/**
 * The icon of a workout, from its type (HealthKit or Spanish) or from its
 * name as `workoutName` gives it; the shoe for any other.
 */
export function workoutIcon(type: string): LucideIcon {
  return ICONS[workoutName(type)] ?? SportShoe
}

/** The icon they all share, or the shoe when they differ. */
export function sharedWorkoutIcon(types: readonly string[]): LucideIcon {
  const icons = new Set(types.map(workoutIcon))
  const [only] = icons
  return icons.size === 1 && only !== undefined ? only : SportShoe
}
