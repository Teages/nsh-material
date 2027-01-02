/**
 * Tooltip's reactive read model: the reveal signals a trigger channel writes, the shown/mounted
 * pair, the anchor's node the caret-less pill's Overlay places against, and the effects that own
 * the transient timer, the delayed hover, the single open slot, Escape and the persistent pill's
 * anchor measurement. Every member is a closure over the SAME props object — the component body
 * runs once, so a style or JSX expression is where a read becomes a dependency. Placement math
 * stays out: `./layout` owns it.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Tooltip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/internal/BasicTooltip.kt
 */

import type { ViewRef } from 'nsh'
import type { TooltipDescription } from './description'
import type { TooltipPageFrame } from './layout'
import type { TooltipProps } from './types'

import { cleanup, computed, effect, keymap, linkedSignal, signal, untracked, windowSize } from 'nsh'
import { modalDismissScope } from '../../foundation/modal-surface'
import { createMountLatch } from '../../foundation/motion'
import { tooltipAddsDescription } from './description'
import { areTooltipsSuppressed, holdTooltip, isTooltipWarm } from './open-tooltips'

/**
 * androidx `TooltipDuration` 1500ms: how long a reveal with no pointer on the anchor stays up — the
 * touch long press, the keyboard focus, the AT action (hub: "disappear 1.5 seconds after
 * navigating away") and a caller's `reveal`. A hover is not timed: the pill stays while the pointer
 * rests and goes when it leaves (androidx `PointerEventType.Exit`). A `persistent` pill is never
 * timed: nothing but a dismissal closes it.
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
  const suppressed = computed(() => props.trigger !== 'controlled' && areTooltipsSuppressed())
  // A change to the suppression gate resets both latches to hidden: closing the menu
  // does not revive a pre-suppression reveal or a pending hover.
  const visible = linkedSignal<boolean>(() => {
    suppressed()
    return false
  })
  const hovering = signal(false)
  /** A hover reveal waiting out `delay`; the effect below owns its timer. */
  const hoverPending = linkedSignal<boolean>(() => {
    suppressed()
    return false
  })
  // androidx's `receivedKeyboardFocus`: only a blur that follows a focus reveal dismisses.
  const focusRevealed = signal(false)
  const neutral = () => props.wrapper === 'neutral'
  // androidx `isPersistent`: shown by any channel, the pill stays until something dismisses it.
  const persistent = () => props.persistent === true
  // Escape suppresses a caller-driven reveal without mutating the caller's state.
  // The linked source is the caller's reveal edge: any change re-enables it.
  const callerReveal = linkedSignal(() => props.reveal === true)
  const shown = () => (suppressed()
    ? false
    : props.trigger === 'controlled'
      ? props.open === true
      : visible() || callerReveal())
  /**
   * Every hide but the pointer's own: no focus reveal is left in flight (the blur that follows is
   * inert), and a caller's `reveal` is suppressed until it flips again.
   */
  const dismissShown = () => {
    visible.set(false)
    focusRevealed.set(false)
    if (props.reveal === true)
      callerReveal.set(false)
  }
  const mountLatch = createMountLatch(() => shown())
  const mounted = Object.assign(
    () => mountLatch.mounted(),
    {
      set(value: boolean) {
        if (!value)
          mountLatch.markExited()
      },
    },
  )
  /** The anchor's view, written by its ref: the caret-less pill's Overlay places against it. */
  const anchorRef = signal<ViewRef | undefined>(undefined)
  /**
   * The anchor's page frame while a persistent pill is up: the one hole the outside-press strips
   * (`./layout`) leave, since the pill itself takes no pointer.
   */
  const anchorPage = signal<TooltipPageFrame | undefined>(undefined)
  const measureAnchor = () => {
    const node = anchorRef()
    if (node === undefined)
      return
    void node.measure().then((frame) => {
      if (frame === null)
        return
      anchorPage.set({
        x: frame.pagePosition.x,
        y: frame.pagePosition.y,
        width: frame.bounds.size.width,
        height: frame.bounds.size.height,
      })
    })
  }
  // Measured as a persistent pill comes up, and again when the window changes size under it.
  // The ref arrives with the first commit, after the model is built: reading it here keeps the
  // effect waiting for it, so a pill that mounts already shown is measured too. `./anchor`
  // re-measures on its own layout, so the strips keep the hole where the anchor is.
  /** The mounted pill's root view; the trigger's `accessibilityDescribedBy` names it while shown. */
  const pillRef = signal<ViewRef | undefined>(undefined)
  /** The neutral wrapper's child controls read this to associate themselves with the pill. */
  const descriptionScope: TooltipDescription = {
    text: () => props.label,
    pill: () => (neutral()
      ? pillRef() ?? null
      : null),
  }
  /** The anchor wrapper's own description: the pill while its label adds information. */
  const describedBy = () => (
    !neutral() && tooltipAddsDescription(props.label, undefined)
      ? pillRef() ?? null
      : null
  )
  effect(() => {
    if (!persistent() || !shown() || anchorRef() === undefined)
      return
    windowSize()
    measureAnchor()
  })
  // The transient auto-hide of every channel that leaves no pointer on the anchor: a resting one
  // suspends it, and its leave hides at once (so no timer starts then). A persistent pill starts
  // none at all (androidx `show`: only a non-persistent reveal runs under `withTimeout`). `cleanup`
  // clears the timer on a hide, a hover flip, a persistence flip or unmount.
  effect(() => {
    if (props.trigger === 'controlled' || !shown() || hovering() || persistent())
      return
    const id = setTimeout(dismissShown, TOOLTIP_TRANSIENT_MS)
    cleanup(() => clearTimeout(id))
  })
  // One tooltip at a time, shared with rich tooltips; a controlled instance asks through `onDismiss`.
  let releaseSlot: (() => void) | undefined
  effect(() => {
    const isShown = shown()
    if (isShown && releaseSlot === undefined) {
      releaseSlot = untracked(() => holdTooltip(() => {
        if (props.trigger === 'controlled')
          props.onDismiss?.()
        else
          dismissShown()
      }))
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
    if (suppressed())
      return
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
   * reveal still waiting out `delay` is cancelled, and a hover pill that is up hides. A persistent
   * pill stays: the anchor is not "another UI element" (the rich tooltip's rule), and the
   * wrapper's own press below is what toggles it.
   */
  const hoverPressDown = () => {
    hoverPending.set(false)
    if (visible() && !persistent())
      visible.set(false)
  }
  /**
   * The pointer left the anchor: a reveal still waiting out `delay` is cancelled, and the OUT edge
   * dismisses at once (androidx `PointerEventType.Exit` → `state.dismiss()`, which BasicTooltip
   * skips for a persistent state): the 1500ms transient is the other channels', not a linger after
   * the pointer. No focus reveal is left in flight either, so the blur that follows is inert.
   */
  const hoverLeave = () => {
    hovering.set(false)
    hoverPending.set(false)
    if (!persistent())
      visible.set(false)
    focusRevealed.set(false)
  }
  // The delayed hover: its cleanup cancels the timer on a leave, a press, a hide or unmount.
  effect(() => {
    if (!hoverPending())
      return
    const id = setTimeout(() => {
      hoverPending.set(false)
      if (hovering() && !suppressed())
        visible.set(true)
    }, hoverDelay())
    cleanup(() => clearTimeout(id))
  })

  /**
   * A press outside the anchor while a persistent pill is up: what the strips `./index` mounts
   * report (androidx `isPersistent`: "dismissed when the user clicks outside the bounds of the
   * tooltip"). A controlled instance asks through `onDismiss`, as Escape and the open slot do.
   */
  const dismissOutside = () => {
    if (props.trigger === 'controlled')
      props.onDismiss?.()
    else
      dismissShown()
  }

  const reveal = () => {
    if (!suppressed())
      visible.set(true)
  }

  const focus = () => {
    if (suppressed())
      return
    focusRevealed.set(true)
    visible.set(true)
  }

  return {
    props,
    anchorRef,
    anchorPage,
    /** Re-measures the anchor's page frame (`./anchor` calls it on its own layout). */
    measureAnchor,
    pillRef,
    descriptionScope,
    describedBy,
    visible,
    hovering,
    hoverPending,
    focusRevealed,
    shown,
    neutral,
    persistent,
    mounted,
    hoverEnter,
    hoverLeave,
    hoverPressDown,
    reveal,
    focus,
    dismissOutside,
  }
}

export type TooltipModel = ReturnType<typeof createTooltipModel>
