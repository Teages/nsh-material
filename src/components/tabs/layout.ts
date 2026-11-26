/**
 * Tabs' pure placement math: the tablist row, the tab cell, the label box, the two indicator bars,
 * the custom indicator layer and the icon/badge/spacer boxes. Numbers in, style objects out.
 *
 * References:
 * - .agents/skills/material-design/references/components/tabs/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tab,TabRow}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Primary,Secondary}NavigationTabTokens.kt
 */

import type { AnimatedValue, TextStyle, ViewStyle } from 'nsh'
import type { AnimatedColor } from '../../foundation/token/component-tokens'
import type { TabsVariant } from './types'
import { INDICATOR_INSET } from './geometry'

export const TAB_PADDING_H = 16
/** No hub row exists for the stacked icon→label gap (androidx uses baseline math). */
export const STACKED_ICON_LABEL_SPACE = 4
export const INLINE_ICON_LABEL_SPACE = 8
/** androidx `TabRowDefaults.ScrollableTabRowMinTabWidth`. */
export const SCROLLABLE_MIN_TAB_WIDTH = 90
/** The scrollable row's leading edge offset (hub guidelines; androidx agrees). */
export const SCROLLABLE_EDGE_PADDING = 52
export const BADGE_INLINE_GAP = 4

/** The fixed row's tab-group alignment; a scrollable row ignores it. */
export function tabsJustify(input: {
  scrollable: boolean
  align: 'start' | 'center'
}): ViewStyle['justifyContent'] {
  if (input.scrollable)
    return undefined
  return input.align === 'center'
    ? 'center'
    : 'flex-start'
}

/** The tablist's own box: the row direction, the tab-group alignment and the token row height. */
export function tabsRowStyle(input: {
  justify: ViewStyle['justifyContent']
  height: number
}): ViewStyle {
  return {
    flexDirection: 'row',
    justifyContent: input.justify,
    height: input.height,
  }
}

/** The tablist's container rows: the set's fill, corner and elevation-row shadow. */
export function tabsContainerStyle(input: {
  color: string
  radius: number
  shadow: string | undefined
}): ViewStyle {
  return {
    backgroundColor: input.color,
    borderRadius: input.radius,
    boxShadow: input.shadow,
  }
}

/** One tab cell's frame: the fixed/scrollable width rule and the leading or stacked composition. */
export function tabsCellStyle(input: {
  scrollable: boolean
  /** The fixed row's shared tab width; 0 until the row is measured. */
  fixedWidth: number
  leading: boolean
}): ViewStyle {
  const { scrollable, fixedWidth, leading } = input
  return {
    // Fixed rows share the measured widest width; scrollable tabs shrink-wrap at 90dp.
    ...(scrollable
      ? { flexShrink: 0, minWidth: SCROLLABLE_MIN_TAB_WIDTH }
      : {
          flexGrow: 0,
          flexShrink: 0,
          width: fixedWidth > 0
            ? fixedWidth
            : undefined,
        }),
    flexDirection: leading
      ? 'row'
      : 'column',
    alignItems: 'center',
    justifyContent: 'center',
    rowGap: leading
      ? 0
      : STACKED_ICON_LABEL_SPACE,
    // LeadingIconTab pads the whole row; stacked tabs pad the label.
    paddingLeft: leading
      ? TAB_PADDING_H
      : 0,
    paddingRight: leading
      ? TAB_PADDING_H
      : 0,
    // The cell clips its own pressed ink (the ripple contract).
    overflow: 'hidden',
  }
}

/** The label's own box: its color, one ellipsized row, and the stacked composition's padding. */
export function tabsLabelBox(input: {
  color: string
  /** Stacked tabs pad the label itself; a leading tab pads the whole row. */
  padded: boolean
}): TextStyle {
  const { color, padded } = input
  return {
    color,
    // One row with an ellipsis when the fixed cell is narrower than the label.
    maxWidth: '100%',
    flexShrink: 1,
    numberOfLines: 1,
    textOverflow: 'ellipsis',
    ...(padded
      ? {
          paddingLeft: TAB_PADDING_H,
          paddingRight: TAB_PADDING_H,
        }
      : {}),
  }
}

/** The inline fallback bar inside the ACTIVE tab (before the row's first layout pass). */
export function inlineIndicatorBox(input: {
  variant: TabsVariant
  height: number
  radius: number
  color: AnimatedColor
}): ViewStyle {
  const { variant, height, radius, color } = input
  return {
    pointerEvents: 'none',
    position: 'absolute',
    bottom: 0,
    left: variant === 'secondary'
      ? 0
      : INDICATOR_INSET,
    right: variant === 'secondary'
      ? 0
      : INDICATOR_INSET,
    height,
    backgroundColor: color,
    ...(variant === 'primary'
      ? {
          borderTopLeftRadius: radius,
          borderTopRightRadius: radius,
        }
      : {}),
  }
}

/** The ONE sliding bar: position and width share one spatial spring around the leading edge. */
export function rowIndicatorBox(input: {
  variant: TabsVariant
  /** The bar's layout width (the first measured length — width is not animatable). */
  width: number
  height: number
  radius: number
  color: AnimatedColor
  translateX: AnimatedValue
  scaleX: AnimatedValue
}): ViewStyle {
  const { variant, width, height, radius, color, translateX, scaleX } = input
  return {
    pointerEvents: 'none',
    position: 'absolute',
    bottom: 0,
    left: 0,
    width,
    height,
    backgroundColor: color,
    ...(variant === 'primary'
      ? {
          borderTopLeftRadius: radius,
          borderTopRightRadius: radius,
        }
      : {}),
    // scaleX is listed after translateX so it applies first around the leading edge.
    transformOrigin: 'left center',
    transform: [
      { translateX },
      { scaleX },
    ],
  }
}

/** The closing divider: the row's full-width bottom edge (the bar paints on top of it). */
export function rowDividerBox(): ViewStyle {
  return {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  }
}

/** The custom indicator's layer: an absolute fill of the tablist (the caller positions itself). */
export function indicatorLayerBox(): ViewStyle {
  return {
    pointerEvents: 'none',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  }
}

/** The stacked icon's square, which the badge pins to (`BadgeSlot` anchors on it). */
export function iconFrameBox(size: number): ViewStyle {
  return {
    position: 'relative',
    width: size,
    height: size,
    alignItems: 'center',
    justifyContent: 'center',
  }
}

/** The inline badge's wrapper: it rides after the label and never takes a press. */
export function badgeInlineBox(): ViewStyle {
  return {
    pointerEvents: 'none',
    marginLeft: BADGE_INLINE_GAP,
  }
}

/** The leading composition's icon→label spacer (an explicit gap, not a text inset). */
export function inlineIconSpacer(): ViewStyle {
  return {
    width: INLINE_ICON_LABEL_SPACE,
    flexShrink: 0,
  }
}

/** The scrollable row's leading edge spacer, inside the scroll content. */
export function scrollEdgeSpacer(): ViewStyle {
  return {
    width: SCROLLABLE_EDGE_PADDING,
    flexShrink: 0,
  }
}
