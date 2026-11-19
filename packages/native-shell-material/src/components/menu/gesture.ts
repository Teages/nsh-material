/**
 * MenuItem's pointer input: hover, focus, press and the ink's touch stream, plus the
 * native ripple's per-state colour.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/Menu.kt
 * - .agents/skills/material-3/references/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/MenuTokens.kt
 */

import type { Bounds, GestureResponderEvent, PressEvent } from 'nsh'
import type { createRipple } from '../../foundation/ripple'
import type { MenuItemModel } from './item-model'

export function createMenuItemGesture(
  model: MenuItemModel,
  ripple: ReturnType<typeof createRipple>,
) {
  const m = model
  const handlers = {
    onMouseEnter: () => {
      if (!m.props.disabled)
        m.hovered.set(true)
      m.hoverRow()
    },
    onMouseLeave: () => {
      m.hovered.set(false)
    },
    onFocus: () => {
      // The focus state only: opening the submenu here would cascade it on the open
      // pass's own focus placement.
      m.noteFocus()
    },
    onBlur: () => {
      m.focused.set(false)
      m.menuCtx.setFocus(false)
    },
    onTouchStart: (e: GestureResponderEvent) => {
      if (!m.props.disabled)
        ripple.touchProps.onTouchStart(e)
    },
    onPressDown: (e: PressEvent) => {
      if (!m.props.disabled) {
        m.pressed.set(true)
        ripple.touchProps.onPressDown(e)
      }
    },
    onPressUp: () => {
      m.pressed.set(false)
      ripple.touchProps.onPressUp()
    },
    onLayout: ({ bounds }: { bounds: Bounds }) => {
      ripple.touchProps.onLayout({ bounds })
      m.props.onLayout?.({ bounds })
    },
  }

  return {
    handlers,
    /** The Android ripple reads the PRESSED row's state-layer color at its own opacity. */
    androidRipple: () => ({
      ripple: {
        color: m.colors().ripple,
        foreground: true,
      },
    }),
  }
}

export type MenuItemGesture = ReturnType<typeof createMenuItemGesture>
