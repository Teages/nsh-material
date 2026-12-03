/**
 * Snackbar's placement: the pill's frame and its container style builder, the action and close
 * targets, the keyboard focus ring and the message's text box. Rows in, style objects out.
 *
 * References:
 * - .agents/skills/material-design/references/components/snackbar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Snackbar.kt,SnackbarHost.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/SnackbarTokens.kt
 */

import type { TextStyle, ViewStyle } from 'nsh'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { SnackbarColors } from './data'
import type { SnackbarTokenContract } from './tokens'
import { shadowWithColor } from '../../foundation/style'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { SNACKBAR_EDGE_MARGIN, SNACKBAR_MAX_WIDTH } from './placement'

// Vertical inset lives on the supporting text (AndroidX pads the text, not the
// action), so a 48dp action fits the single-line row: (48 − 20) / 2 = 14.
export const PADDING_H = 16
export const PADDING_V = 14
/** No gap row is published; this is an engineering value. */
export const CONTENT_GAP = 8

/**
 * NOTE: the hub publishes no action box. The border box is the 48dp target on
 * every platform: `hitSlop` would neither move the layout nor the pointer's
 * state layer (it fills the border box), and it would not survive here either —
 * these targets clip their own ink, and a view's own clip cuts its web slop
 * with it.
 */
const ACTION_PADDING_H = 12
const TOUCH_TARGET = 48
/** Guidelines: at most two lines, which selects the two-line height row. */
const SUPPORTING_MAX_LINES = 2

/** The pill frame minus background; `twoLines` selects the two-line height row. */
function pillFrame(
  md: BaseTheme,
  tokens: ComponentTokenTree<SnackbarTokenContract>,
  twoLines: boolean,
): ViewStyle {
  const minHeight = twoLines
    ? tokens.withTwoLines.container.height()
    : tokens.withSingleLine.container.height()
  const elevation = tokens.container.elevation()
  const boxShadow = shadowWithColor(elevation.boxShadow, tokens.container.shadowColor())
  return {
    minHeight,
    paddingLeft: PADDING_H,
    paddingRight: PADDING_H,
    borderRadius: cornerRadiusFrom(md, tokens.container.shape(), minHeight),
    ...(boxShadow === null
      ? {}
      : { boxShadow }),
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: CONTENT_GAP,
  }
}

/** The pill container style: static frame + reactive background (call inside JSX). */
export function snackbarContainerStyle(
  md: BaseTheme,
  tokens: ComponentTokenTree<SnackbarTokenContract>,
  colors: () => SnackbarColors,
  twoLines = false,
): ViewStyle {
  return {
    ...pillFrame(md, tokens, twoLines),
    backgroundColor: colors().container,
  }
}

/** The action's border box: the 48dp target the pointer's state layer fills. */
export function snackbarActionTarget(): ViewStyle {
  return {
    minWidth: TOUCH_TARGET,
    minHeight: TOUCH_TARGET,
    paddingLeft: ACTION_PADDING_H,
    paddingRight: ACTION_PADDING_H,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: TOUCH_TARGET / 2,
  }
}

/** The close affordance's 48dp box around the 24dp glyph. */
export function snackbarIconTarget(): ViewStyle {
  return {
    width: TOUCH_TARGET,
    height: TOUCH_TARGET,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: TOUCH_TARGET / 2,
  }
}

/** NOTE: no snackbar `focus.indicator` row exists; the ring reads the sys rows. */
export function snackbarFocusRing(md: BaseTheme): ViewStyle {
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

/** The message's text box: the vertical inset, the two-line clamp and the width rule. */
export function snackbarMessageStyle(input: {
  color: AnimatedColor
  /** The new-line branch stacks the message above the action row. */
  stacked: boolean
  /** Compact lane: the message grows to a full-width bar; wider lanes hug the text. */
  fill: boolean
}): TextStyle {
  return {
    color: input.color,
    paddingTop: PADDING_V,
    paddingBottom: PADDING_V,
    flexShrink: 1,
    numberOfLines: SUPPORTING_MAX_LINES,
    // A hugging bar keeps the text's width; the new-line column keeps its height.
    ...(input.stacked
      ? {}
      : input.fill
        ? { flexGrow: 1, flexBasis: 0 }
        : { flexGrow: 0 }),
  }
}

/** The pill's anchoring box: the fixed inset from the parent's edges, aligned by the lane rule. */
export function snackbarPillRootStyle(fill: boolean): ViewStyle {
  return {
    position: 'absolute',
    bottom: SNACKBAR_EDGE_MARGIN,
    left: SNACKBAR_EDGE_MARGIN,
    right: SNACKBAR_EDGE_MARGIN,
    zIndex: 50,
    flexDirection: 'column',
    alignItems: fill
      ? 'stretch'
      : 'flex-start',
  }
}

/** The bar's own box: the ContainerMaxWidth cap and the fill/hug width rule. */
export function snackbarPillBoxStyle(fill: boolean): ViewStyle {
  return {
    maxWidth: SNACKBAR_MAX_WIDTH,
    flexShrink: 1,
    alignSelf: fill
      ? 'stretch'
      : 'flex-start',
    width: fill
      ? '100%'
      : 'fit-content',
  }
}

/** The custom-content wrapper: the same vertical inset the default message carries. */
export function snackbarCustomContentStyle(): ViewStyle {
  return {
    flexGrow: 1,
    flexShrink: 1,
    paddingTop: PADDING_V,
    paddingBottom: PADDING_V,
    justifyContent: 'center',
  }
}
