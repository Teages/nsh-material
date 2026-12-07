/**
 * The Split Button's pure placement math: a segment's four-corner radii, the clipped layer the ink
 * draws in and the two faces' boxes. Numbers in, style objects out.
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
import type { BaseTheme } from '../../foundation/token/material-theme'

/** androidx LeadingButtonMinWidth; the hub publishes no icon-only width row. */
const ICON_ONLY_MIN_WIDTH = 48

/**
 * The attached menu's distance from the trailing button (guidelines: 4dp; Menu's
 * own gap is 8).
 */
export const SPLIT_BUTTON_MENU_GAP = 4

/**
 * The keyboard focus ring of one segment, drawn outward around its own face.
 *
 * NOTE: no split-button `focus.indicator` row exists; the ring reads the sys rows.
 */
export function splitButtonFocusRing(md: BaseTheme): ViewStyle {
  const thickness = md.sys.state.focusIndicator.thickness()
  const offset = md.sys.state.focusIndicator.outerOffset()
  if (thickness === null || offset === null)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: md.sys.color.secondary(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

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
}

/**
 * The chrome both face hosts share, so the halves' borders, elevation and morph cannot drift. No
 * clip here: the press host must not cut its own web `hitSlop` (the ink draws in `segmentClip`).
 */
function segmentFace(input: SplitButtonFaceInput): ViewStyle {
  return {
    height: input.height,
    backgroundColor: input.background,
    borderWidth: input.outline
      ? input.outlineWidth
      : 0,
    borderColor: input.outline ?? undefined,
    boxShadow: input.shadow,
    transitionProperty: input.transitionProperty,
    ...input.transition,
  }
}

/**
 * The layer the pressed ink draws in: an overlay over the host's box, clipped to the segment's
 * silhouette. It takes no pointer, so the pressed view is the host itself (the attached menu's
 * anchor) and a press in the `hitSlop` ring still counts as inside it.
 */
export function segmentClip(input: {
  /** The four-corner radii the clip follows (the same face's state radii). */
  radii: ViewStyle
  /** The properties this frame transitions (the corner morph). */
  transitionProperty: string
  /** The spring/curve fragment. */
  transition: ViewStyle
}): ViewStyle {
  return {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    ...input.radii,
    transitionProperty: input.transitionProperty,
    ...input.transition,
    overflow: 'hidden',
    pointerEvents: 'none',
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
