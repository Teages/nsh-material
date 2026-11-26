/**
 * Button Group's pure value math: the press-expand flex weights, the standard press-width model,
 * the segment's row position and the standard form's selected corner.
 *
 * References:
 * - .agents/skills/material-design/references/components/button-groups/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-design/references/components/segmented-buttons/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/ButtonGroup.kt
 */

import type { ButtonGroupShape } from './types'

/**
 * The expand-mode flex weight of segment `index` while `pressedIndex` is held:
 * resting 1, pressed 1+ratio, each neighbor 1−ratio/(count−1).
 */
export function segmentGrow(
  count: number,
  pressedIndex: number | null,
  index: number,
  ratio: number,
): number {
  if (pressedIndex === null)
    return 1
  if (pressedIndex === index)
    return 1 + ratio
  return count > 1
    ? 1 - ratio / (count - 1)
    : 1
}

/**
 * The STANDARD press-width model: the held button grows by `ratio` of its own
 * measured width, the neighbors give up that gain proportionally.
 */
export function standardPressWidths(
  widths: readonly number[],
  pressedIndex: number,
  ratio: number,
): number[] {
  const rest = [...widths]
  if (pressedIndex < 0 || pressedIndex >= rest.length)
    return rest
  const total = rest.reduce((sum, width) => sum + width, 0)
  const pressedWidth = rest[pressedIndex] * (1 + ratio)
  const gain = pressedWidth - rest[pressedIndex]
  const neighborTotal = total - rest[pressedIndex]
  const neighborScale = neighborTotal > 0
    ? Math.max(0, 1 - gain / neighborTotal)
    : 1
  return rest.map((width, index) =>
    index === pressedIndex
      ? pressedWidth
      : width * neighborScale,
  )
}

/** The row position of segment `index` among `count` items (the overflow trigger is the last). */
export function segmentPosition(
  index: number,
  count: number,
): 'start' | 'middle' | 'end' | 'single' {
  if (index === 0) {
    return count === 1
      ? 'single'
      : 'start'
  }
  return index === count - 1
    ? 'end'
    : 'middle'
}

/** The STANDARD segment's single corner, FLIPPED when selected (guidelines §Behavior). */
export function buttonGroupStandardRadius(
  shape: ButtonGroupShape,
  selected: boolean,
  squareRadius: number,
  fullRadius: number,
): number {
  const useSquare = selected
    ? shape !== 'square'
    : shape === 'square'
  return useSquare
    ? squareRadius
    : fullRadius
}
