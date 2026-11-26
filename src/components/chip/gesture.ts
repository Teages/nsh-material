/**
 * Chip's pointer input: the root's press/hover/focus handlers and the ripple's web-outset correction.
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

import { platform } from 'nsh'

/** Web hit-tests the border box; `hitSlop` never grows `elementFromPoint`. */
const IS_WEB = platform.os === 'web'

export function createChipPress(model: ChipModel, ripple: RippleApi) {
  const m = model
  return {
    onTouchStart: (e: GestureResponderEvent) => {
      if (!m.props.disabled && m.rootPress()) {
        if (!IS_WEB) {
          ripple.touchProps.onTouchStart(e)
          return
        }
        const o = m.outset()
        ripple.touchProps.onTouchStart({
          ...e,
          locationX: e.locationX - o,
          locationY: e.locationY - o,
        })
      }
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
        if (!IS_WEB) {
          ripple.touchProps.onPressDown(e)
          return
        }
        const o = m.outset()
        ripple.touchProps.onPressDown({
          ...e,
          position: e.position
            ? { x: e.position.x - o, y: e.position.y - o }
            : e.position,
        })
      }
    },
    onPressUp: () => {
      m.pressed.set(false)
      if (m.rootPress())
        ripple.touchProps.onPressUp()
    },
  }
}
