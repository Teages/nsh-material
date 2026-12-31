/**
 * IconButton's pointer layer: the same press/hover/focus handlers as Button's, plus the tooltip's
 * focus follow with its two gates — the `expanded` surface, and the silent focus a modal's open pass
 * moves onto the control — and the control's own node the latter is read off.
 *
 * References:
 * - .agents/skills/material-design/references/components/icon-buttons/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-design/references/components/menus/accessibility.md (the trigger
 *   reports whether its surface is open)
 * - .agents/skills/material-implementation/source/androidx-material3/IconButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/Ripple.kt
 */

import type { GestureResponderEvent, PressEvent, Signal, ViewRef } from 'nsh'
import type { RippleApi } from '../../foundation/ripple'
import type { InteractionState } from './interaction'
import type { IconButtonProps } from './types'

import { cleanup, effect, untracked } from 'nsh'
import { consumeSilentFocus } from '../../foundation/focus'

/**
 * How long the returned-focus gate stays armed once `expanded` closes. It has to outlast the
 * closing of the surface that hands the focus back: the Menu plays its exit
 * (`md.sys.motion.duration.short4` — 200 ms in the baseline) BEFORE it calls `returnFocus`, so
 * a shorter window lapses before that focus arrives (one of 50 ms does: the Menu case in the
 * button suite fails with it). Twice the baseline exit leaves room for frame scheduling and for
 * a theme that lengthens `short4`, and stays brief enough that a Tab onto the control
 * afterwards is an ordinary reveal.
 */
export const ICON_BUTTON_RETURNED_FOCUS_MS = 400

export function createIconButtonGesture(input: {
  props: IconButtonProps
  ripple: RippleApi
  state: InteractionState
  /** The control's own focus, which the neutral tooltip wrapper reveals on. */
  tooltipFocused: Signal<boolean>
  captureRippleLayer: () => void
  /** The control's own view: the focus a modal or a surface moved onto it is read off it. */
  selfNode: { node: ViewRef | undefined }
}) {
  const { props, state, tooltipFocused } = input

  /**
   * `expanded` — a surface this control opens is showing — closes the focus reveal: that
   * surface owns the keyboard and the focus. No focus edge reveals while it is open, and the
   * edge with which it hands the focus BACK as it closes reveals nothing either: a pill shown
   * then would hold the newest Escape binding (nsh runs the newest binding that may fire), so
   * the user's next Escape would only dismiss a tooltip instead of reaching the screen.
   *
   * The gate is armed only when the focus is elsewhere as the surface closes (inside it — the
   * case that has a focus to hand back); it is spent by that one edge and lapses by itself, so
   * a later Tab onto the control reveals as always.
   */
  let surfaceOpen = false
  let returnedFocus = false
  let returnedFocusTimer: ReturnType<typeof setTimeout> | undefined
  const lapseReturnedFocus = () => {
    if (returnedFocusTimer !== undefined) {
      clearTimeout(returnedFocusTimer)
      returnedFocusTimer = undefined
    }
    returnedFocus = false
  }
  effect(() => {
    if (props.expanded) {
      // A focus that was already revealing (the surface opened from the keyboard, the focus
      // has not left yet) stops revealing now, not when the blur lands. The reveal is already
      // gated by `!props.expanded`; clear the signal in a microtask so the effect never writes
      // it synchronously (`warn_write`).
      surfaceOpen = true
      Promise.resolve().then(() => tooltipFocused.set(false))
      return
    }
    // Only the close of an open surface arms the gate — never a mount with nothing expanded.
    if (!surfaceOpen)
      return
    surfaceOpen = false
    // Read untracked: whether the focus is here is this moment's fact, not a dependency.
    if (untracked(() => state.focused()))
      return
    returnedFocus = true
    returnedFocusTimer = setTimeout(lapseReturnedFocus, ICON_BUTTON_RETURNED_FOCUS_MS)
    cleanup(lapseReturnedFocus)
  })
  /** Spends the gate: true when this focus edge is the surface's returned one. */
  const takeReturnedFocus = () => {
    if (!returnedFocus)
      return false
    lapseReturnedFocus()
    return true
  }

  return {
    onTouchStart: (e: GestureResponderEvent) => {
      if (props.disabled)
        return
      input.captureRippleLayer()
      input.ripple.touchProps.onTouchStart(e)
    },
    onMouseEnter: () => {
      if (!props.disabled)
        state.hovered.set(true)
    },
    onMouseLeave: () => {
      state.hovered.set(false)
    },
    onFocus: () => {
      if (!props.disabled) {
        state.focused.set(true)
        // The tooltip follows the control's focus, except on the edges nobody navigated onto it:
        // any edge while a surface it opened is open, the one with which the surface hands the
        // focus back, and the focus the library moved here itself (a modal's open pass,
        // `focusSilently`) — the control is focused for Tab and Enter all the same.
        if (!props.expanded && !takeReturnedFocus() && !consumeSilentFocus(input.selfNode.node))
          tooltipFocused.set(true)
      }
      props.onFocus?.()
    },
    onBlur: () => {
      state.focused.set(false)
      tooltipFocused.set(false)
      props.onBlur?.()
    },
    onPressDown: (e: PressEvent) => {
      if (props.disabled)
        return
      input.captureRippleLayer()
      state.pressed.set(true)
      input.ripple.touchProps.onPressDown(e)
    },
    onPressUp: () => {
      state.pressed.set(false)
      input.ripple.touchProps.onPressUp()
    },
    onLayout: input.ripple.touchProps.onLayout,
  }
}
