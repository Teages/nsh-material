/**
 * Menu's pure value math: the container's width clamp, the trigger-to-panel gap and the
 * scroll cap. Numbers in, numbers out.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/MenuTokens.kt
 */

/** The measurements no hub token row publishes (androidx's width pair, padding, row/icon sizes, gaps). */
export const CONTAINER_MIN_WIDTH = 112
export const CONTAINER_MAX_WIDTH = 280

/** A field-anchored menu takes the field's width, clamped to 112–280dp; `0` = content-sized. */
export function fieldMenuWidth(anchorWidth: number): number | undefined {
  if (!(anchorWidth > 0))
    return undefined
  return Math.min(CONTAINER_MAX_WIDTH, Math.max(CONTAINER_MIN_WIDTH, anchorWidth))
}

/** The default trigger-to-panel gap (8dp). */
const ANCHOR_GAP = 8
/** The authored menu-to-trigger gap (the `gap` prop, default 8). */
export function menuAnchorGap(gap?: number): number {
  return gap ?? ANCHOR_GAP
}

/** androidx `MenuVerticalMargin` (the scroll cap's per-edge inset). */
const MENU_VERTICAL_MARGIN = 48

/**
 * The androidx-derived scroll cap: the window minus two `MenuVerticalMargin`s. nsh has
 * no window-bounds API, so the whole window is the safe upper bound.
 */
export function menuMaxHeight(windowHeight: number): number {
  return Math.max(0, windowHeight - 2 * MENU_VERTICAL_MARGIN)
}
