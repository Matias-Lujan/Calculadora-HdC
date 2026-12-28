import { useMemo } from 'react'
import { foodSearch } from './foodSearch.ts'
import { useFoods } from './foods.ts'
import { useReferenceFoods } from './referenceFoods.ts'
import { tableFoodAsMealFood } from './tableFoods.ts'

/**
 * The food search of Alimentos and of "Anotar" (spec §6.2, UX-257): among
 * the saved foods and the ones of the tables, read once each. `retry` asks
 * again for what could not be loaded.
 */
export function useFoodSearch(query: string) {
  const foods = useFoods()
  const tables = useReferenceFoods()
  const tableFoods = useMemo(
    () => tables.data?.map(tableFoodAsMealFood),
    [tables.data],
  )
  // Without connection a reading waits, with no error, until it comes back.
  const foodsFailed = foods.isError || foods.isPaused
  const tablesFailed = tables.isError || tables.isPaused
  const search = useMemo(
    () =>
      foodSearch(
        { data: foods.data, failed: foodsFailed },
        { data: tableFoods, failed: tablesFailed },
        query,
      ),
    [foods.data, foodsFailed, tableFoods, tablesFailed, query],
  )

  function retry() {
    for (const reading of [foods, tables]) {
      if (reading.data === undefined) void reading.refetch()
    }
  }

  return { search, retry }
}
