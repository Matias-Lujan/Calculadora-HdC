/**
 * The drawing of a switch (51 × 31): on, filled with accent; off, sunken
 * with a 1.5 px border. The knob slides, unless "Reducir movimiento" is on.
 * The row around it is the button, with role="switch" (UX-163).
 */
export function Switch({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`relative h-7.75 w-12.75 shrink-0 rounded-full border-[1.5px] motion-safe:transition-colors motion-safe:duration-200 ${
        on ? 'border-accent bg-accent' : 'border-line-strong bg-sunken'
      }`}
    >
      <span
        className={`absolute top-px left-px size-6.5 rounded-full bg-surface shadow-level-1 motion-safe:transition-transform motion-safe:duration-200 ${
          on ? 'translate-x-5' : 'ring-1 ring-line-strong'
        }`}
      />
    </span>
  )
}
