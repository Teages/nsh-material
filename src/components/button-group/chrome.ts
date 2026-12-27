/**
 * Button Group's pure chrome placement: the box a segment and the overflow trigger share (height,
 * padding, width, outline, background), the press spring's transition, the layout animation a press
 * runs and the 48dp target lift.
 *
 * References:
 * - .agents/skills/material-design/references/components/button-groups/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-design/references/components/segmented-buttons/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/ButtonGroup.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {ButtonGroupSmall,ConnectedButtonGroupSmall,OutlinedSegmentedButton}Tokens.kt
 */

import type { LayoutAnimationAnimation, ViewStyle } from 'nsh'
import type { SpringSpec } from '../../foundation/token/keys'
import { noTransitionWhenReduced } from '../../foundation/motion'
import { hitSlopForTarget, springTransition } from '../../foundation/style'
import { springConfigOf } from '../../foundation/token/read'
import { containerOutline } from './layout'

/** The theme's easing curve, as the transition props take it. */
type ButtonGroupEasing = NonNullable<ViewStyle['transitionTimingFunction']>

/** The chrome's transition: the press spring on the theme's standard curve, landed at once under reduced motion. */
export function buttonGroupMorph(spring: SpringSpec, standard: ButtonGroupEasing) {
  return {
    ...springTransition(spring, standard),
    ...noTransitionWhenReduced(),
  }
}

/**
 * The one transition the press and the release animate the frames with: the
 * pressed item's width spring (`pressed.item.width.motion.spring`) on its own
 * physics, scoped to the group's root so only the frames the squeeze moves run.
 */
export function buttonGroupPressLayout(spring: SpringSpec): LayoutAnimationAnimation {
  return {
    type: 'spring',
    ...springConfigOf(spring),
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
  /** A shell mode (the stretched connected row) fills the shell's cross axis. */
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

/** The stretched horizontal row: its segments share the group's width. */
export function buttonGroupStretchedRow(shell: boolean, vertical: boolean): boolean {
  return shell && !vertical
}

/**
 * The held segment's size along the group's MAIN axis: a height in a column, a
 * width in a row. Nothing at rest, so the chrome's own height stands.
 */
export function buttonGroupPressSize(vertical: boolean, size: number | undefined): ViewStyle {
  if (size === undefined)
    return {}
  return vertical
    ? { height: size }
    : { width: size }
}

/** The chrome box a segment and the overflow trigger share, so the two cannot drift. */
export function buttonGroupChrome(input: ButtonGroupChromeInput): ViewStyle {
  const stretched = buttonGroupStretchedRow(input.shell, input.vertical)
  return {
    height: input.height,
    paddingLeft: stretched
      ? undefined
      : input.leadingSpace,
    paddingRight: stretched
      ? undefined
      : input.trailingSpace,
    minWidth: input.minSegmentWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: input.background ?? undefined,
    ...containerOutline(input.outline),
    transitionProperty: input.transitionProperty,
    ...buttonGroupMorph(input.spring, input.standard),
    // NOTE: no `overflow: hidden` here — a host that clips cuts its own web
    // `hitSlop`; the ink and content draw in clipped inner faces instead.
  }
}

/**
 * The ink overlay's clip: fills the press host and is cut to its current corner mask. The host
 * itself must not clip, or a web `hitSlop` (a child of the view on that backend) is cut with it.
 */
export function buttonGroupInkClip(input: {
  corners: ViewStyle
  spring: SpringSpec
  standard: ButtonGroupEasing
}): ViewStyle {
  return {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    pointerEvents: 'none',
    overflow: 'hidden',
    transitionProperty: 'borderRadius',
    ...buttonGroupMorph(input.spring, input.standard),
    ...input.corners,
  }
}

/** The clipped face inside a segment: the stretched content stays inside its rounded frame. */
export function buttonGroupFace(input: {
  corners: ViewStyle
  spring: SpringSpec
  standard: ButtonGroupEasing
}): ViewStyle {
  return {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    transitionProperty: 'borderRadius',
    ...buttonGroupMorph(input.spring, input.standard),
    ...input.corners,
  }
}

/** Everything the content row of a segment, or of the overflow trigger, takes. */
export interface ButtonGroupContentRowInput {
  leadingSpace: number
  trailingSpace: number
  /** `iconLabelSpace`: the space between the icon slot and the label. */
  gap: number
  /** The stretched horizontal row, which pads this row instead of the box. */
  stretched: boolean
}

/**
 * The row the content rides inside the press host.
 *
 * NOTE: the stretched horizontal row pads HERE, not on the box — a border-box
 * node cannot be narrower than its own padding, so a share below the padding
 * sum made the segment overflow its shell and paint over its neighbour.
 */
export function buttonGroupContentRow(input: ButtonGroupContentRowInput): ViewStyle {
  return {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: input.gap,
    flexShrink: 0,
    paddingLeft: input.stretched
      ? input.leadingSpace
      : undefined,
    paddingRight: input.stretched
      ? input.trailingSpace
      : undefined,
  }
}
