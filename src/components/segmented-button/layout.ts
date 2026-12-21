/**
 * Segmented Button's pure placement: the focus ring's stroke rows, the connected row's four-corner
 * mask and the projected ring frame. Numbers and token rows in, style objects out.
 *
 * References:
 * - .agents/skills/material-design/references/components/segmented-buttons/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SegmentedButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   OutlinedSegmentedButtonTokens.kt
 */

import type { ViewStyle } from 'nsh'

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { SegmentedButtonTokenContract } from './tokens'

/** The hub's focus ring as an nsh OUTLINE; a `null` row returns `{}`. */
export function segmentedButtonFocusIndicator(
  tokens: ComponentTokenTree<SegmentedButtonTokenContract>,
): ViewStyle {
  const thickness = tokens.focus.indicator.thickness()
  const offset = tokens.focus.indicator.outline.offset()
  if (thickness === null || offset === null)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

/** The four-corner mask of a connected row: the ends round outward, the middle stays square. */
export function segmentCornerRadii(at: number, count: number, radius: number): ViewStyle {
  return {
    borderTopLeftRadius: at === 0
      ? radius
      : 0,
    borderBottomLeftRadius: at === 0
      ? radius
      : 0,
    borderTopRightRadius: at === count - 1
      ? radius
      : 0,
    borderBottomRightRadius: at === count - 1
      ? radius
      : 0,
  }
}

/** The projected ring's frame on a measured segment shell, plus the stroke rows it paints. */
export interface SegmentedButtonRingInput {
  /** The focused segment's measured frame, relative to the group box (inside the 1dp stroke). */
  frame: { x: number, width: number }
  /** `outline.width` — the group's border. */
  stroke: number
  /** `container.height` — the outer shell height. */
  height: number
  /** `container.shape` — the outer pill radius. */
  radius: number
  /** This segment's index in the row. */
  at: number
  /** The row's segment count. */
  count: number
  /** The focus indicator's stroke rows (`segmentedButtonFocusIndicator`). */
  indicator: ViewStyle
}

/**
 * The absolutely positioned ring box the group draws outside its clip. The ring box coincides with
 * the group's OUTER 40dp box on the focused segment's outer sides (the measured frame starts one
 * stroke inside the border) and with the segment's edge on its square sides; the per-corner radii
 * keep the ends rounded and the middle square. The outline rows then draw 2dp outside that shell.
 */
export function segmentRingStyle(input: SegmentedButtonRingInput): ViewStyle {
  const left = input.frame.x - (input.at === 0
    ? input.stroke
    : 0)
  const right = input.frame.x + input.frame.width + (input.at === input.count - 1
    ? input.stroke
    : 0)
  return {
    position: 'absolute',
    left,
    top: 0,
    width: right - left,
    height: input.height,
    ...segmentCornerRadii(input.at, input.count, input.radius),
    pointerEvents: 'none',
    ...input.indicator,
  }
}
