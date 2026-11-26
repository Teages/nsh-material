/**
 * IconButton's pure placement math: the face box on its press spring, the web face's state layers
 * and keyboard ring, and the 48dp press frame the web host grows to.
 *
 * References:
 * - .agents/skills/material-design/references/components/icon-buttons/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/IconButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Standard,Filled,FilledTonal,Outlined}IconButtonTokens.kt
 */

import type { ViewStyle } from 'nsh'

import type { AnimatedColor } from '../../foundation/token/component-tokens'
import type { SpringSpec } from '../../foundation/token/keys'
import type { IconButtonTouchFrame } from './geometry'
import type { IconButtonStateLayerValues } from './icon-button-colors'
import type { ButtonEasing } from './layout'
import { noTransitionWhenReduced } from '../../foundation/motion'
import { stateLayerBackground } from '../../foundation/style'
import { shellTransition } from './layout'

/** Everything the face box takes from the size row, the live state and the caller. */
export interface IconButtonFaceStyleInput {
  /** The container width: `icon.size` plus the width row's spaces. */
  width: number
  /** `container.height` of the size row. */
  height: number
  /** The resting corner radius (the toggle's row when `selected`). */
  corner: number
  /** `outlined.outline.width`. */
  outlineWidth: number
  /** `outline.color`; undefined = no border. */
  borderColor: AnimatedColor | undefined
  /** `container.color`; null = transparent. */
  container: string | null
  /** `pressed.container.cornerSize.motion.spring`. */
  spring: SpringSpec
  /** The theme's `standard` curve. */
  standard: ButtonEasing
  /** Android settles the whole transition (see `./layout`). */
  android: boolean
  /** The caller's style, merged last. */
  style?: any
}

export function iconButtonFaceStyle(input: IconButtonFaceStyleInput): any[] {
  return [
    {
      width: input.width,
      height: input.height,
      borderRadius: input.corner,
      borderWidth: input.borderColor
        ? input.outlineWidth
        : 0,
      borderColor: input.borderColor,
      backgroundColor: input.container ?? undefined,
      alignItems: 'center',
      justifyContent: 'center',
      transitionProperty: 'backgroundColor, borderRadius, borderColor',
      // Settled like Button's (the Android colour lerp).
      ...shellTransition(input.spring, input.standard, input.android),
      ...noTransitionWhenReduced(),
      overflow: 'hidden',
    },
    input.style,
  ]
}

/**
 * The web face's own hover/focus fill, keyboard ring and pressed radius, over the hit host's
 * transparent box.
 */
export interface IconButtonWebFaceStyleInput {
  /** `container.color`; null = transparent. */
  container: string | null
  /** The focused state layer row. */
  focusLayer: IconButtonStateLayerValues
  /** The hovered state layer row. */
  hoverLayer: IconButtonStateLayerValues
  focused: boolean
  hovered: boolean
  pressed: boolean
  /** `pressed.container.shape`: the pressed radius. */
  pressedCorner: number
  /** The set's `focus.indicator.*` ring, painted while `focused`. */
  ring: ViewStyle
}

/** The web face; the hit host stays transparent, so it cannot carry the layers. */
export function iconButtonWebFaceStyle(input: IconButtonWebFaceStyleInput): ViewStyle {
  const background = input.focused
    ? stateLayerBackground(input.container, input.focusLayer.color, input.focusLayer.opacity)
    : input.hovered
      ? stateLayerBackground(input.container, input.hoverLayer.color, input.hoverLayer.opacity)
      : undefined
  return {
    ...(background != null
      ? { backgroundColor: background }
      : {}),
    ...(input.pressed
      ? { borderRadius: input.pressedCorner }
      : {}),
    ...(input.focused
      ? input.ring
      : {}),
    pointerEvents: 'none',
  }
}

/** The web press host's box: the 48dp target, with negative margins back onto the visual box. */
export function iconButtonTouchStyle(frame: IconButtonTouchFrame): ViewStyle {
  return {
    width: frame.width,
    height: frame.height,
    marginTop: frame.marginTop,
    marginRight: frame.marginRight,
    marginBottom: frame.marginBottom,
    marginLeft: frame.marginLeft,
    alignItems: 'center',
    justifyContent: 'center',
  }
}
