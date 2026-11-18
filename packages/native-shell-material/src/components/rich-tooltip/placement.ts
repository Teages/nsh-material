/**
 * The rich tooltip's default placement rule: below the parent, aligned to its
 * leading edge (the card extends into the space to the right — guidelines
 * "bottom right"), shifted to the trailing edge only when that would leave
 * the window, flipped above when the bottom would leave the window, clamped
 * and snapped to the 8dp grid. Pure data-in/data-out so the rule is
 * unit-testable without a renderer.
 *
 * The mounted caret-less pill is an Overlay with the same preference
 * (`placement="bottom"`, `align="start"`, the 4dp gap, the 8dp margin): the
 * core follows the anchor and keeps the card outside ancestor clipping.
 * This function is the 8dp-snapped form of that rule.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/guidelines.md
 *   §Rich tooltips (default bottom-right, avoid off-screen, don't cover the
 *   parent, adjust in 8dp increments)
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
 * House values: the page asks for the bottom-right default and 8dp adjustment
 * steps but publishes neither the anchor gap nor a window margin. The gap
 * reuses the plain tooltip's 4dp anchor gap; the margin and snap are one
 * 8dp house step.
 */
export const RICH_TOOLTIP_ANCHOR_GAP = 4
export const RICH_TOOLTIP_WINDOW_MARGIN = 8
export const RICH_TOOLTIP_SNAP = 8

/** Snap to the 8dp grid inside `[min, max]`; a boundary picks the adjacent step. */
function snapWithin(value: number, min: number, max: number): number {
  const snapped = Math.round(value / RICH_TOOLTIP_SNAP) * RICH_TOOLTIP_SNAP
  if (snapped < min)
    return Math.ceil(min / RICH_TOOLTIP_SNAP) * RICH_TOOLTIP_SNAP
  if (snapped > max)
    return Math.floor(max / RICH_TOOLTIP_SNAP) * RICH_TOOLTIP_SNAP
  return snapped
}

/** Keep a fitting position exact; clamp-then-snap only when it leaves the window. */
function fitOrSnap(value: number, min: number, max: number): number {
  if (value >= min && value <= max)
    return value
  return snapWithin(Math.min(max, Math.max(min, value)), min, max)
}

/**
 * The default rich-tooltip placement. It prefers below and the leading edge
 * (the card extends to the right of the parent), shifts to the trailing edge
 * when the leading edge would leave the window, flips above only when below
 * cannot fit, and snaps a position to 8dp only once it has left the window.
 * When neither side fits (a pill taller than the window) it chooses the side
 * with more space and clamps; the parent cannot also be avoided in that
 * impossible geometry.
 */
export function richTooltipPlacement(
  input: RichTooltipPlacementInput,
): RichTooltipPlacementResult {
  const { anchor, pill, window } = input
  const margin = RICH_TOOLTIP_WINDOW_MARGIN
  const maxX = Math.max(margin, window.width - pill.width - margin)
  // Leading edge first: the card occupies the space to the right of the
  // parent (guidelines "bottom right", the four-corner figure). Trailing
  // is the shift that keeps a right-edge parent on screen.
  const leadingX = anchor.x
  const trailingX = anchor.x + anchor.width - pill.width
  const leadingFits = leadingX >= margin && leadingX <= maxX
  const preferredX = leadingFits
    ? leadingX
    : trailingX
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
