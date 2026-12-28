import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { foodsKeys, useFoods, type Food } from '../../lib/foods.ts'
import { useReferenceFoods } from '../../lib/referenceFoods.ts'
import {
  archiveFood,
  cleanUpOrphanLabelPhotos,
  createFood,
  createLabelPhotoUrl,
  deleteLabelPhoto,
  fetchFood,
  saveTableFood,
  transcribeLabel,
  updateFood,
  uploadLabelPhoto,
} from './api.ts'
import { tableFoodAt } from './tableFood.ts'

// foodsKeys and useFoods (the list) live in lib/foods.ts, shared with the
// meal screen.

export function useFood(id: string) {
  return useQuery({
    queryKey: foodsKeys.detail(id),
    queryFn: () => fetchFood(id),
  })
}

/**
 * The food of a table by its code (spec §6.5, UX-257): the user's copy, or
 * the one of the table, not saved (`id` null). null if it does not exist.
 * It comes from the two lists the search reads, without another request.
 */
export function useTableFood(db: string, code: string) {
  const foods = useFoods()
  const tables = useReferenceFoods()
  const pending = [foods, tables].filter((query) => query.data === undefined)
  return {
    data:
      foods.data !== undefined && tables.data !== undefined
        ? tableFoodAt(foods.data, tables.data, db, code)
        : undefined,
    isError: pending.some((query) => query.isError),
    isFetching: pending.some((query) => query.isFetching),
    refetch: () => Promise.all(pending.map((query) => query.refetch())),
  }
}

// No optimistic updates (CLAUDE.md): the detail gets the row the server
// returned, and the list is read again.
function useSaveFoodSuccess() {
  const queryClient = useQueryClient()
  return (food: Food) => {
    queryClient.setQueryData(foodsKeys.detail(food.id), food)
    return queryClient.invalidateQueries({ queryKey: foodsKeys.list })
  }
}

export function useCreateFood() {
  const onSuccess = useSaveFoodSuccess()
  return useMutation({ mutationFn: createFood, onSuccess })
}

export function useUpdateFood() {
  const onSuccess = useSaveFoodSuccess()
  return useMutation({ mutationFn: updateFood, onSuccess })
}

/** Saves the edit of a food of the tables not saved yet (saveTableFood). */
export function useSaveTableFood() {
  const onSuccess = useSaveFoodSuccess()
  return useMutation({ mutationFn: saveTableFood, onSuccess })
}

// Runs after the server confirmed (not optimistic). The list is inactive
// while the detail is shown, so the archived food is removed from the cache
// too: otherwise, going back would show it until the list is read again.
export function useArchiveFood() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: archiveFood,
    onSuccess: (food: Food) => {
      queryClient.setQueryData(foodsKeys.detail(food.id), food)
      queryClient.setQueryData<Food[]>(foodsKeys.list, (old) =>
        old?.filter((f) => f.id !== food.id),
      )
      return queryClient.invalidateQueries({ queryKey: foodsKeys.list })
    },
  })
}

// Label photos (spec §6.1). Actions, not cached data: mutations, which
// react-query does not retry; the screen offers "Reintentar".

export function useUploadLabelPhoto() {
  return useMutation({ mutationFn: uploadLabelPhoto })
}

export function useTranscribeLabel() {
  return useMutation({ mutationFn: transcribeLabel })
}

export function useDeleteLabelPhoto() {
  return useMutation({ mutationFn: deleteLabelPhoto })
}

/** Background cleanup of loose label photos (api.ts). Nothing to refresh. */
export function useCleanUpLabelPhotos() {
  return useMutation({ mutationFn: cleanUpOrphanLabelPhotos })
}

export const labelPhotoKeys = {
  url: (path: string) => ['food-photos', 'url', path] as const,
}

/**
 * The signed URL of a food's photo. It lasts 10 minutes (spec §7.4) and is
 * asked again after 5, so a URL shown is never about to expire.
 */
export function useLabelPhotoUrl(path: string) {
  return useQuery({
    queryKey: labelPhotoKeys.url(path),
    queryFn: () => createLabelPhotoUrl(path),
    staleTime: 5 * 60 * 1000,
  })
}
