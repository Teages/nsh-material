/**
 * Segmented Button's keyboard input: the group's one Tab stop, the arrow keys between segments and
 * the web host's re-focus after a stop loses `focusable`.
 *
 * References:
 * - .agents/skills/material-design/references/components/segmented-buttons/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SegmentedButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   OutlinedSegmentedButtonTokens.kt
 */

import type { SegmentedButtonOption } from './types'

import { signal } from 'nsh'

import { rovingFocus, rovingWebHandoff } from '../../foundation/roving-focus'

export function createSegmentedButtonKeys(input: {
  /** The segment count (the group's items, in order). */
  count: () => number
  /** The segments, in order (each one's identity). */
  options: () => readonly SegmentedButtonOption[]
  /** Whether segment `index` ignores presses and focus. */
  disabledAt: (index: number) => boolean
}) {
  /**
   * The group's roving focus: ONE Tab stop, Left/Right between segments (disabled
   * skipped), entering on the first enabled segment (accessibility.md).
   */
  const roving = rovingFocus({
    count: input.count,
    // The segment's identity: a re-ordered group keeps the stop on its segment.
    id: index => input.options()[index]?.id,
    orientation: 'horizontal',
    // The page publishes no wrapping rule; `wrap: false` is the house contract.
    wrap: false,
    disabled: input.disabledAt,
  })
  const handoff = rovingWebHandoff(roving)
  /** The segment whose keyboard focus the layer and ring follow (-1: none). */
  const keyFocus = signal(-1)

  return { roving, keyFocus, itemProps: handoff.itemProps }
}

export type SegmentedButtonKeys = ReturnType<typeof createSegmentedButtonKeys>
