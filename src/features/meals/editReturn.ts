// Saving in the sheet "Editar" (M24) goes back to the detail it was opened
// from, as "atrás" would, so no entry is left over in the browser history;
// that detail is of the replaced records, so it replaces itself with the
// detail of the new entry, keeping its way back. The sheet leaves here
// what the detail needs: which detail replaces itself and with which one,
// and whether the replaced records could not be deleted (the new detail
// then warns, once). Only in memory: after a reload, nothing is pending.

/** What a save of "Editar" leaves for the detail it goes back to. */
export type EditReturn = {
  /** The record the detail was opened with (replaced by the save). */
  from: string
  /** The first record of the new entry. */
  to: string
  /** The replaced records could not all be deleted. */
  deleteFailed: boolean
}

let pendingReturn: EditReturn | null = null
let pendingFailure: { from: string; to: string } | null = null

/** "Editar" saved: the detail of `from` has to show `to`. */
export function setEditReturn(editReturn: EditReturn): void {
  pendingReturn = editReturn
  pendingFailure = null
}

// Reading does not use anything up: a render that React throws away and
// retries reads the same. The detail uses it up in an effect.

/**
 * The record whose detail replaces the one of `from`, or null if no save
 * of "Editar" is pending for it.
 */
export function peekEditReturn(from: string): string | null {
  if (pendingReturn === null || pendingReturn.from !== from) return null
  return pendingReturn.to
}

/**
 * The detail of `from` was replaced: the return is used up, and a failed
 * delete stays pending for the new detail.
 */
export function consumeEditReturn(from: string): void {
  if (pendingReturn === null || pendingReturn.from !== from) return
  const { to, deleteFailed } = pendingReturn
  pendingReturn = null
  pendingFailure = deleteFailed ? { from, to } : null
}

/**
 * The replaced record still there, for the warning of the detail of `to`;
 * null if its replaced records were deleted (or nothing is pending).
 */
export function peekEditDeleteFailed(to: string): string | null {
  if (pendingFailure === null || pendingFailure.to !== to) return null
  return pendingFailure.from
}

/** The detail of `to` warned: the warning is used up. */
export function clearEditDeleteFailed(to: string): void {
  if (pendingFailure !== null && pendingFailure.to === to) {
    pendingFailure = null
  }
}
