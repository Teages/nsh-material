/**
 * Button Group's pure chrome placement: the box a segment and the overflow trigger share (height,
 * padding, width, outline, background), the press spring's transition, the LayoutAnimation config
 * that animates the expand and the 48dp target lift.
 *
 * References:
 * - .agents/skills/material-design/references/components/button-groups/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-design/references/components/segmented-buttons/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/ButtonGroup.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {ButtonGroupSmall,ConnectedButtonGroupSmall,OutlinedSegmentedButton}Tokens.kt
 */

import type { LayoutAnimationConfig, ViewStyle } from 'nsh'
import type { SpringSpec } from '../../foundation/token/keys'
import { noTransitionWhenReduced } from '../../foundation/motion'
import { hitSlopForTarget, springTransition } from '../../foundation/style'
import { containerOutline } from './layout'

/** The press-expand LayoutAnimation duration (≈ medium1; the damping fraction is the live spring row). */
const PRESS_SPRING_DURATION = 250

/** The theme's easing curve, as the transition props take it. */
type ButtonGroupEasing = NonNullable<ViewStyle['transitionTimingFunction']>

/** The chrome's transition: the press spring on the theme's standard curve, landed at once under reduced motion. */
export function buttonGroupMorph(spring: SpringSpec, standard: ButtonGroupEasing) {
  return {
    ...springTransition(spring, standard),
    ...noTransitionWhenReduced(),
  }
}

/** The one LayoutAnimation config for the expand and the release commit. */
export function buttonGroupPressLayout(spring: SpringSpec): LayoutAnimationConfig {
  return {
    duration: PRESS_SPRING_DURATION,
    update: { type: 'spring', springDamping: spring.damping },
  }
}

/** The 48dp target lift stays off the between-segment axis: top/bottom on a row, left/right in a column. */
export function axisSlop(height: number, vertical: boolean): Record<string, number> | undefined {
  const v = hitSlopForTarget(height, height)
  if (v === undefined)
    return undefined
  return vertical
    ? { left: v, right: v }
    : { top: v, bottom: v }
}

/** Everything the chrome box of a segment, or of the overflow trigger, takes. */
export interface ButtonGroupChromeInput {
  /** `container.height` of the variant's size set. */
  height: number
  vertical: boolean
  /** A shell mode (a stretched connected row, or a vertical expand group) fills the shell's cross axis. */
  shell: boolean
  leadingSpace: number
  trailingSpace: number
  minSegmentWidth: number
  /** `container.color`; null paints no background. */
  background: string | null
  /** The outlined stroke; null means the fill is the container. */
  outline: string | null
  /** The properties this frame transitions (the standard press adds `width`). */
  transitionProperty: string
  /** `pressed.item.width.motion.spring`. */
  spring: SpringSpec
  /** The theme's `standard` curve. */
  standard: ButtonGroupEasing
}

/** The chrome box a segment and the overflow trigger share, so the two cannot drift. */
export function buttonGroupChrome(input: ButtonGroupChromeInput): ViewStyle {
  return {
    height: input.shell && input.vertical
      ? '100%'
      : input.height,
    paddingLeft: input.leadingSpace,
    paddingRight: input.trailingSpace,
    minWidth: input.minSegmentWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: input.background ?? undefined,
    ...containerOutline(input.outline),
    transitionProperty: input.transitionProperty,
    ...buttonGroupMorph(input.spring, input.standard),
    overflow: 'hidden',
  }
}
