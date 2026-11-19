/**
 * Button Group's keyboard layer: the group's ONE Tab stop (roving focus over the visible segments
 * plus the trailing overflow trigger), the per-item focus/blur binding and web's refocus after a
 * stop loses `focusable`.
 *
 * References:
 * - .agents/skills/material-design/references/components/button-groups/accessibility.md
 * - .agents/skills/material-3/references/androidx-material3/ButtonGroup.kt
 * - .agents/skills/nsh-development/source-code/website/docs/accessibility.md
 */

import type { ViewRef } from 'nsh'
import { cleanup, effect, platform } from 'nsh'
import { rovingFocus } from '../../foundation/roving-focus'

/** What the keyboard layer reads from the model. */
export interface ButtonGroupKeysInput {
  /** The item count: the visible options plus the trailing overflow trigger. */
  count: () => number
  /** The group's axis (read once, at mount, like the group's own binding). */
  vertical: () => boolean
  /** The options [0, visibleCount) that are real segments; the overflow trigger is the last item. */
  visibleCount: () => number
  /** Whether item `index` is a disabled option (never the trigger). */
  disabledAt: (index: number) => boolean
}

export function createButtonGroupKeys(input: ButtonGroupKeysInput) {
  /**
   * ONE Tab stop for the group (accessibility.md §Initial focus, §Keyboard
   * navigation). Wrap is OFF: the page publishes no wrap row.
   */
  const roving = rovingFocus({
    count: input.count,
    orientation: input.vertical()
      ? 'vertical'
      : 'horizontal',
    wrap: false,
    disabled: input.disabledAt,
  })

  /**
   * Web drops the focus onto the body when a stop loses `focusable` (the host
   * blurs it, `focus()` no-ops until the next tabIndex is set).
   */
  const segmentNodes: (ViewRef | undefined)[] = []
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

  /** The trigger's overlay anchor: written by its `ref` callback, read when the menu mounts. */
  const triggerHost: { node: ViewRef | undefined } = { node: undefined }

  return {
    /** Whether item `index` is the group's single Tab stop. */
    isStop: (index: number) => roving.isStop(index),
    /** The `ref`/`onFocus`/`onBlur` item `index` must carry. */
    itemProps: (index: number) => {
      const item = roving.itemProps(index)
      return {
        ref: (node: ViewRef) => {
          item.ref(node)
          segmentNodes[index] = node
        },
        onFocus: () => onItemFocus(item.onFocus),
        onBlur: () => onItemBlur(index, item.onBlur),
      }
    },
    triggerHost,
  }
}

export type ButtonGroupKeys = ReturnType<typeof createButtonGroupKeys>
