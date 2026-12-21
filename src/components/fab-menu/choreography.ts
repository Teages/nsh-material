/**
 * The FAB menu's open/close choreography: the glyph's Add→Close rotation, the open pass's
 * accessibility focus and the Escape / back-button path, plus the motion the glyph rides.
 *
 * References:
 * - .agents/skills/material-design/references/components/fab-menu/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButtonMenu.kt
 */

import type { FabMenuModel } from './model'
import { createMotion, effect, setAccessibilityFocus } from 'nsh'
import { springPresetFrom, springTo } from '../../foundation/motion'
import { FAB_MENU_ADD_ROTATION } from './motion'

export function createFabMenuChoreography(model: FabMenuModel) {
  const md = model.md
  const iconAngle = () =>
    model.openCloseButton()
      ? 0
      : FAB_MENU_ADD_ROTATION
  const icon = createMotion({
    initial: {
      rotate: iconAngle(),
    },
  })

  // The Add→Close swap is the legacy rotation morph: the close glyph rests at
  // −135° (which draws the add cross) and springs to 0° while open.
  let initialized = false
  effect(() => {
    const target = iconAngle()
    if (!initialized) {
      initialized = true
      return
    }
    void springTo(
      icon.rotate,
      target,
      springPresetFrom(md, 'fastSpatial'),
    )
  })

  // fab-menu/accessibility.md §Initial focus: the open pass focuses the close
  // button, NOT the first row (overriding menus/accessibility.md's generic rule).
  effect(() => {
    // On the web the Menu's own open pass moves the focus to the first item.
    if (model.web || !model.props.open || model.props.disabled)
      return
    const node = model.anchorHost.node
    if (node)
      setAccessibilityFocus(node)
  })

  /**
   * Escape / the Android back button: dismiss and return the screen reader's
   * focus to the close button (fab-menu/accessibility.md §Initial focus).
   */
  const cancel = () => {
    if (!model.props.open || model.props.disabled)
      return
    model.dismiss()
    const node = model.anchorHost.node
    if (node)
      setAccessibilityFocus(node)
  }

  return { icon, cancel }
}
