/**
 * Chip's pointer input: the root's press/hover/focus handlers and the pressed ink's ripple.
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 */

import type { GestureResponderEvent, PressEvent } from 'nsh'
import type { RippleApi } from '../../foundation/ripple'
import type { ChipModel } from './model'

export function createChipPress(model: ChipModel, ripple: RippleApi) {
  const m = model
  return {
    onTouchStart: (e: GestureResponderEvent) => {
      if (!m.props.disabled && m.rootPress())
        ripple.touchProps.onTouchStart(e)
    },
    onMouseLeave: () => {
      m.hovered.set(false)
    },
    onMouseEnter: () => {
      if (!m.props.disabled && m.rootPress())
        m.hovered.set(true)
    },
    onFocus: () => {
      if (!m.props.disabled) {
        m.focused.set(true)
        m.props.onFocus?.()
      }
    },
    onBlur: () => {
      m.focused.set(false)
      m.props.onBlur?.()
    },
    onPressDown: (e: PressEvent) => {
      if (!m.props.disabled && m.rootPress()) {
        m.pressed.set(true)
        ripple.touchProps.onPressDown(e)
      }
    },
    onPressUp: () => {
      m.pressed.set(false)
      if (m.rootPress())
        ripple.touchProps.onPressUp()
    },
  }
}
