/**
 * Tooltip's reactive read model: the reveal signals a trigger channel writes, the shown/mounted
 * pair, the anchor's node the caret-less pill's Overlay places against, and the effects that own
 * the transient timer, the delayed hover, the single open slot and Escape. Every member
 * is a closure over the SAME props object — the component body runs once, so a style or JSX
 * expression is where a read becomes a dependency. Placement math stays out: `./layout` owns it.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tooltip.kt,internal/BasicTooltip.kt}
 */

import type { ViewRef } from 'nsh'
import type { TooltipProps } from './types'

import { cleanup, effect, keymap, signal } from 'nsh'
import { modalDismissScope } from '../../foundation/modal-surface'
import { holdTooltip, isTooltipWarm } from './open-tooltips'

/**
 * androidx `TooltipDuration` 1500ms: how long a reveal with no pointer on the anchor stays up — the
 * touch long press, the keyboard focus, the AT action (hub: "disappear 1.5 seconds after
 * navigating away") and a caller's `reveal`. A hover is not timed: the pill stays while the pointer
 * rests and goes when it leaves (androidx `PointerEventType.Exit`).
 */
export const TOOLTIP_TRANSIENT_MS = 1500

/**
 * How long the pointer rests on the anchor before a hover reveals. An engineering value — neither
 * the hub nor androidx publishes one: long enough that a control sliding under the pointer (a
 * sheet's dock opening under it, a list scrolling) shows no pill, short enough to read as at once.
 * `delay={0}` reveals at once.
 */
export const TOOLTIP_HOVER_DELAY_MS = 400

export function createTooltipModel(props: TooltipProps) {
  // The wrapper paints only `md.sys` rows and the pill binds its own, so the model takes props alone.
  const insideModal = modalDismissScope()
  const visible = signal(false)
  const hovering = signal(false)
  /** A hover reveal waiting out `delay`; the effect below owns its timer. */
  const hoverPending = signal(false)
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
  /**
   * Every hide but the pointer's own: no focus reveal is left in flight (the blur that follows is
   * inert), and a caller's `reveal` is suppressed until it flips again.
   */
  const dismissShown = () => {
    visible.set(false)
    focusRevealed.set(false)
    if (props.reveal === true)
      revealDismissed.set(true)
  }
  const mounted = signal(false)
  effect(() => {
    if (shown())
      mounted.set(true)
  })
  /** The anchor's view, written by its ref: the caret-less pill's Overlay places against it. */
  const anchorRef = signal<ViewRef | undefined>(undefined)
  // The transient auto-hide of every channel that leaves no pointer on the anchor: a resting one
  // suspends it, and its leave hides at once (so no timer starts then). `cleanup` clears the timer
  // on a hide, a hover flip or unmount.
  effect(() => {
    if (props.trigger === 'controlled' || !shown() || hovering())
      return
    const id = setTimeout(dismissShown, TOOLTIP_TRANSIENT_MS)
    cleanup(() => clearTimeout(id))
  })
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

  const hoverDelay = () => props.delay ?? TOOLTIP_HOVER_DELAY_MS
  /**
   * The pointer came over the anchor. A fresh hover waits out `delay`, so nothing flashes when a
   * control slides under the pointer; the wait is skipped by `delay <= 0` and by a hand-off —
   * another tooltip is shown or just closed (`isTooltipWarm`): the pointer is moving on from one
   * tooltip to the next, and this one reveals at once too.
   */
  const hoverEnter = () => {
    hovering.set(true)
    if (hoverDelay() > 0 && !isTooltipWarm()) {
      hoverPending.set(true)
      return
    }
    hoverPending.set(false)
    visible.set(true)
  }
  /**
   * A pointer went down on the anchor or on a control inside it. The press is the content's own —
   * the capture phase hears it without claiming it — and the tooltip steps out of its way: a
   * reveal still waiting out `delay` is cancelled, and a hover pill that is up hides.
   */
  const hoverPressDown = () => {
    hoverPending.set(false)
    if (visible())
      visible.set(false)
  }
  /**
   * The pointer left the anchor: a reveal still waiting out `delay` is cancelled, and the OUT edge
   * dismisses at once (androidx `PointerEventType.Exit` → `state.dismiss()`): the 1500ms transient
   * is the other channels', not a linger after the pointer. No focus reveal is left in flight
   * either, so the blur that follows is inert.
   */
  const hoverLeave = () => {
    hovering.set(false)
    hoverPending.set(false)
    visible.set(false)
    focusRevealed.set(false)
  }
  // The delayed hover: its cleanup cancels the timer on a leave, a press, a hide or unmount.
  effect(() => {
    if (!hoverPending())
      return
    const id = setTimeout(() => {
      hoverPending.set(false)
      if (hovering())
        visible.set(true)
    }, hoverDelay())
    cleanup(() => clearTimeout(id))
  })

  return {
    props,
    anchorRef,
    visible,
    hovering,
    hoverPending,
    focusRevealed,
    shown,
    neutral,
    mounted,
    hoverEnter,
    hoverLeave,
    hoverPressDown,
  }
}

export type TooltipModel = ReturnType<typeof createTooltipModel>
