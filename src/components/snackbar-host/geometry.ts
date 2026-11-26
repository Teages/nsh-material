/**
 * The host's pure value math: the swipe's commit test and the off-screen target it commits to.
 *
 * References:
 * - .agents/skills/material-design/references/components/snackbar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Snackbar.kt,SnackbarHost.kt}
 */

import { SWIPE_DISMISS_DISTANCE, SWIPE_DISMISS_VELOCITY } from '../../foundation/motion'

/**
 * The swipe's target: `null` settles the row back, a number is the px offset it exits to.
 * A fling past SWIPE_DISMISS_VELOCITY or a drag past SWIPE_DISMISS_DISTANCE commits.
 */
export function snackbarSwipeTarget(input: {
  /** The release's x velocity. */
  velocity: number
  /** The release's x offset. */
  at: number
  /** The row's measured width; 0 until the first layout, so only velocity can dismiss. */
  width: number
}): number | null {
  const dragged = input.width > 0 && Math.abs(input.at) > input.width * SWIPE_DISMISS_DISTANCE
  if (!dragged && Math.abs(input.velocity) <= SWIPE_DISMISS_VELOCITY)
    return null
  // The committing criterion decides the direction: fling velocity, else drag position.
  const away = Math.abs(input.velocity) > SWIPE_DISMISS_VELOCITY
    ? input.velocity
    : input.at
  return away < 0
    ? -input.width
    : input.width
}
