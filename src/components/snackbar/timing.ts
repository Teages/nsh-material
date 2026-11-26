/**
 * Snackbar's auto-dismiss timing: androidx's preset table and the rule that picks a delay.
 *
 * References:
 * - .agents/skills/material-design/references/components/snackbar/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SnackbarHost.kt
 *   (`SnackbarDuration`)
 */

import type { SnackbarDurationName } from './types'

const DURATIONS = { short: 4000, long: 10000, indefinite: null }

/**
 * The auto-dismiss delay in ms (null = no timer). Numbers pass through; presets
 * map through androidx's table; undefined gives its rule — actionless short,
 * actioned indefinite.
 */
export function snackbarDurationMs(
  duration: number | SnackbarDurationName | undefined,
  hasAction: boolean,
): number | null {
  if (typeof duration === 'number')
    return duration
  const name = duration ?? (hasAction ? 'indefinite' : 'short')
  if (name === 'indefinite')
    return null
  return name === 'long'
    ? DURATIONS.long
    : DURATIONS.short
}
