/**
 * The Split Button's pure placement math: a segment's four-corner radii, the grown web press host
 * and the two faces' boxes. Numbers in, style objects out.
 *
 * References:
 * - .agents/skills/material-design/references/components/split-button/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SplitButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   SplitButton{XSmall,Small,Medium,Large,XLarge}Tokens.kt
 */

import type { ViewStyle } from 'nsh'
import type { AnimatedColor } from '../../foundation/token/component-tokens'

/** androidx LeadingButtonMinWidth; the hub publishes no icon-only width row. */
const ICON_ONLY_MIN_WIDTH = 48

/**
 * The attached menu's distance from the trailing button (guidelines: 4dp; Menu's
 * own gap is 8).
 */
export const SPLIT_BUTTON_MENU_GAP = 4

/**
 * The four-corner radii of one segment: logical radii, so the silhouette mirrors
 * with the row under a right-to-left layout (guidelines).
 */
export function segmentRadii(side: 'leading' | 'trailing', outer: number, inner: number): ViewStyle {
  return side === 'leading'
    ? {
        borderTopStartRadius: outer,
        borderBottomStartRadius: outer,
        borderTopEndRadius: inner,
        borderBottomEndRadius: inner,
      }
    : {
        borderTopEndRadius: outer,
        borderBottomEndRadius: outer,
        borderTopStartRadius: inner,
        borderBottomStartRadius: inner,
      }
}

/**
 * The web press host when the visual segment is under the 48dp target: the same
 * outset `hitSlopForTarget` would add, as box growth plus a pull-back margin.
 */
export function webTargetBox(height: number, outset: number, width?: number): ViewStyle {
  return {
    height: height + outset * 2,
    ...(width === undefined
      ? {}
      : { width: width + outset * 2 }),
    marginTop: -outset,
    marginRight: -outset,
    marginBottom: -outset,
    marginLeft: -outset,
    paddingTop: outset,
    paddingRight: outset,
    paddingBottom: outset,
    paddingLeft: outset,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  }
}

/** Everything both segment faces take from the model's reads. */
export interface SplitButtonFaceInput {
  /** `container.height` of the size set. */
  height: number
  /** `container.color` (nulled: the outlined face paints no background). */
  background: string | undefined
  /** The outlined variant's stroke colour; null draws no border. */
  outline: AnimatedColor | null
  /** `outlined.outline.width` — the stroke painted only when `outline` is set. */
  outlineWidth: number
  /** `container.elevation.boxShadow`. */
  shadow: string | undefined
  /** The properties this frame transitions. */
  transitionProperty: string
  /** The spring/curve fragment (`springTransition` + `noTransitionWhenReduced`). */
  transition: ViewStyle
  /** The web face inside a grown press host: the host takes the pointer. */
  blocked: boolean
}

/** The chrome both faces share, so the halves' borders, elevation and morph cannot drift. */
function segmentFace(input: SplitButtonFaceInput): ViewStyle {
  return {
    height: input.height,
    overflow: 'hidden' as const,
    backgroundColor: input.background,
    borderWidth: input.outline
      ? input.outlineWidth
      : 0,
    borderColor: input.outline ?? undefined,
    boxShadow: input.shadow,
    transitionProperty: input.transitionProperty,
    ...input.transition,
    ...(input.blocked
      ? { pointerEvents: 'none' as const }
      : {}),
  }
}

/** The leading action's face: the action row (paddings, icon gap) inside the shared chrome. */
export interface SplitButtonActionFaceInput extends SplitButtonFaceInput {
  /** `leading.button.leading-space`. */
  leadingSpace: number
  /** `leading.button.trailing-space`. */
  trailingSpace: number
  /** `button.<size>.icon-label-space`. */
  iconLabelSpace: number
  /** No label: the content centers at the androidx leading min width. */
  iconOnly: boolean
}

export function splitButtonActionFace(input: SplitButtonActionFaceInput): ViewStyle {
  return {
    ...segmentFace(input),
    paddingLeft: input.leadingSpace,
    paddingRight: input.trailingSpace,
    columnGap: input.iconLabelSpace,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    // Icon-only: center the content at the androidx leading min width.
    ...(input.iconOnly
      ? { justifyContent: 'center' as const, minWidth: ICON_ONLY_MIN_WIDTH }
      : {}),
  }
}

/** The trailing menu toggle's face: the fixed-width centered column inside the shared chrome. */
export interface SplitButtonMenuFaceInput extends SplitButtonFaceInput {
  /** The toggle's fixed width (`leading-space + icon.size + trailing-space`). */
  width: number
}

export function splitButtonMenuFace(input: SplitButtonMenuFaceInput): ViewStyle {
  return {
    ...segmentFace(input),
    width: input.width,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  }
}
