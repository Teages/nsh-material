/**
 * MenuItem's hover, focus and press handlers, including the ink's touch stream.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/MenuTokens.kt
 */

import type { Bounds, GestureResponderEvent, PressEvent } from 'nsh'
import type { createRipple } from '../../foundation/ripple'
import type { MenuItemModel } from './item-model'

export function createMenuItemGesture(
  model: MenuItemModel,
  ripple: ReturnType<typeof createRipple>,
) {
  const m = model
  return {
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
      // A focus move to another menu row has already latched the new active row;
      // only a real leave of the menu clears the keymap scope.
      if (m.menuCtx.active() === m.row)
        m.menuCtx.setFocus(false)
    },
    // The ink's touch origin; the ripple itself ignores it on Android, where
    // the press starts it.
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
}
