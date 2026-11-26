/**
 * The Snackbar's public props and the mounted pill's contract.
 *
 * References:
 * - .agents/skills/material-design/references/components/snackbar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Snackbar.kt,SnackbarHost.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/SnackbarTokens.kt
 */

import type { JSX } from 'nsh'

export type SnackbarDurationName = 'short' | 'long' | 'indefinite'

export interface SnackbarProps {
  open: boolean
  /**
   * The supporting text; with `children` it is only the text announced (custom
   * content owns its own labels).
   */
  message?: string
  /** Custom content replacing the default row; the pill keeps its container and motion. */
  children?: JSX.Element
  actionLabel?: string
  /** Called when the action is pressed (NOT a dismissal — the caller decides). */
  onAction?: () => void
  /** Auto-dismiss, Escape, or the close affordance. */
  onDismiss?: () => void
  /** Ms, or a preset. Default: androidx — 4000ms without an action, indefinite with one. */
  duration?: number | SnackbarDurationName
  /** A trailing 24dp close button whose press reports onDismiss. */
  withDismissAction?: boolean
  /** androidx `actionOnNewLine` (default false; no effect without an action). */
  actionOnNewLine?: boolean
  testID?: string
  class?: string
  style?: any
}

/** The snackbar's props plus the unmount report. */
export type SnackbarPillProps = SnackbarProps & { onExited: () => void }
