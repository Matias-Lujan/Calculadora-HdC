import { Apple, History, Sun, Utensils } from 'lucide-react'
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { markedTab, type TabPath } from '../lib/appTabs.ts'
import { hasMealDraft } from '../lib/mealDraftStorage.ts'

// The four tabs (UX-53). Configuración is not one: it opens from Hoy.
const sections: { to: TabPath; label: string; Icon: typeof Sun }[] = [
  { to: '/', label: 'Hoy', Icon: Sun },
  { to: '/meal', label: 'Comida', Icon: Utensils },
  { to: '/history', label: 'Historial', Icon: History },
  { to: '/foods', label: 'Alimentos', Icon: Apple },
]

/** The bar at the bottom: a screen over everything makes it inert. */
export const APP_NAV_ID = 'app-nav'

export function AppLayout() {
  // Read again on every navigation (this layout renders again when the
  // location changes): leaving Comida, the meal it kept is already stored.
  const { pathname, state } = useLocation()
  // The dot on Comida (UX-20, UX-53): a meal left half entered. Not on
  // Comida itself, where the meal is in sight.
  const mealInProgress = pathname !== '/meal' && hasMealDraft()
  // A screen that is not a tab marks the one it was opened from (UX-53):
  // Configuración and the chart, Hoy (or Comida); a meal opened from the
  // 24-hour chart, Hoy.
  const markedPath = markedTab(pathname, state)
  const marked = (to: TabPath) => to === markedPath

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
                className={`flex min-h-16 flex-col items-center justify-center gap-0.5 px-1 text-2xs font-medium ${
                  marked(to) ? 'text-ink' : 'text-ink-soft'
                }`}
              >
                <span
                  className={`relative flex h-8 w-14 items-center justify-center rounded-full motion-safe:transition-colors motion-safe:duration-200 ${
                    marked(to) ? 'bg-accent-soft text-accent' : ''
                  }`}
                >
                  <Icon aria-hidden="true" className="size-6" />
                  {to === '/meal' && mealInProgress && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0.5 right-3 size-2.5 rounded-full bg-accent ring-2 ring-surface"
                    />
                  )}
                </span>
                <span className="max-w-full truncate">{label}</span>
                {to === '/meal' && mealInProgress && (
                  <span className="sr-only">, con una comida sin guardar</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  )
}
