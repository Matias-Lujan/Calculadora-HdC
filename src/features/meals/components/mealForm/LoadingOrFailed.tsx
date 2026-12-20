import { LoadingShapes } from '../../../../components/LoadingShapes.tsx'
import { Notice } from '../../../../components/Notice.tsx'
import { button } from '../../../../components/styles.ts'
import { LOAD_ERROR_MESSAGE } from '../../../../lib/errors.ts'

type LoadingQuery = {
  data: unknown
  isError: boolean
  isFetching: boolean
  refetch: () => Promise<unknown>
}

type Props = {
  queries: LoadingQuery[]
  shapes: string[]
}

/**
 * The content of the sheet while what it needs loads, or failed to load,
 * with "Reintentar" (the title is in the band of the sheet).
 */
export function LoadingOrFailed({ queries, shapes }: Props) {
  // A query fails "without data" only if it never loaded. With data, a later
  // refetch that fails keeps what it had, so the meal being entered is not
  // lost (like FoodsPage).
  const failed = queries.filter(
    (query) => query.data === undefined && query.isError,
  )
  if (failed.length > 0) {
    return (
      <div className="flex flex-col gap-3">
        <Notice tone="error" role="alert">
          <p>{LOAD_ERROR_MESSAGE}</p>
        </Notice>
        <button
          type="button"
          className={`${button.secondary} self-start`}
          disabled={queries.some((query) => query.isFetching)}
          onClick={() => {
            for (const query of failed) void query.refetch()
          }}
        >
          Reintentar
        </button>
      </div>
    )
  }
  return <LoadingShapes shapes={shapes} />
}
