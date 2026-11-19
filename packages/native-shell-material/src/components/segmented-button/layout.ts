/**
 * Segmented Button's pure placement: the focus ring's stroke rows, the connected row's four-corner
 * mask and the projected ring frame. Numbers and token rows in, style objects out.
 *
 * References:
 * - .agents/skills/material-design/references/components/segmented-buttons/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/SegmentedButton.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   OutlinedSegmentedButtonTokens.kt
 */

import type { ViewStyle } from 'nsh'

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { SegmentedButtonTokenContract } from './tokens'

/**
 * specs.md Focused › Focus indicator: 3dp secondary, 2dp outside. The pinned
 * `md.sys.state.focusIndicator` rows are null, so these are the fallback.
 */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = 2

/**
 * The hub's focus ring as an nsh OUTLINE; 3dp / 2dp fall back while the pinned
 * sys values are null.
 */
export function segmentedButtonFocusIndicator(
  tokens: ComponentTokenTree<SegmentedButtonTokenContract>,
): ViewStyle {
  return {
    outlineWidth: tokens.focus.indicator.thickness() ?? FOCUS_RING_THICKNESS,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: tokens.focus.indicator.outline.offset() ?? FOCUS_RING_OFFSET,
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
  /** The focused segment's measured frame, relative to the group box. */
  frame: { x: number, width: number }
  /** `outline.width` — the ring sits one stroke inside the group's border. */
  stroke: number
  /** The content-box height (`container.height` minus both strokes). */
  height: number
  /** The inner pill radius (`container.shape` minus one stroke). */
  radius: number
  /** Whether this segment is an end of the row (only the ends round). */
  atEnd: boolean
  /** The focus indicator's stroke rows (`segmentedButtonFocusIndicator`). */
  indicator: ViewStyle
}

/** The absolutely positioned ring box the group draws outside its clip. */
export function segmentRingStyle(input: SegmentedButtonRingInput): ViewStyle {
  return {
    position: 'absolute',
    left: input.frame.x + input.stroke,
    top: input.stroke,
    width: input.frame.width,
    height: input.height,
    borderRadius: input.atEnd
      ? input.radius
      : 0,
    pointerEvents: 'none',
    ...input.indicator,
  }
}
