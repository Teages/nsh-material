/**
 * The FAB menu's pointer layer: the anchor's press feedback (ripple and squash) and the row's ink,
 * both gated on the disabled state.
 *
 * References:
 * - .agents/skills/material-design/references/components/fab-menu/guidelines.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButtonMenu.kt
 */

import type { Bounds, GestureResponderEvent, Motion, PressEvent } from 'nsh'
import type { RippleApi } from '../../foundation/ripple'
import type { FabMenuModel } from './model'
import type { FabMenuItem } from './types'
import { springPresetFrom, springTo } from '../../foundation/motion'

/** The Expressive press squash: not a hub token (no set defines a pressed shape). */
const FAB_PRESS_SCALE = 0.97

/** The anchor's touch handlers: the ripple and the press squash, off while disabled. */
export function createFabMenuAnchorGesture(input: {
  model: FabMenuModel
  ripple: RippleApi
  press: Motion
}) {
  const { model, ripple, press } = input
  return {
    onTouchStart: (e: GestureResponderEvent) => {
      if (!model.props.disabled)
        ripple.touchProps.onTouchStart(e)
    },
    onPressDown: (e: PressEvent) => {
      if (!model.props.disabled) {
        ripple.touchProps.onPressDown(e)
        void springTo(press.scale, FAB_PRESS_SCALE, springPresetFrom(model.md, 'fastSpatial'))
      }
    },
    onPressUp: () => {
      ripple.touchProps.onPressUp()
      if (!model.props.disabled) {
        void springTo(press.scale, 1, springPresetFrom(model.md, 'fastSpatial'))
      }
    },
    onLayout: (e: { bounds: Bounds }) => {
      ripple.touchProps.onLayout(e)
      model.props.onAnchorLayout?.(e)
    },
  }
}

/** One row's ink handlers: a disabled row takes no presses. */
export function createFabMenuItemGesture(input: {
  model: FabMenuModel
  item: () => FabMenuItem
  ripple: RippleApi
}) {
  const { model, item, ripple } = input
  const disabled = () => model.itemDisabled(item().id)
  return {
    onTouchStart: (e: GestureResponderEvent) => {
      if (!disabled())
        ripple.touchProps.onTouchStart(e)
    },
    onPressDown: (e: PressEvent) => {
      if (!disabled())
        ripple.touchProps.onPressDown(e)
    },
    onPressUp: ripple.touchProps.onPressUp,
    onLayout: ripple.touchProps.onLayout,
  }
}
