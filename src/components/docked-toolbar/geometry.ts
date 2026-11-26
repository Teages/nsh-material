/**
 * The docked toolbar's pure value math: the window-size density class, the run's between-space and
 * the overflow capacity. Numbers in, numbers out.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AppBar.kt
 *   (FlexibleBottomAppBar, BottomAppBarDefaults)
 */

import type { DockedToolbarDensity } from './types'

/** Where the compact class ends: compact < 600dp, medium 600–839dp (foundations/layout/breakpoints). */
export const DOCKED_TOOLBAR_COMPACT_MAX_WIDTH = 600

/**
 * An explicit density wins; `"auto"` falls back to comfortable on an unmeasured
 * zero width rather than guessing a class the window has not reported yet.
 */
export function dockedToolbarResolvedDensity(
  density: DockedToolbarDensity | undefined,
  windowWidth: number,
): 'compact' | 'comfortable' {
  if (density === 'compact' || density === 'comfortable')
    return density
  return windowWidth > 0 && windowWidth < DOCKED_TOOLBAR_COMPACT_MAX_WIDTH
    ? 'compact'
    : 'comfortable'
}

/**
 * Comfortable uses the hub's `docked.container.max-spacing` row (32dp); compact
 * publishes no gap because compact is DISTRIBUTED (space-between is the spacing).
 */
export function dockedToolbarBetweenSpace(
  density: 'compact' | 'comfortable',
  maxSpacing: number,
): number {
  return density === 'compact'
    ? 0
    : maxSpacing
}

/**
 * The pure capacity resolver behind the docked overflow menu. `fabReserve` is the
 * MEASURED FAB slot width + its 8dp gap, reserved like a visible child, so a wide
 * caller FAB engages overflow earlier than a 56dp one. All lengths are points.
 */
export function dockedToolbarOverflowCapacity(input: {
  count: number
  available: number
  itemMain: number
  overflowMain: number
  betweenSpace: number
  padding: number
  fabReserve: number
}): number {
  const count = Math.max(0, input.count)
  if (input.available <= 0)
    return count
  const natural
    = input.padding
      + input.fabReserve
      + count * input.itemMain
      + Math.max(0, count - 1) * input.betweenSpace
  if (natural <= input.available)
    return count
  const fitted = Math.floor(
    (input.available
      - input.padding
      - input.overflowMain
      - input.fabReserve)
    / (input.itemMain + input.betweenSpace),
  )
  return Math.max(0, Math.min(count - 1, fitted))
}
