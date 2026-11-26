/**
 * Switch's pointer layer: the drag-to-toggle pan responder and the press host's touch, hover and
 * focus handlers (including the ripple's web-outset correction). It writes the model's signals and
 * reports through the caller.
 *
 * References:
 * - .agents/skills/material-design/references/components/switch/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Switch.kt,tokens/SwitchTokens.kt}
 */

import type { GestureResponderEvent, PressEvent } from 'nsh'
import type { SwitchModel } from './model'
import { PanResponder } from 'nsh'
import { switchDragOffset, switchDragTarget } from './geometry'

export function createSwitchGesture(model: SwitchModel) {
  const m = model
  const { props, ripple } = m

  // Drag: the hub's "when tapped or dragged, the handle size grows" over
  // androidx's tap-only. PanResponder claims a horizontal move past the 6pt axis
  // lock and its grant cancels the press, so a drag leaves no press-suppression
  // flag to swallow the next keyboard Space (the raw onTouchMove path before it did).
  let dragStartChecked = false
  let dragStartOffset = 0
  const responder = PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (_, g) =>
      !props.disabled && Math.abs(g.dx) >= 6 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderGrant: () => {
      dragStartChecked = !!props.checked
      dragStartOffset = props.checked
        ? m.maxTravel()
        : 0
      m.dragging.set(true)
      m.pressed.set(true)
      m.handleScale.set(m.pressedScale())
    },
    onPanResponderMove: (_, g) => {
      m.x.set(switchDragOffset(dragStartOffset, g.dx, m.maxTravel()))
    },
    onPanResponderRelease: (_, g) => {
      const final = switchDragOffset(dragStartOffset, g.dx, m.maxTravel())
      const target = switchDragTarget(final, m.maxTravel())
      m.dragging.set(false)
      m.pressed.set(false)
      if (target !== dragStartChecked)
        props.onChange?.(target)
    },
    onPanResponderTerminate: () => {
      m.dragging.set(false)
      m.pressed.set(false)
    },
  })

  return {
    panHandlers: responder.panHandlers,
    onTouchStart: (e: GestureResponderEvent) => {
      if (props.disabled)
        return
      const o = m.outset()
      if (o === 0) {
        ripple.touchProps.onTouchStart(e)
        return
      }
      // The ink is laid out in the 52×32 track, inside the expanded host.
      ripple.touchProps.onTouchStart({
        ...e,
        locationX: e.locationX - o,
        locationY: e.locationY - o,
      })
    },
    onMouseMove: () => {
      if (!m.hovered())
        m.hovered.set(true)
    },
    onMouseLeave: () => {
      m.hovered.set(false)
    },
    onPressDown: (e: PressEvent) => {
      if (!props.disabled) {
        const o = m.outset()
        if (o === 0) {
          ripple.touchProps.onPressDown(e)
        }
        else {
          ripple.touchProps.onPressDown({
            ...e,
            position: e.position
              ? { x: e.position.x - o, y: e.position.y - o }
              : e.position,
          })
        }
        m.pressed.set(true)
        // androidx presses with SnapSpec: pressed size and offset land at once.
        m.x.set(props.checked
          ? m.maxTravel()
          : 0)
        m.handleScale.set(m.pressedScale())
      }
    },
    onPressUp: () => {
      ripple.touchProps.onPressUp()
      // A granted drag already decided in the pan release; the effect owns both springs.
      m.pressed.set(false)
    },
    onFocus: () => m.focused.set(true),
    onBlur: () => m.focused.set(false),
  }
}
