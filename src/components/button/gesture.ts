/**
 * Button's pointer layer: the press/hover/focus handlers the root host spreads, gated on
 * `disabled`/`loading`, which freeze the ink layer and feed the interaction signals.
 *
 * References:
 * - .agents/skills/material-design/references/components/buttons/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/Ripple.kt
 */

import type { GestureResponderEvent, PressEvent } from 'nsh'
import type { RippleApi } from '../../foundation/ripple'
import type { InteractionState } from './interaction'
import type { ButtonProps } from './types'

export function createButtonGesture(input: {
  props: ButtonProps
  ripple: RippleApi
  state: InteractionState
  captureRippleLayer: () => void
}) {
  const { props, state } = input
  return {
    onTouchStart: (e: GestureResponderEvent) => {
      if (!props.disabled && !props.loading) {
        input.captureRippleLayer()
        input.ripple.touchProps.onTouchStart(e)
      }
    },
    onMouseEnter: () => {
      if (!props.disabled && !props.loading)
        state.hovered.set(true)
    },
    onMouseLeave: () => {
      state.hovered.set(false)
    },
    onFocus: () => {
      if (!props.disabled && !props.loading)
        state.focused.set(true)
    },
    onBlur: () => state.focused.set(false),
    onPressDown: (e: PressEvent) => {
      if (props.disabled || props.loading)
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
