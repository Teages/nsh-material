/**
 * Segmented Button's pure value math: the reserved and shared segment widths, and the content box
 * the 1dp outline insets.
 *
 * References:
 * - .agents/skills/material-design/references/components/segmented-buttons/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SegmentedButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   OutlinedSegmentedButtonTokens.kt
 */

/** The hub Measurements-table spaces (androidx ContentPadding pins 12dp). */
export const SEGMENT_PADDING_H = 12
export const SEGMENT_ICON_LABEL_GAP = 8
/** androidx `ButtonDefaults.MinWidth` per segment; not in the hub tables. */
export const SEGMENT_MIN_WIDTH = 58

/**
 * The width the selection must fit in: the visible content plus the check slot
 * when it is not already laid out, at least the segment minimum (specs.md
 * "Segment width"); equal segments share the widest.
 */
export function reservedSegmentWidth(
  visible: number,
  leadVisible: boolean,
  hasLabel: boolean,
  iconSize: number,
): number {
  const reserved = !leadVisible && hasLabel
    ? visible + iconSize + SEGMENT_ICON_LABEL_GAP
    : visible
  return Math.max(Math.round(reserved), SEGMENT_MIN_WIDTH)
}

export function equalSegmentWidth(widths: readonly number[], count: number): number | undefined {
  if (count <= 0)
    return undefined
  let max = 0
  for (let i = 0; i < count; i++) {
    const width = widths[i]
    if (width == null || !(width > 0))
      return undefined
    if (width > max)
      max = width
  }
  return max
}

/**
 * specs.md Height 40dp with a 1dp outline: the border sits outside the content
 * box, so the segments are inset by the stroke.
 */
export function segmentInnerHeight(containerHeight: number, stroke: number): number {
  return containerHeight - stroke * 2
}

/** The inner corner follows the outer pill, one stroke in (`full` is half the container). */
export function segmentInnerRadius(shape: number, stroke: number): number {
  return Math.max(0, shape - stroke)
}
