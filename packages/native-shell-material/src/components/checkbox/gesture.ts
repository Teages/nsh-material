/**
 * Checkbox's pointer input: the hover/focus signals both layouts track, the row's press handlers,
 * and the circle host's press handlers, which shift the pointer back into the 40dp visual before
 * the ripple reads it.
 *
 * References:
 * - .agents/skills/material-design/references/components/checkbox/{specs,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/{Checkbox.kt,ListItem.kt,
 *   InteractiveComponentSize.kt,tokens/CheckboxTokens.kt}
 */

import type { GestureResponderEvent, PressEvent } from 'nsh'
import type { CheckboxModel } from './model'
import { checkboxTouchFrame } from './geometry'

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

/** The circle host's press: the ripple runs it, the pointer shifted into the 40dp visual on web. */
export function createCheckboxPress(model: CheckboxModel) {
  const ripple = model.ripple
  const onTouchStart = (e: GestureResponderEvent) => {
    if (model.props.disabled)
      return
    const visual = model.layerSize()
    const frame = checkboxTouchFrame(visual)
    if (!frame) {
      ripple.touchProps.onTouchStart(e)
      return
    }
    const dx = (frame.width - visual) / 2
    const dy = (frame.height - visual) / 2
    ripple.touchProps.onTouchStart({
      ...e,
      locationX: e.locationX - dx,
      locationY: e.locationY - dy,
    })
  }
  const onPressDown = (e: PressEvent) => {
    if (model.props.disabled)
      return
    model.pressed.set(true)
    const visual = model.layerSize()
    const frame = checkboxTouchFrame(visual)
    if (!frame) {
      ripple.touchProps.onPressDown(e)
      return
    }
    const dx = (frame.width - visual) / 2
    const dy = (frame.height - visual) / 2
    ripple.touchProps.onPressDown({
      ...e,
      position: e.position
        ? { x: e.position.x - dx, y: e.position.y - dy }
        : e.position,
    })
  }
  const onPressUp = () => {
    model.pressed.set(false)
    ripple.touchProps.onPressUp()
  }
  return { onTouchStart, onPressDown, onPressUp }
}
