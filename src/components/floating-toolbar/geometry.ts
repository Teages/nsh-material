/**
 * The floating toolbar's pure value math: the overflow capacity, the scroll end inset and the
 * scroll-mode main-axis end pad. Numbers in, numbers out.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingToolbar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/FloatingToolbarTokens.kt
 */

/** The pure capacity resolver behind `overflow: "menu"`: how many actions fit. */
export function floatingToolbarOverflowCapacity(input: {
  count: number
  available: number
  itemMain: number
  overflowMain: number
  betweenSpace: number
  padding: number
  /** Measured main-axis run of the caller slots and the FAB; it shrinks the item capacity. */
  reserved?: number
}): number {
  const count = Math.max(0, input.count)
  const reserved = Math.max(0, input.reserved ?? 0)
  if (input.available <= 0)
    return count
  // Each segment after the first costs one between-space.
  const slots = reserved > 0
    ? 1
    : 0
  const natural
    = count * input.itemMain
      + Math.max(0, count - 1) * input.betweenSpace
      + (count > 0
        ? input.betweenSpace * slots
        : 0)
      + reserved
      + 2 * input.padding
  if (natural <= input.available)
    return count
  const fitted = Math.floor(
    (input.available - 2 * input.padding - input.overflowMain - reserved)
    / (input.itemMain + input.betweenSpace),
  )
  return Math.max(0, Math.min(count - 1, fitted))
}

/** How far a centered `cell` icon must sit from a full-round bar's end before the cap cuts it. */
export function floatingToolbarScrollEndInset(cross: number, cell: number): number {
  const radius = cross / 2
  const half = cell / 2
  if (half <= 0 || radius <= 0)
    return 0
  if (half >= radius)
    return Math.ceil(radius)
  return Math.ceil(radius - Math.sqrt(radius * radius - half * half))
}

/** Scroll mode only: keep a peeking icon out of the capsule's end cap. */
export function floatingToolbarMainEndPad(input: {
  base: number
  /** The scroll run is live (scroll mode, not collapsed): the end pads lengthen. */
  scroll: boolean
  cross: number
  cell: number
}): number {
  return input.scroll
    ? Math.max(input.base, floatingToolbarScrollEndInset(input.cross, input.cell))
    : input.base
}
