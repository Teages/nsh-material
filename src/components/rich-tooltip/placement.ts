/**
 * The rich tooltip's default placement rule: below and to the right of the parent (the pill's left
 * edge at the anchor's trailing edge — the design page's bottom-right corner), shifted to the left
 * side or flipped above to stay on screen and snapped to the 8dp grid — the measured form of the
 * Overlay's preference, pure data-in/data-out so the rule is testable without a renderer.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/guidelines.md
 *   §Rich tooltips (bottom-right default, avoid off-screen, 8dp adjustment steps)
 * - .agents/skills/material-implementation/source/androidx-material3/Tooltip.kt
 *   `rememberRichTooltipPositionProvider` (deprecated: prefers above and left-aligned)
 *
 * NOTE: the default follows the design page's bottom-right placement, not AndroidX's deprecated
 * above/left-aligned provider; the flip, slide and snap guards are this family's house rule.
 */

/** A page-space rectangle (the anchor/pill measured frames). */
export interface RichTooltipFrame {
  x: number
  y: number
  width: number
  height: number
}

export interface RichTooltipPlacementInput {
  /** The parent/anchor's page-space frame. */
  anchor: RichTooltipFrame
  /** The pill's measured frame size. */
  pill: { width: number, height: number }
  /** The root window's size. */
  window: { width: number, height: number }
}

export interface RichTooltipPlacementResult {
  side: 'below' | 'above'
  /** Page-space top-left of the pill. */
  x: number
  y: number
}

/**
 * House values: the page asks for the 8dp adjustment steps but publishes neither the anchor gap
 * nor a window margin — the gap reuses the plain tooltip's 4dp, and the margin plus snap are one
 * 8dp house step.
 */
export const RICH_TOOLTIP_ANCHOR_GAP = 4
export const RICH_TOOLTIP_WINDOW_MARGIN = 8
export const RICH_TOOLTIP_SNAP = 8

function snapWithin(value: number, min: number, max: number): number {
  const snapped = Math.round(value / RICH_TOOLTIP_SNAP) * RICH_TOOLTIP_SNAP
  if (snapped < min)
    return Math.ceil(min / RICH_TOOLTIP_SNAP) * RICH_TOOLTIP_SNAP
  if (snapped > max)
    return Math.floor(max / RICH_TOOLTIP_SNAP) * RICH_TOOLTIP_SNAP
  return snapped
}

function fitOrSnap(value: number, min: number, max: number): number {
  if (value >= min && value <= max)
    return value
  return snapWithin(Math.min(max, Math.max(min, value)), min, max)
}

/**
 * Prefers below and to the right of the parent (the pill's left edge at the anchor's right edge),
 * shifts to the left side when the right one would leave the window, flips above only when below
 * cannot fit, and snaps only once off the window. A pill taller than the window takes the roomier
 * side and clamps.
 */
export function richTooltipPlacement(
  input: RichTooltipPlacementInput,
): RichTooltipPlacementResult {
  const { anchor, pill, window } = input
  const margin = RICH_TOOLTIP_WINDOW_MARGIN
  const maxX = Math.max(margin, window.width - pill.width - margin)
  const rightX = anchor.x + anchor.width
  const leftX = anchor.x - pill.width
  const rightFits = rightX >= margin && rightX <= maxX
  const leftFits = leftX >= margin && leftX <= maxX
  const preferredX = rightFits
    ? rightX
    : leftFits
      ? leftX
      : rightX
  const x = fitOrSnap(preferredX, margin, maxX)

  const below = anchor.y + anchor.height + RICH_TOOLTIP_ANCHOR_GAP
  const above = anchor.y - RICH_TOOLTIP_ANCHOR_GAP - pill.height
  const minY = margin
  const maxY = Math.max(margin, window.height - pill.height - margin)
  const fitsBelow = below <= maxY
  const fitsAbove = above >= minY
  const side = fitsBelow || !fitsAbove
    ? 'below'
    : 'above'
  const preferredY = side === 'below'
    ? below
    : above
  return {
    side,
    x,
    y: fitOrSnap(preferredY, minY, maxY),
  }
}
