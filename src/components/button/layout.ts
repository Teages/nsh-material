/**
 * The family's shared shell transition and focus ring, plus Button's pure placement math: the root
 * box on its press spring, and the label's text box.
 *
 * References:
 * - .agents/skills/material-design/references/components/buttons/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Filled,FilledTonal,Elevated,Outlined,Text}ButtonTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/ToggleButton.kt
 */

import type { TextStyle, ViewStyle } from 'nsh'

import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { SpringSpec } from '../../foundation/token/keys'
import type { ButtonFocusIndicatorContract } from './tokens-contracts'
import { noTransitionWhenReduced } from '../../foundation/motion'
import { settleTransition, springTransition } from '../../foundation/style'

/** NOTE: the hub publishes no minimum width; androidx `ButtonDefaults.MinWidth` supplies it. */
const BUTTON_MIN_WIDTH = 58

/** The theme's easing curve, as the transition props take it. */
export type ButtonEasing = NonNullable<ViewStyle['transitionTimingFunction']>

/** The hub's `focus.indicator.*` rows as an outline outside the bounds; a `null` row draws none. */
export function buttonFocusIndicator(
  indicator: ComponentTokenTree<ButtonFocusIndicatorContract>,
): ViewStyle {
  const thickness = indicator.thickness()
  const offset = indicator.outline.offset()
  if (thickness === null || offset === null)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: indicator.color(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

/**
 * The containers' press-spring transition.
 *
 * TODO(nsh-android): the Android transition engine lerps colour channels unclamped, so
 * fastSpatial's overshoot lobe wraps out of range (a yellow/cyan/white flash on a toggle flip).
 * Settle the whole transition on the monotonic curve until Android clamps like the Rust core
 * (nsh-core transition.rs).
 */
export function shellTransition(
  spring: SpringSpec,
  standard: ButtonEasing,
  android: boolean,
): ReturnType<typeof springTransition> {
  return android
    ? settleTransition(spring, standard)
    : springTransition(spring, standard)
}

/** Everything Button's root box takes from the size row, the live state and the caller. */
export interface ButtonRootStyleInput {
  /** `container.height` of the size row. */
  height: number
  /** `leadingSpace`. */
  leadingSpace: number
  /** `trailingSpace`. */
  trailingSpace: number
  /** `iconLabelSpace`. */
  iconLabelSpace: number
  /** The resting corner radius (`./data`'s `restCorner`). */
  corner: number
  /** `outlined.outline.width`. */
  outlineWidth: number
  /** The outlined variant paints a border, and its live row has one. */
  outlined: boolean
  /** `outline.color`; undefined = no border. */
  borderColor: AnimatedColor | undefined
  /** The composited container background (`./colors`). */
  background: string | undefined
  /** `container.elevation.boxShadow`; null paints none. */
  boxShadow: string | null
  /** `container.color === null`: a transparent container (outlined/text). */
  transparent: boolean
  fullWidth?: boolean
  /** `pressed.container.cornerSize.motion.spring`. */
  spring: SpringSpec
  /** The theme's `standard` curve. */
  standard: ButtonEasing
  /** Android settles the whole transition (see the TODO above). */
  android: boolean
  /** The caller's style, merged last. */
  style?: any
}

export function buttonRootStyle(input: ButtonRootStyleInput): any[] {
  return [
    {
      minHeight: input.height,
      paddingLeft: input.leadingSpace,
      paddingRight: input.trailingSpace,
      borderRadius: input.corner,
      borderWidth: input.outlined
        ? input.outlineWidth
        : 0,
      borderColor: input.borderColor,
      backgroundColor: input.background,
      ...(input.boxShadow === null
        ? {}
        : { boxShadow: input.boxShadow }),
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      columnGap: input.iconLabelSpace,
      minWidth: BUTTON_MIN_WIDTH,
      alignSelf: input.fullWidth
        ? undefined
        : 'flex-start',
      ...(input.fullWidth
        ? { width: '100%' }
        : {}),
      // NOTE: a background-color transition from an omitted transparent
      // colour never paints the web focus layer, so that container snaps.
      transitionProperty: input.transparent
        ? 'borderRadius, borderColor'
        : 'backgroundColor, borderRadius, borderColor',
      ...shellTransition(input.spring, input.standard, input.android),
      ...noTransitionWhenReduced(),
      // NOTE: no `overflow: hidden` here — a host that clips cuts its own web
      // `hitSlop`; the ink draws in `buttonInkFaceStyle`'s overlay instead.
    },
    input.style,
  ]
}

/**
 * The face the pressed ink draws in: the container's box, clipped to its rounded frame and taking no
 * pointer. An overlay, so the host's own box (padding, border, content) is untouched; the host
 * itself must not clip, or a web `hitSlop` (a child of the view on that backend) is cut with it.
 */
export function buttonInkFaceStyle(input: {
  corner: number
  spring: SpringSpec
  standard: ButtonEasing
  android: boolean
}): ViewStyle {
  return {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: input.corner,
    transitionProperty: 'borderRadius',
    ...shellTransition(input.spring, input.standard, input.android),
    ...noTransitionWhenReduced(),
    overflow: 'hidden',
    pointerEvents: 'none',
  }
}

/** Everything the label takes from the size row, the live state and the theme's curve. */
export interface ButtonLabelStyleInput {
  /** `labelText` of the size row. */
  type: TextStyle
  /** `labelText.color` of the live state. */
  color: string
  /** `pressed.container.cornerSize.motion.spring`. */
  spring: SpringSpec
  /** The theme's `standard` curve. */
  standard: ButtonEasing
}

export function buttonLabelStyle(input: ButtonLabelStyleInput): any[] {
  return [
    input.type,
    {
      // NOTE: a label that cannot shrink is clipped at both ends of a width-bounded
      // button; it wraps instead (buttons/accessibility.md "200% text size").
      flexShrink: 1,
      textAlign: 'center',
      color: input.color,
      // The label rides the container's clock: same settle curve,
      // so a toggle flip cannot invert the contrast mid-fade.
      transitionProperty: 'color',
      ...settleTransition(input.spring, input.standard),
      ...noTransitionWhenReduced(),
    },
  ]
}
