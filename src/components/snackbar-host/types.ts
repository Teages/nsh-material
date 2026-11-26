/**
 * The snackbar host's public props, one row's props and the exiting overlay's snapshot.
 *
 * References:
 * - .agents/skills/material-design/references/components/snackbar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Snackbar.kt,SnackbarHost.kt}
 */

import type { SnackbarDurationName } from '../snackbar'

export interface SnackbarEntry {
  id: string
  message: string
  actionLabel?: string
  actionOnNewLine?: boolean
  /** Ms, or a preset. Default: androidx — 4000ms without an action, indefinite with one. */
  duration?: number | SnackbarDurationName
  /** A trailing 24dp close button whose press reports onDismiss(id). */
  withDismissAction?: boolean
}

export interface SnackbarHostProps {
  /** The controlled queue, oldest first; the host renders `queue[0 .. maxVisible-1]`. */
  queue: SnackbarEntry[]
  /** A timer fired, or an action was pressed. Remove the entry from `queue` here. */
  onDismiss?: (id: string) => void
  onAction?: (id: string) => void
  /** Default 1 (the hub's one-at-a-time guidance); >1 stacks oldest first. */
  maxVisible?: number
  testID?: string
  class?: string
  style?: any
}

/** A snapshot in the exiting overlay, with whether the row already slid off-screen. */
export interface DepartingEntry { entry: SnackbarEntry, swiped?: boolean }

/** One row: the pill plus its per-mount timer, born either LIVE or DEPARTING. */
export interface SnackbarHostEntryProps {
  entry: SnackbarEntry
  departing: boolean
  /** A departing row that already slid off-screen skips the exit and drops at once. */
  swiped?: boolean
  /** Report-time capture into the exiting overlay before onDismiss runs (LIVE rows). */
  onDepart?: (entry: SnackbarEntry, swiped?: boolean) => void
  onExited?: (id: string) => void
  onDismiss?: (id: string) => void
  onAction?: (id: string) => void
  fillLane?: boolean
  testID?: string
}
