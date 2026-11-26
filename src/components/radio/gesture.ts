/**
 * The bare radio's pointer input: the ripple and the press handlers, with the web host's finger
 * position translated back into the 40dp circle.
 *
 * References:
 * - .agents/skills/material-design/references/components/radio-button/{specs,accessibility,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{RadioButton.kt,ListItem.kt,
 *   tokens/RadioButtonTokens.kt}
 */

import type { GestureResponderEvent, PressEvent } from 'nsh'
import type { RadioModel } from './model'
import { createRipple } from '../../foundation/ripple'
import { radioFrameOffset, radioTouchFrame } from './layout'

export function createRadioGesture(model: RadioModel) {
  const ripple = createRipple()

  const onTouchStart = (e: GestureResponderEvent) => {
    if (model.props.disabled)
      return
    const visual = model.tokens.stateLayer.size()
    const frame = radioTouchFrame(visual)
    if (!frame) {
      ripple.touchProps.onTouchStart(e)
      return
    }
    // The ink is laid out in the 40dp circle, inside the 48dp host.
    const { dx, dy } = radioFrameOffset(frame, visual)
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
    const visual = model.tokens.stateLayer.size()
    const frame = radioTouchFrame(visual)
    if (!frame) {
      ripple.touchProps.onPressDown(e)
      return
    }
    const { dx, dy } = radioFrameOffset(frame, visual)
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

  return {
    ripple,
    onTouchStart,
    onPressDown,
    onPressUp,
  }
}

export type RadioGesture = ReturnType<typeof createRadioGesture>
