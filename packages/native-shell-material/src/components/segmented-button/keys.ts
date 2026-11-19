/**
 * Segmented Button's keyboard input: the group's one Tab stop, the arrow keys between segments and
 * the web host's re-focus after a stop loses `focusable`.
 *
 * References:
 * - .agents/skills/material-design/references/components/segmented-buttons/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/SegmentedButton.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   OutlinedSegmentedButtonTokens.kt
 */

import type { ViewRef } from 'nsh'

import { cleanup, effect, platform, signal } from 'nsh'
import { rovingFocus } from '../../foundation/roving-focus'

export function createSegmentedButtonKeys(input: {
  /** The segment count (the group's items, in order). */
  count: () => number
  /** Whether segment `index` ignores presses and focus. */
  disabledAt: (index: number) => boolean
}) {
  /**
   * The group's roving focus: ONE Tab stop, Left/Right between segments (disabled
   * skipped), entering on the first enabled segment (accessibility.md).
   */
  const roving = rovingFocus({
    count: input.count,
    orientation: 'horizontal',
    // The page publishes no wrapping rule; `wrap: false` is the house contract.
    wrap: false,
    disabled: input.disabledAt,
  })

  /**
   * Web drops the focus onto the body when a stop loses `focusable` (the host
   * blurs it; `focus()` no-ops until the next tabIndex is set).
   */
  const segmentNodes: (ViewRef | undefined)[] = []
  /** The segment whose keyboard focus the layer and ring follow (-1: none). */
  const keyFocus = signal(-1)
  let keyboardInside = false
  const onItemFocus = (notify: () => void) => {
    keyboardInside = true
    notify()
  }
  const onItemBlur = (index: number, notify: () => void) => {
    if (roving.active() !== index)
      return
    keyboardInside = false
    notify()
  }
  effect(() => {
    const index = roving.active()
    if (platform.os !== 'web' || !keyboardInside || index < 0)
      return
    const node = segmentNodes[index]
    if (node === undefined)
      return
    const timer = setTimeout(() => {
      if (!keyboardInside || roving.active() !== index)
        return
      node.focus()
    }, 0)
    cleanup(() => clearTimeout(timer))
  })

  /** One segment's ref/focus/blur: the roving item's own, plus the node the re-focus effect reads. */
  const itemProps = (index: number) => {
    const base = roving.itemProps(index)
    return {
      ref: (node: ViewRef) => {
        base.ref(node)
        segmentNodes[index] = node
      },
      onFocus: () => onItemFocus(base.onFocus),
      onBlur: () => onItemBlur(index, base.onBlur),
    }
  }

  return { roving, keyFocus, itemProps }
}

export type SegmentedButtonKeys = ReturnType<typeof createSegmentedButtonKeys>
