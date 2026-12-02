/**
 * Button Group's pure value math: the press-expand flex weights, the press sizes along the group's
 * main axis, the standard press-width model, the segment's row position and the standard form's
 * selected corner.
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
 * The press sizes along the group's MAIN axis: the held segment grows by `ratio`
 * of its own size, out of what the visible donors can surrender above `floor`
 * (each gives in proportion to its own slack), so no donor drops below the
 * floor and the group keeps its length.
 *
 * NOTE: a donor stops at minSegmentWidth (the 48/58dp floor the chrome's
 * minWidth enforces), not at androidx's padding-based compressionLimit; with no
 * donor that can give, the held button does not grow, so the group's length is
 * kept.
 *
 * NOTE: the squeeze runs along the main axis, so a column squeezes height,
 * while androidx's ButtonGroup is row-only and animates width.
 */
export function cappedPressSizes(
  sizes: readonly number[],
  pressedIndex: number,
  ratio: number,
  floor: number,
): number[] {
  const rest = [...sizes]
  if (pressedIndex < 0 || pressedIndex >= rest.length)
    return rest
  const slack = rest.map((size, index) => index === pressedIndex
    ? 0
    : Math.max(0, size - floor))
  const surrender = slack.reduce((sum, give) => sum + give, 0)
  if (surrender <= 0)
    return rest
  const gain = Math.min(rest[pressedIndex] * ratio, surrender)
  return rest.map((size, index) => index === pressedIndex
    ? size + gain
    : size - gain * (slack[index] ?? 0) / surrender)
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
