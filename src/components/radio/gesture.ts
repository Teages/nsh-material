/**
 * The bare radio's pointer input: the ripple and the press handlers, in the host's own
 * coordinates (the host IS the 40dp circle).
 *
 * References:
 * - .agents/skills/material-design/references/components/radio-button/{specs,accessibility,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{RadioButton.kt,ListItem.kt,
 *   tokens/RadioButtonTokens.kt}
 */

import type { GestureResponderEvent, PressEvent } from 'nsh'
import type { RadioModel } from './model'
import { createRipple } from '../../foundation/ripple'

export function createRadioGesture(model: RadioModel) {
  const ripple = createRipple()

  const onTouchStart = (e: GestureResponderEvent) => {
    if (!model.props.disabled)
      ripple.touchProps.onTouchStart(e)
  }

  const onPressDown = (e: PressEvent) => {
    if (model.props.disabled)
      return
    model.pressed.set(true)
    ripple.touchProps.onPressDown(e)
  }

  const onPressUp = () => {
    model.pressed.set(false)
    ripple.touchProps.onPressUp()
  }

  return {
    ripple,
    onTouchStart,
    onPressDown,
    onPressUp,
  }
}

export type RadioGesture = ReturnType<typeof createRadioGesture>
