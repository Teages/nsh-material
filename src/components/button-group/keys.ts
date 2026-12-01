/**
 * Button Group's keyboard layer: the group's ONE Tab stop (roving focus over the visible segments
 * plus the trailing overflow trigger), the per-item focus/blur binding and web's refocus after a
 * stop loses `focusable`.
 *
 * References:
 * - .agents/skills/material-design/references/components/button-groups/accessibility.md
 * - .agents/skills/material-implementation/source/androidx-material3/ButtonGroup.kt
 * - .agents/skills/nsh-development/source-code/website/docs/accessibility.md
 */

import type { ViewRef } from 'nsh'
import type { ButtonGroupOption } from './types'
import { rovingFocus, rovingWebHandoff } from '../../foundation/roving-focus'

/**
 * The trailing overflow trigger's identity. It is not one of the group's options, so it cannot
 * borrow an option's list key: an option id is a key the caller writes and nsh puts in attributes
 * and data, while a NUL-prefixed string reaches none of them — so the trigger's identity cannot
 * collide with a segment's.
 */
const OVERFLOW_TRIGGER_ID = '\u0000overflow'

/** What the keyboard layer reads from the model. */
export interface ButtonGroupKeysInput {
  /** The item count: the visible options plus the trailing overflow trigger. */
  count: () => number
  /** The group's axis (read once, at mount, like the group's own binding). */
  vertical: () => boolean
  /** The visible options, in order: each segment's identity. */
  options: () => readonly ButtonGroupOption[]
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
    // A visible segment's identity; the trailing overflow trigger is not an option, so it carries
    // one of its own and keeps the stop when the overflow split moves its slot.
    id: index => index < input.visibleCount()
      ? input.options()[index]?.id
      : OVERFLOW_TRIGGER_ID,
    orientation: input.vertical()
      ? 'vertical'
      : 'horizontal',
    wrap: false,
    disabled: input.disabledAt,
  })
  const handoff = rovingWebHandoff(roving)

  /** The trigger's overlay anchor: written by its `ref` callback, read when the menu mounts. */
  const triggerHost: { node: ViewRef | undefined } = { node: undefined }

  return {
    /** Whether item `index` is the group's single Tab stop. */
    isStop: (index: number) => roving.isStop(index),
    /** The `ref`/`onFocus`/`onBlur` item `index` must carry. */
    itemProps: handoff.itemProps,
    triggerHost,
    focusOverflow: () => {
      const node = triggerHost.node
      if (node === undefined)
        return
      handoff.itemProps(input.count() - 1).onFocus()
      node.focus()
    },
  }
}

export type ButtonGroupKeys = ReturnType<typeof createButtonGroupKeys>
