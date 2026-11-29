import {
  ArrowDown,
  ArrowDownRight,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  type LucideIcon,
} from 'lucide-react'
import type { GlucoseReading } from '../types.ts'

/** The arrow of each trend of the sensor (GlucoseNow and GlucoseRow). */
export const TREND_ICONS: Record<
  NonNullable<GlucoseReading['trend']>,
  LucideIcon
> = {
  falling_fast: ArrowDown,
  falling: ArrowDownRight,
  steady: ArrowRight,
  rising: ArrowUpRight,
  rising_fast: ArrowUp,
}
