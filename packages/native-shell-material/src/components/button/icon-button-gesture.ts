/**
 * IconButton's pointer layer: the same press/hover/focus handlers as Button's, plus the web host's
 * frame translation (the ink must land on the drawn box, not the 48dp one) and the tooltip's focus
 * follow.
 *
 * References:
 * - .agents/skills/material-design/references/components/icon-buttons/{specs,guidelines}.md
 * - .agents/skills/material-3/references/androidx-material3/IconButton.kt
 * - .agents/skills/material-3/references/androidx-material3/Ripple.kt
 */

import type { GestureResponderEvent, PressEvent, Signal } from 'nsh'
import type { RippleApi } from '../../foundation/ripple'
import type { InteractionState } from './interaction'
import type { IconButtonProps } from './types'
import { platform } from 'nsh'
import { iconButtonTouchFrame } from './geometry'

export function createIconButtonGesture(input: {
  props: IconButtonProps
  ripple: RippleApi
  state: InteractionState
  /** The control's own focus, which the neutral tooltip wrapper reveals on. */
  tooltipFocused: Signal<boolean>
  captureRippleLayer: () => void
  /** The drawn box the web ink is translated onto. */
  visualSize: () => { width: number, height: number }
}) {
  const { props, state } = input
  return {
    onTouchStart: (e: GestureResponderEvent) => {
      if (props.disabled)
        return
      input.captureRippleLayer()
      if (platform.os !== 'web') {
        input.ripple.touchProps.onTouchStart(e)
        return
      }
      const visual = input.visualSize()
      const frame = iconButtonTouchFrame(visual.width, visual.height)
      input.ripple.touchProps.onTouchStart({
        ...e,
        locationX: e.locationX - (frame.width - visual.width) / 2,
        locationY: e.locationY - (frame.height - visual.height) / 2,
      })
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
      if (platform.os !== 'web') {
        input.ripple.touchProps.onPressDown(e)
        return
      }
      const visual = input.visualSize()
      const frame = iconButtonTouchFrame(visual.width, visual.height)
      const dx = (frame.width - visual.width) / 2
      const dy = (frame.height - visual.height) / 2
      input.ripple.touchProps.onPressDown({
        ...e,
        position: e.position
          ? { x: e.position.x - dx, y: e.position.y - dy }
          : e.position,
      })
    },
    onPressUp: () => {
      state.pressed.set(false)
      input.ripple.touchProps.onPressUp()
    },
    onLayout: platform.os === 'web'
      ? undefined
      : input.ripple.touchProps.onLayout,
  }
}
