/**
 * The search bar's pure placement math: the pill's width budget inside the measuring slot.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 */

const BAR_WIDTH_MIN = 360
const BAR_WIDTH_MAX = 720

/** The pill's box inside the measuring slot: its width and the margin left beside it. */
export interface SearchBarWidthBudget {
  width: number | '100%'
  margin: number
}

/** The pill's width and margin for a slot width and the variant's own margin. */
export function searchBarWidthBudget(
  slot: number,
  margin: number,
): SearchBarWidthBudget {
  if (!(slot > 0))
    return { width: '100%', margin }
  const inner = slot - margin * 2
  if (inner >= BAR_WIDTH_MIN) {
    return {
      width: Math.min(BAR_WIDTH_MAX, inner),
      margin,
    }
  }
  // NOTE: Preserving the spec minimum after margins reach zero can overflow a narrow host.
  return {
    width: BAR_WIDTH_MIN,
    margin: Math.max(0, Math.min(margin, (slot - BAR_WIDTH_MIN) / 2)),
  }
}
