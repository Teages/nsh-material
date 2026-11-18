/**
 * Snackbar placement the hub leaves as layout rules rather than token rows.
 *
 * References:
 * - .agents/skills/material-design/references/components/snackbar/guidelines.md
 *   (Responsive layout: compact keeps a fixed leading/trailing inset;
 *   medium and expanded grow with the text and leave a flexible trailing gap)
 * - .agents/skills/material-3/references/androidx-material3/Snackbar.kt
 *   (`ContainerMaxWidth` = 600dp; specs.md publishes no max-width row)
 */

/** AndroidX `ContainerMaxWidth`. */
export const SNACKBAR_MAX_WIDTH = 600

/**
 * Where the compact window-size class ends (foundations/layout/breakpoints:
 * compact < 600dp).
 */
export const SNACKBAR_COMPACT_MAX = 600

/** Fixed inset from the anchoring parent's edges (guidelines, compact). */
export const SNACKBAR_EDGE_MARGIN = 16

/**
 * Compact parents fill the lane between the fixed insets. A wider parent
 * lets the bar hug its text up to `SNACKBAR_MAX_WIDTH`, so the trailing
 * gap sits outside the bar. `laneWidth` is the lane after the insets
 * (0 before the first layout — hug, so a wide screen does not flash
 * full-bleed).
 */
export function snackbarFillsLane(laneWidth: number): boolean {
  return laneWidth > 0
    && laneWidth + SNACKBAR_EDGE_MARGIN * 2 < SNACKBAR_COMPACT_MAX
}
