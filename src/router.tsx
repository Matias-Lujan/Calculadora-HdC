import { createBrowserRouter } from 'react-router'
import {
  RootErrorBoundary,
  RouteErrorBoundary,
} from './components/RouteErrorBoundary.tsx'
import { RequireAuth } from './features/auth/components/RequireAuth.tsx'
import { LoginPage } from './features/auth/pages/LoginPage.tsx'
import { FoodDetailPage } from './features/foods/pages/FoodDetailPage.tsx'
import { EditFoodPage } from './features/foods/pages/EditFoodPage.tsx'
import { FoodsPage } from './features/foods/pages/FoodsPage.tsx'
import { NewFoodPage } from './features/foods/pages/NewFoodPage.tsx'
import { NewLabelFoodPage } from './features/foods/pages/NewLabelFoodPage.tsx'
import { RangeSampleChart } from './features/meals/components/RangeSampleChart.tsx'
import { glucoseAgoText, minutesSince } from './features/meals/glucose.ts'
import { DayPage } from './features/meals/pages/DayPage.tsx'
import { GlucoseChartPage } from './features/meals/pages/GlucoseChartPage.tsx'
import { HistoryPage } from './features/meals/pages/HistoryPage.tsx'
import { EditEntryPage } from './features/meals/pages/EditEntryPage.tsx'
import { MealDetailPage } from './features/meals/pages/MealDetailPage.tsx'
import { MealSheetPage } from './features/meals/pages/MealSheetPage.tsx'
import { ExercisePage } from './features/settings/pages/ExercisePage.tsx'
import { SensorPage } from './features/settings/pages/SensorPage.tsx'
import { SettingsPage } from './features/settings/pages/SettingsPage.tsx'
import type { ReadingAgo } from './features/settings/types.ts'

// App wiring: the only file outside the features that imports their pages.
// Protection is done by RequireAuth (component), without loaders. It also
// gives Configuración the chart of example of "Rango objetivo" (UX-164), which is
// of features/meals: a feature does not import another one (CLAUDE.md).
// The same with the "hace 3 min" of a reading, for "Sensor de glucosa".
const readingAgo: ReadingAgo = (measuredAt, now) =>
  glucoseAgoText(minutesSince(measuredAt, now))

export const router = createBrowserRouter([
  {
    path: '/login',
    Component: LoginPage,
    ErrorBoundary: RootErrorBoundary,
  },
  {
    Component: RequireAuth,
    ErrorBoundary: RootErrorBoundary,
    children: [
      {
        index: true,
        Component: GlucoseChartPage,
        ErrorBoundary: RouteErrorBoundary,
      },
      {
        path: 'meal',
        Component: MealSheetPage,
        ErrorBoundary: RouteErrorBoundary,
      },
      {
        path: 'foods',
        Component: FoodsPage,
        ErrorBoundary: RouteErrorBoundary,
      },
      {
        path: 'foods/new',
        Component: NewFoodPage,
        ErrorBoundary: RouteErrorBoundary,
      },
      {
        path: 'foods/label',
        Component: NewLabelFoodPage,
        ErrorBoundary: RouteErrorBoundary,
      },
      {
        path: 'foods/:foodId',
        Component: FoodDetailPage,
        ErrorBoundary: RouteErrorBoundary,
      },
      {
        path: 'foods/:foodId/edit',
        Component: EditFoodPage,
        ErrorBoundary: RouteErrorBoundary,
      },
      {
        path: 'history',
        Component: HistoryPage,
        ErrorBoundary: RouteErrorBoundary,
      },
      {
        path: 'history/day/:day',
        Component: DayPage,
        ErrorBoundary: RouteErrorBoundary,
      },
      {
        path: 'history/:mealId',
        Component: MealDetailPage,
        ErrorBoundary: RouteErrorBoundary,
      },
      {
        path: 'history/:mealId/edit',
        Component: EditEntryPage,
        ErrorBoundary: RouteErrorBoundary,
      },
      {
        path: 'glucose',
        Component: GlucoseChartPage,
        ErrorBoundary: RouteErrorBoundary,
      },
      {
        path: 'settings',
        element: <SettingsPage RangeSample={RangeSampleChart} />,
        ErrorBoundary: RouteErrorBoundary,
      },
      {
        path: 'settings/exercise',
        Component: ExercisePage,
        ErrorBoundary: RouteErrorBoundary,
      },
      {
        path: 'settings/sensor',
        element: <SensorPage readingAgo={readingAgo} />,
        ErrorBoundary: RouteErrorBoundary,
      },
    ],
  },
])
