import type { MealMark } from '../../types.ts'

// The drawing, in real px (UX-37): its box grows with the free height of
// the screen (or has the height given), and the viewBox is what it
// measures, so the text never stretches. Edge to edge (UX-38): the axis
// labels and "mg/dL" start at 16, left-aligned in one column (about where
// the text of the page does; "mg/dL" is about 36 px wide at 13 px, so it
// ends before the plot), and the plot ends 16 px before the edge. Over the
// drawing, the lane of meals (UX-57), 32 px, out of the area a finger runs
// over: "mg/dL", the marks and, after a tap, the picked reading.
export const LANE = 32
export const LEFT = 58
export const AXIS_X = 16
export const RIGHT = 16
// Air over the plot, for the number of the highest reading.
export const TOP = 12
export const BOTTOM = 26
// With a workout in the period (UX-138), 12 px more under the axis for its
// ribbon, between the axis and the hours; without one, nothing is lost.
export const BOTTOM_WITH_ACTIVITY = 38
// The curtain of a workout goes 4 px over the top of the plot, and is at
// least 3 px wide; the ribbon, 4 px under the axis, 6 px high, round
// corners of 3 and at least 6 px wide; the shoe, 14 px.
export const CURTAIN_OVER = 4
export const CURTAIN_MIN = 3
export const RIBBON_GAP = 4
export const RIBBON_HEIGHT = 6
export const RIBBON_MIN = 6
export const SHOE = 14
// The tap area of a ribbon (UX-139): 44 px high and at least 44 wide; two
// whose areas would touch go together.
export const WORKOUT_TAP = 44
export const FONT = 13
// The 11 px step of the scale (revision 3, UX-72): the band's numbers, smaller and
// lighter than the other numbers of the axis (#116; the light ink at 70 %
// keeps about 3.4:1 on the light panel and 4.5:1 on the dark one), and the
// numbers of the lowest and the highest, so they do not compete with the
// line.
export const SMALL_FONT = 11
export const BAND_OPACITY = 0.7
// Half the 28 px circle of a meal mark (UX-57).
export const MARK_R = 14
// A mark of meals with insulin (UX-179) is 48 px wide: 10 px more on each
// side than one alone.
export const WIDE_MARK_EXTRA = 10
// A guide closer than this to a number of the band keeps its line, not its number
// (UX-44). 14 px, so 100 and 150 are seen next to 80 and 170 also on a short
// screen with a workout (UX-262).
export const LABEL_CLEARANCE = 14
// The same in the example of "Rango objetivo", with more air.
export const COMPACT_LABEL_CLEARANCE = 24
// The bubble keeps this far from the sides of the drawing.
export const BUBBLE_EDGE = 8
// About half the width of the time of the picked reading ("16:40" in 13 px
// semibold), to keep it inside the drawing.
export const PICK_HOUR_HALF = 18
// A meal mark closer than this to the bubble is hidden while it shows.
export const BUBBLE_AIR = 4

// Until the box is measured (or where it cannot be, as in the tests), the
// drawing takes this width, and its height (260 px with the lane, the
// least of UX-37, when it fills its container).
export const DEFAULT_WIDTH = 360
export const DEFAULT_HEIGHT = 260

export type BubbleSpan = { left: number; width: number }

/** A record of the window, ready for its mark: `name` is mealMarkName. */
export type LaneMeal = {
  id: string
  time: number
  name: string
  kind: MealMark['kind']
  /** Insulin alone of the basal type (M18): its mark looks different. */
  basal: boolean
}

/** A mark of meals and insulin together (UX-179): wider, with both icons. */
export const isMixedMark = (meals: readonly LaneMeal[]) =>
  meals.some((meal) => meal.kind === 'insulin_only') &&
  meals.some((meal) => meal.kind !== 'insulin_only')

/** The keys that move the picked reading, and by how many readings. */
export const KEY_STEPS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  // About one hour (a reading every ~15 min), for VoiceOver's swipes.
  ArrowDown: -4,
  ArrowUp: 4,
  PageDown: -4,
  PageUp: 4,
}

/** The fill of a point: red under the user's red line (#119). */
export const pointFill = (mgdl: number, lowLine: number) =>
  mgdl < lowLine ? 'fill-glucose-low' : 'fill-glucose-line'
