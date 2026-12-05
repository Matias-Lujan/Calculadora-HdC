import { Apple, History, Sun } from 'lucide-react'
import { useEffect } from 'react'
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { markedTab, type TabPath } from '../lib/appTabs.ts'
import { forgetSheetOpener, keepsSheetOpener } from '../lib/mealSheetHistory.ts'

// The three tabs (UX-53; M17: the meal is a sheet over Hoy). Configuración
// is not one: it opens from Hoy.
const sections: { to: TabPath; label: string; Icon: typeof Sun }[] = [
  { to: '/', label: 'Hoy', Icon: Sun },
  { to: '/history', label: 'Historial', Icon: History },
  { to: '/foods', label: 'Alimentos', Icon: Apple },
]

/** The bar at the bottom: a screen over everything makes it inert. */
export const APP_NAV_ID = 'app-nav'

export function AppLayout() {
  const { pathname, state } = useLocation()
  // A screen that is not a tab marks the one it was opened from (UX-53):
  // Configuración, the chart and the sheet of the meal, Hoy; a meal opened
  // from the 24-hour chart, Hoy.
  const markedPath = markedTab(pathname, state)
  const marked = (to: TabPath) => to === markedPath

  // Away from the sheet of the meal (and the screens of a food it opens),
  // closing it no longer goes back to the entry of Hoy that opened it.
  useEffect(() => {
    if (!keepsSheetOpener(pathname)) forgetSheetOpener()
  }, [pathname])

  return (
    <>
      {/* A new screen opens at the top, and going back restores the scroll
          (for example, a meal opened from far down the history). Rendered
          once; in data mode it renders nothing. */}
      <ScrollRestoration />
      <main className="mx-auto min-h-dvh max-w-md px-4 pt-[calc(24px+env(safe-area-inset-top))] pb-[calc(96px+env(safe-area-inset-bottom))]">
        <Outlet />
      </main>
      {/* Icon and label (UX-20). The bar does not grow with the letter of
          the iPhone (UX-27), like the bars of iOS. */}
      <nav
        id={APP_NAV_ID}
        className="fixed inset-x-0 bottom-0 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="mx-auto flex max-w-md">
          {sections.map(({ to, label, Icon }) => (
            <li key={to} className="min-w-0 flex-1">
              {/* A Link, not a NavLink: what is marked is not only the path
                  (markedTab), and aria-current has to follow it. */}
              <Link
                to={to}
                aria-current={marked(to) ? 'page' : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-0.5 px-1 text-2xs ${
                  marked(to)
                    ? 'font-semibold text-accent'
                    : 'font-medium text-ink-soft'
                }`}
              >
                {/* The chosen one goes by color and weight, without a pill
                    behind the icon (UX-130); the box keeps its size. */}
                <span className="relative flex h-8 w-14 items-center justify-center">
                  <Icon aria-hidden="true" className="size-6" />
                </span>
                <span className="max-w-full truncate">{label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  )
}
