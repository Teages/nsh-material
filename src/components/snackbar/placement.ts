/**
 * Snackbar placement rules the hub leaves as layout, not token rows.
 *
 * References:
 * - .agents/skills/material-design/references/components/snackbar/guidelines.md
 *   (Responsive layout)
 * - .agents/skills/material-implementation/source/androidx-material3/Snackbar.kt
 *   (`ContainerMaxWidth` = 600dp; specs.md publishes no max-width row)
 */

/** AndroidX `ContainerMaxWidth`. */
export const SNACKBAR_MAX_WIDTH = 600

/** Where the compact window-size class ends (compact < 600dp). */
export const SNACKBAR_COMPACT_MAX = 600

/** Fixed inset from the anchoring parent's edges (guidelines, compact). */
export const SNACKBAR_EDGE_MARGIN = 16

/**
 * Compact parents fill the lane between the insets; wider ones hug the text so
 * the trailing gap sits outside the bar. 0 = not laid out yet (hug, so a wide
 * screen does not flash full-bleed).
 */
export function snackbarFillsLane(laneWidth: number): boolean {
  return laneWidth > 0
    && laneWidth + SNACKBAR_EDGE_MARGIN * 2 < SNACKBAR_COMPACT_MAX
}
