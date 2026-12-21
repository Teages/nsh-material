/**
 * The navigation drawer's pure placement math: the header/headline/footer and destination-column
 * boxes, the section-label row, the destination and its content row, and the content-facing corner
 * split. Numbers in, style objects out.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-drawer/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/NavigationDrawer.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   NavigationDrawerTokens.kt
 */

import type { ViewStyle } from 'nsh'

const HEADLINE_BOTTOM_SPACE = 8
/** 28dp hub padding − the 12dp indicator inset (androidx's Row spacers agree). */
const ITEM_CONTENT_LEADING = 16
const ITEM_CONTENT_TRAILING = 16
const ITEM_ICON_LABEL_SPACE = 12

/** NOTE: section-label rows carry no token row; this padding is an engineering constant. */
const SECTION_LABEL_PAD = 12

/** androidx `MinimumDrawerWidth` (NavigationDrawer.kt): the floor under the sheet's width. */
export const NAVIGATION_DRAWER_MIN_WIDTH = 240

/** The drawer width clamped to androidx's 240dp floor and the token row's maximum (360dp). */
export function navigationDrawerWidth(requested: number, maximum: number): number {
  const ceiling = Math.max(maximum, NAVIGATION_DRAWER_MIN_WIDTH)
  return Math.min(Math.max(requested, NAVIGATION_DRAWER_MIN_WIDTH), ceiling)
}

/**
 * The drawer container's box: the clamped width, never wider than its host (`maxWidth: '100%'`)
 * and floored at 240dp — androidx's `sizeIn(minWidth = 240.dp, maxWidth = 360.dp)`.
 */
export function navigationDrawerContainerBox(width: number): ViewStyle {
  return {
    width,
    minWidth: NAVIGATION_DRAWER_MIN_WIDTH,
    maxWidth: '100%',
  }
}

/** The caller's `header` slot: 16dp sides, 16dp above, 8dp to the headline. */
export function navigationDrawerHeaderBox(): ViewStyle {
  return {
    paddingLeft: 16,
    paddingRight: 16,
    paddingTop: 16,
    paddingBottom: 8,
  }
}

/** The hub headline row: the item inset plus the headline's own bottom space. */
export function navigationDrawerHeadlineBox(inset: number): ViewStyle {
  return {
    paddingLeft: ITEM_CONTENT_LEADING + inset,
    paddingRight: ITEM_CONTENT_TRAILING + inset,
    paddingBottom: HEADLINE_BOTTOM_SPACE,
  }
}

/** The destination column: the item inset on both sides, stretched to the scroll width. */
export function navigationDrawerDestinationColumnBox(inset: number): ViewStyle {
  return {
    alignSelf: 'stretch',
    flexDirection: 'column',
    alignItems: 'stretch',
    paddingLeft: inset,
    paddingRight: inset,
  }
}

/** A section-label row (no token rows exist; 12dp engineering padding). */
export function navigationDrawerSectionLabelBox(): ViewStyle {
  return {
    alignSelf: 'stretch',
    paddingLeft: ITEM_CONTENT_LEADING,
    paddingRight: ITEM_CONTENT_TRAILING,
    paddingTop: SECTION_LABEL_PAD,
    paddingBottom: SECTION_LABEL_PAD,
  }
}

/** The caller's `footer` slot: 16dp sides, 8dp above, 16dp below. */
export function navigationDrawerFooterBox(): ViewStyle {
  return {
    paddingLeft: 16,
    paddingRight: 16,
    paddingTop: 8,
    paddingBottom: 16,
  }
}

/** One destination row: the full-width target, its pill height and corner, the row gap. */
export function navigationDrawerDestinationBox(input: {
  minHeight: number
  radius: number
}): ViewStyle {
  return {
    width: '100%',
    // The item row IS the pill: the height row is its minHeight.
    minHeight: input.minHeight,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: ITEM_ICON_LABEL_SPACE,
    paddingLeft: ITEM_CONTENT_LEADING,
    paddingRight: ITEM_CONTENT_TRAILING,
    borderRadius: input.radius,
    overflow: 'hidden',
  }
}

/** The content row inside a destination: icon, label and badge, one 12dp gap. */
export function navigationDrawerDestinationContentBox(): ViewStyle {
  return {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: ITEM_ICON_LABEL_SPACE,
    flexShrink: 1,
  }
}

/**
 * The content-facing corners (the engine whitelists no `topLeft`-style key). LTR
 * assumed — RTL mirroring is a framework gap.
 */
export function navigationDrawerEndShape(radius: number): ViewStyle {
  return { borderTopRightRadius: radius, borderBottomRightRadius: radius }
}
