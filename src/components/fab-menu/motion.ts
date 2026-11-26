/**
 * The FAB menu's reveal values and timing: the stagger unit, the entrance rise, the close glyph's
 * rest angle and the two pure functions the row effect schedules with.
 *
 * References:
 * - .agents/skills/material-design/references/components/fab-menu/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButtonMenu.kt
 */

/** Stagger unit between item reveals: an approximation of the official SlowEffects count spring. */
const STAGGER_MS = 40
/** The entrance rise / exit fall, in place of the official width expansion (AnimatedValue cannot bind width). */
export const FAB_MENU_ITEM_RISE = 12
/** Where the close glyph rests: −135° draws the add cross, 0° the close glyph. */
export const FAB_MENU_ADD_ROTATION = -135

/** The reveal line's travel, clamped to one sweep: an interrupted phase only plays its remainder. */
export function fabMenuRevealHead(phaseAt: number, count: number, now: number): number {
  return Math.max(0, Math.min(now - phaseAt, (count - 1) * STAGGER_MS))
}

/** One row's wait before its move: entering staggers bottom-first, leaving top-first. */
export function fabMenuItemDelay(input: {
  entering: boolean
  index: number
  count: number
  /** The reveal line's current travel (`fabMenuRevealHead`). */
  head: number
}): number {
  return Math.max(
    0,
    (input.entering
      ? input.count - 1 - input.index
      : input.index) * STAGGER_MS - input.head,
  )
}
