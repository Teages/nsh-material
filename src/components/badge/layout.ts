/**
 * The Badge's pure placement: the pin offsets, the pin slot and the slot's overlay frame.
 * Numbers in, boxes out.
 *
 * References:
 * - .agents/skills/material-design/references/components/badges/{overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Badge.kt,tokens/BadgeTokens.kt}
 */

import type { ViewStyle } from 'nsh'

/**
 * NOTE: the pin measurements (dot inset 6dp, pill offsets 12 / 14dp — the hub's §Measurements
 * row) are written from the leading and bottom edges, so a pill keeps its inset and grows
 * outward while a `large.size` override grows upward.
 */
export const DOT_OFFSET = 6
export const LARGE_HORIZONTAL_OFFSET = 12
export const LARGE_VERTICAL_OFFSET = 14

export const LABEL_HORIZONTAL_PADDING = 4
export const LARGE_MIN_SIZE = 16

/**
 * NOTE: the pin slot is `max-content` wide, not the hub's 34dp Roboto measure — a fixed slot wraps
 * "999+" out of the 16dp capsule.
 */
export function badgePinSlot(inset: number, overlap: number): ViewStyle {
  return {
    pointerEvents: 'none',
    position: 'absolute',
    bottom: '100%',
    marginBottom: -overlap,
    left: '100%',
    marginLeft: -inset,
    width: 'max-content',
    alignItems: 'flex-start',
  }
}

export const BADGE_SLOT_STYLE: ViewStyle = {
  pointerEvents: 'none',
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  alignItems: 'flex-end',
}
