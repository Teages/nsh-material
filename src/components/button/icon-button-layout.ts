/**
 * IconButton's pure placement math: the drawn face's box and paint, and the clipped content layer
 * inside it that shapes the ink and follows the pressed corner.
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
import type { ButtonEasing } from './layout'
import { noTransitionWhenReduced } from '../../foundation/motion'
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
    },
    input.style,
  ]
}

/**
 * The clipped layer inside the face, filling it: it holds the ink, which is cut to the silhouette,
 * and its radius follows the pressed corner so the wash cannot outgrow the morphing face. The host
 * itself must not clip, or a web `hitSlop` (a child of the view on that backend) is cut with it.
 */
export interface IconButtonContentStyleInput {
  /** The radius the clip follows: the resting corner, or the pressed row's while pressed. */
  corner: number
  /** `pressed.container.cornerSize.motion.spring`. */
  spring: SpringSpec
  /** The theme's `standard` curve. */
  standard: ButtonEasing
  /** Android settles the whole transition (see `./layout`). */
  android: boolean
}

export function iconButtonContentStyle(input: IconButtonContentStyleInput): ViewStyle {
  return {
    flexGrow: 1,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: input.corner,
    transitionProperty: 'borderRadius',
    ...shellTransition(input.spring, input.standard, input.android),
    ...noTransitionWhenReduced(),
    overflow: 'hidden',
  }
}
