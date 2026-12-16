/**
 * Tooltip's reactive read model: the reveal signals a trigger channel writes, the shown/mounted
 * pair, and the effects that own the transient timer, the single open slot and Escape. Every member
 * is a closure over the SAME props object — the component body runs once, so a style or JSX
 * expression is where a read becomes a dependency. Placement math stays out: `./layout` owns it.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tooltip.kt,internal/BasicTooltip.kt}
 */

import type { TooltipProps } from './types'

import { cleanup, effect, keymap, signal } from 'nsh'
import { modalDismissScope } from '../../foundation/modal-surface'
import { holdTooltip } from './open-tooltips'

/**
 * androidx `TooltipDuration` 1500ms: how long a reveal with no pointer on the anchor stays up — the
 * touch long press, the keyboard focus and the AT action (hub: "disappear 1.5 seconds after
 * navigating away"). A hover is not timed: the pill stays while the pointer rests and goes when it
 * leaves (androidx `PointerEventType.Exit`).
 */
export const TOOLTIP_TRANSIENT_MS = 1500

export function createTooltipModel(props: TooltipProps) {
  // The wrapper paints only `md.sys` rows and the pill binds its own, so the model takes props alone.
  const insideModal = modalDismissScope()
  const visible = signal(false)
  const hovering = signal(false)
  // androidx's `receivedKeyboardFocus`: only a blur that follows a focus reveal dismisses.
  const focusRevealed = signal(false)
  const neutral = () => props.wrapper === 'neutral'
  // Escape suppresses a caller-driven reveal without mutating the caller's state.
  const revealDismissed = signal(false)
  effect(() => {
    if (props.reveal !== true && revealDismissed())
      revealDismissed.set(false)
  })
  const shown = () => (props.trigger === 'controlled'
    ? props.open === true
    : visible() || (props.reveal === true && !revealDismissed()))
  const mounted = signal(false)
  effect(() => {
    if (shown())
      mounted.set(true)
  })
  // The transient auto-hide of the channels that leave no pointer on the anchor: a resting one
  // suspends it, and its leave hides at once (so no timer starts then). `cleanup` clears the timer
  // on a hide, a hover flip or unmount.
  effect(() => {
    if (props.trigger === 'controlled' || !visible() || hovering())
      return
    const id = setTimeout(() => visible.set(false), TOOLTIP_TRANSIENT_MS)
    cleanup(() => clearTimeout(id))
  })
  const dismissShown = () => {
    visible.set(false)
    focusRevealed.set(false)
    if (props.reveal === true)
      revealDismissed.set(true)
  }
  // One tooltip at a time, shared with rich tooltips; a controlled instance asks through `onDismiss`.
  let releaseSlot: (() => void) | undefined
  effect(() => {
    const isShown = shown()
    if (isShown && releaseSlot === undefined) {
      releaseSlot = holdTooltip(() => {
        if (props.trigger === 'controlled')
          props.onDismiss?.()
        else
          dismissShown()
      })
    }
    else if (!isShown && releaseSlot !== undefined) {
      releaseSlot()
      releaseSlot = undefined
    }
    cleanup(() => {
      if (releaseSlot !== undefined) {
        releaseSlot()
        releaseSlot = undefined
      }
    })
  })
  // androidx BasicTooltip keyboardBehavior; bound only while shown, and `when: "always"` because the
  // default drops Escape while an input holds the keyboard focus.
  effect(() => {
    if (!shown())
      return
    const controlled = props.trigger === 'controlled'
    // A passive hint on a modal control must leave Escape to the modal.
    if (controlled
      ? props.onDismiss === undefined
      : insideModal && neutral()) {
      return
    }
    const unbind = keymap.bind(
      'escape',
      controlled
        ? () => props.onDismiss?.()
        : dismissShown,
      { when: 'always' },
    )
    cleanup(unbind)
  })

  return {
    props,
    visible,
    hovering,
    focusRevealed,
    shown,
    neutral,
    mounted,
  }
}

export type TooltipModel = ReturnType<typeof createTooltipModel>
