/**
 * Checkbox's pointer input: the hover/focus signals both layouts track, the row's press handlers,
 * and the circle host's press handlers, which move the pointer into the 40dp visual before the
 * ripple reads it.
 *
 * References:
 * - .agents/skills/material-design/references/components/checkbox/{specs,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Checkbox.kt,ListItem.kt,
 *   InteractiveComponentSize.kt,tokens/CheckboxTokens.kt}
 */

import type { GestureResponderEvent, PressEvent } from 'nsh'
import type { CheckboxModel } from './model'
import { checkboxInkInset } from './geometry'

/** The hover/focus state both layouts drive (leave and blur clear it). */
export function createCheckboxHoverFocus(model: CheckboxModel) {
  return {
    onMouseEnter: () => {
      if (!model.props.disabled)
        model.hovered.set(true)
    },
    onMouseLeave: () => {
      model.hovered.set(false)
    },
    onFocus: () => {
      if (!model.props.disabled)
        model.focused.set(true)
    },
    onBlur: () => {
      model.focused.set(false)
    },
  }
}

/** The labelled row's press: the row owns the press feedback, so no ripple runs here. */
export function createCheckboxRowPress(model: CheckboxModel) {
  return {
    onPressDown: () => {
      if (!model.props.disabled)
        model.pressed.set(true)
    },
    onPressUp: () => {
      model.pressed.set(false)
    },
  }
}

/** The 40dp circle's press: the ripple runs it, with the pointer moved into the 40dp visual on web. */
export function createCheckboxPress(model: CheckboxModel) {
  const pointer = model.ripple.inFrame(() => checkboxInkInset(model.layerSize()))
  return {
    onTouchStart: (e: GestureResponderEvent) => {
      if (!model.props.disabled)
        pointer.onTouchStart(e)
    },
    onPressDown: (e: PressEvent) => {
      if (model.props.disabled)
        return
      model.pressed.set(true)
      pointer.onPressDown(e)
    },
    onPressUp: () => {
      model.pressed.set(false)
      model.ripple.touchProps.onPressUp()
    },
  }
}
