/**
 * IconButton's pointer layer: the same press/hover/focus handlers as Button's, plus the tooltip's
 * focus follow.
 *
 * References:
 * - .agents/skills/material-design/references/components/icon-buttons/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/IconButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/Ripple.kt
 */

import type { GestureResponderEvent, PressEvent, Signal } from 'nsh'
import type { RippleApi } from '../../foundation/ripple'
import type { InteractionState } from './interaction'
import type { IconButtonProps } from './types'

export function createIconButtonGesture(input: {
  props: IconButtonProps
  ripple: RippleApi
  state: InteractionState
  /** The control's own focus, which the neutral tooltip wrapper reveals on. */
  tooltipFocused: Signal<boolean>
  captureRippleLayer: () => void
}) {
  const { props, state } = input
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
        input.tooltipFocused.set(true)
      }
      props.onFocus?.()
    },
    onBlur: () => {
      state.focused.set(false)
      input.tooltipFocused.set(false)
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
