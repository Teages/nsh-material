/**
 * The Switch's pure value math: the constant handle box and its travel, the state-layer circle, the
 * drag offset and its midpoint rule, and the 48dp target outset. Numbers in, numbers out.
 *
 * References:
 * - .agents/skills/material-design/references/components/switch/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Switch.kt,tokens/SwitchTokens.kt}
 */

import { platform } from 'nsh'
import { hitSlopForTarget } from '../../foundation/style'

const TRACK_HEIGHT = 32
/**
 * NOTE: the handle's LAYOUT box, the largest rest diameter. nsh AnimatedValues
 * cannot bind width/height, so every visual diameter is this box times ONE scale —
 * two animating sizes made the release grow past the official 28dp maximum.
 */
const HANDLE_BOX = 24
/** androidx maxBound: (52 − 24) − 4 = 24 in the track's coordinates. */
export const CHECKED_OFFSET = 24

/** Web hit-tests the border box, so the press host expands by `switchWebOutset`. */
const IS_WEB = platform.os === 'web'

/**
 * The handle travel: the checked offset minus the rest inset of the constant box
 * (24 − 4 = 20). Exported for the headless geometry pins.
 */
export function travel(): number {
  return CHECKED_OFFSET - (TRACK_HEIGHT - HANDLE_BOX) / 2
}

/**
 * The hover/focus circle over the handle: androidx's unbounded thumb ripple (radius
 * size / 2) centered on the constant box, hence the negative inset.
 */
export function stateLayerCircle(size: number, box: number): { size: number, inset: number, radius: number } {
  return {
    size,
    inset: (box - size) / 2,
    radius: size / 2,
  }
}

/** The drag offset: the press-start offset + the pointer delta, clamped to the track. */
export function switchDragOffset(start: number, delta: number, max: number): number {
  return Math.min(max, Math.max(0, start + delta))
}

/**
 * The drag-to-toggle rule: releasing past the midpoint of the travel selects on.
 * NOTE: velocity-free — the hub publishes no velocity rule (house decision).
 */
export function switchDragTarget(offset: number, max: number): boolean {
  return offset > max / 2
}

/** How far the track must grow on every side to meet the 48dp target (32dp → 8dp). */
export function switchTargetOutset(width: number, height: number): number {
  return hitSlopForTarget(width, height) ?? 0
}

/** `switchTargetOutset` on web, where `hitSlop` does not grow the border box. */
export function switchWebOutset(width: number, height: number): number {
  if (!IS_WEB)
    return 0
  return switchTargetOutset(width, height)
}
