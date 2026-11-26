/**
 * SearchView's pure value math: the docked popup's height clamp against the window.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{SearchView,Scrim}Tokens.kt
 */

const DOCKED_HEIGHT_MIN = 240
const DOCKED_HEIGHT_MAX_FRACTION = 0.6667

// TODO(nsh): Percentage maxHeight does not resolve in the shrink-wrapped column
// — remove the window-based calculation when nsh supports a viewport-relative ceiling here.
export function searchDockedMaxHeight(viewportHeight: number): number {
  return Math.round(viewportHeight * DOCKED_HEIGHT_MAX_FRACTION)
}

export function searchDockedMinHeight(maxHeight: number): number {
  return Math.min(DOCKED_HEIGHT_MIN, maxHeight)
}
