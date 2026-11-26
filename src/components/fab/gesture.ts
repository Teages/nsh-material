/**
 * The FAB family's pointer layer: the press/hover/focus handlers each press host spreads, gated on
 * `disabled`, which feed the interaction signals, the ripple and the press squash.
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/guidelines.md
 * - .agents/skills/material-design/references/components/extended-fab/guidelines.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/Ripple.kt
 */

import type { GestureResponderEvent, Motion, PressEvent } from 'nsh'
import type { RippleApi } from '../../foundation/ripple'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { AnimatedFabModel } from './animated-fab-model'
import type { FabModel } from './model'
import { springTo } from '../../foundation/motion'
import { fabHostFrame, fabTouchInset } from './geometry'
import { fabMotion } from './motion'

/** The Expressive press squash: not a hub token (no FAB set defines a pressed shape). */
const PRESS_SCALE = 0.97

export function createFabWebGesture(input: {
  model: FabModel
  ripple: RippleApi
  press: Motion
  md: BaseTheme
}) {
  const { model, press, ripple } = input
  const touchInset = () => fabTouchInset(fabHostFrame(model.metrics()), model.metrics())
  return {
    onTouchStart: (e: GestureResponderEvent) => {
      if (model.props.disabled)
        return
      const inset = touchInset()
      ripple.touchProps.onTouchStart({
        ...e,
        locationX: e.locationX - inset.x,
        locationY: e.locationY - inset.y,
      })
    },
    onMouseEnter: () => {
      if (!model.hovered())
        model.hovered.set(true)
    },
    onMouseMove: () => {
      if (!model.hovered())
        model.hovered.set(true)
    },
    onMouseLeave: () => {
      if (model.hovered())
        model.hovered.set(false)
    },
    onFocus: () => model.focused.set(true),
    onBlur: () => model.focused.set(false),
    onPressDown: (e: PressEvent) => {
      if (model.props.disabled)
        return
      model.down.set(true)
      const inset = touchInset()
      ripple.touchProps.onPressDown({
        ...e,
        position: e.position
          ? { x: e.position.x - inset.x, y: e.position.y - inset.y }
          : e.position,
      })
      void springTo(press.scale, PRESS_SCALE, fabMotion(input.md).press)
    },
    onPressUp: () => {
      model.down.set(false)
      ripple.touchProps.onPressUp()
      if (!model.props.disabled)
        void springTo(press.scale, 1, fabMotion(input.md).press)
    },
  }
}

export function createFabNativeGesture(input: {
  model: FabModel
  ripple: RippleApi
  press: Motion
  md: BaseTheme
}) {
  const { model, press, ripple } = input
  return {
    onTouchStart: (e: GestureResponderEvent) => {
      if (!model.props.disabled)
        ripple.touchProps.onTouchStart(e)
    },
    onMouseMove: () => {
      if (!model.hovered())
        model.hovered.set(true)
    },
    onMouseLeave: () => {
      if (model.hovered())
        model.hovered.set(false)
    },
    onFocus: () => model.focused.set(true),
    onBlur: () => model.focused.set(false),
    onPressDown: (e: PressEvent) => {
      if (!model.props.disabled) {
        model.down.set(true)
        ripple.touchProps.onPressDown(e)
        void springTo(press.scale, PRESS_SCALE, fabMotion(input.md).press)
      }
    },
    onPressUp: () => {
      model.down.set(false)
      ripple.touchProps.onPressUp()
      if (!model.props.disabled) {
        void springTo(press.scale, 1, fabMotion(input.md).press)
      }
    },
    onLayout: ripple.touchProps.onLayout,
  }
}

export function createFabCanvasGesture(input: {
  model: AnimatedFabModel
  press: Motion
  md: BaseTheme
}) {
  const { model, press } = input
  return {
    onMouseEnter: () => {
      if (!model.props.disabled && !model.hovered())
        model.hovered.set(true)
    },
    onMouseMove: () => {
      if (!model.props.disabled && !model.hovered())
        model.hovered.set(true)
    },
    onMouseLeave: () => {
      if (model.hovered())
        model.hovered.set(false)
    },
    onFocus: () => {
      if (!model.props.disabled)
        model.focused.set(true)
    },
    onBlur: () => model.focused.set(false),
    onPressDown: () => {
      if (!model.props.disabled) {
        model.down.set(true)
        void springTo(press.scale, PRESS_SCALE, fabMotion(input.md).press)
      }
    },
    onPressUp: () => {
      model.down.set(false)
      if (!model.props.disabled)
        void springTo(press.scale, 1, fabMotion(input.md).press)
    },
  }
}
