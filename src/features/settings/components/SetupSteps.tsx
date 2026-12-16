import { ArrowUpRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { button } from '../../../components/styles.ts'

// The numbered steps of the screens that set up a connection (Ejercicio,
// Sensor de glucosa; revision 8, §2, and revision 14, UX-198).

/**
 * A step of the list (revision 8, §2): the number in a square, hidden from
 * VoiceOver (the ordered list gives it), and a thin line between steps from
 * where the text starts.
 */
export function Step({
  number,
  title,
  text,
  children,
}: {
  number: number
  title: string
  text: string
  children?: ReactNode
}) {
  return (
    <li className="relative grid grid-cols-[28px_1fr] gap-x-3 p-4 not-first:before:absolute not-first:before:top-0 not-first:before:right-0 not-first:before:left-14 not-first:before:border-t not-first:before:border-line">
      <span
        aria-hidden="true"
        className="flex size-7 items-center justify-center rounded-lg bg-accent-soft text-sm font-semibold text-accent tabular-nums"
      >
        {number}
      </span>
      <div className="flex min-w-0 flex-col">
        <h3 className="text-base font-semibold">{title}</h3>
        <p className="mt-1 text-sm text-ink-soft">{text}</p>
        {children}
      </div>
    </li>
  )
}

/** A button that opens another app, with the arrow of "goes outside". */
export function OutsideLink({
  href,
  primary,
  children,
}: {
  href: string
  primary?: boolean
  children: ReactNode
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      className={`${primary ? button.primary : button.secondary} mt-3 w-full`}
    >
      {children}
      <ArrowUpRight aria-hidden="true" className="size-[18px] shrink-0" />
    </a>
  )
}
