/**
 * Radio's pure value math: the glyph's ring and dot metrics and the web hit-target inset.
 *
 * References:
 * - .agents/skills/material-design/references/components/radio-button/{specs,accessibility,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{RadioButton.kt,ListItem.kt,
 *   tokens/RadioButtonTokens.kt}
 */

export const RING_STROKE = 2
/** androidx draws a 12dp dot inside the 2dp ring, 10dp rendered. */
export const DOT_SIZE = 10

/**
 * The negative margin that grows a `visual` box to `target` on both sides — zero once the box
 * already reaches it.
 */
export function radioTouchInset(visual: number, target: number): number {
  return visual >= target
    ? 0
    : (visual - target) / 2
}
