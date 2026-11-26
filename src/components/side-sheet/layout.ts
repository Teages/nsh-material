/**
 * The Side sheet's placement math: the header frame and its row, the glyph slots, the body insets,
 * the action row, the scrim fill and the sliding panel's frame. Numbers in, boxes out.
 *
 * References:
 * - .agents/skills/material-design/references/components/side-sheets/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Scrim.kt
 */

import type { ViewStyle } from 'nsh'

/** The hub's measurements table: 24dp sides, 16dp with an icon. */
const PADDING_H = 24
const PADDING_H_WITH_ICON = 16
/** Padding between the icon, headline and close. */
const HEADER_GAP = 12
/** Not in the measurements table. */
const BODY_PADDING_V = 12
const ACTIONS_PADDING_TOP = 16
const ACTIONS_PADDING_BOTTOM = 24
const ACTION_GAP = 8
/** The leading glyph and the close's icon: the figure's 24dp. */
export const ICON_SIZE = 24
// The 40dp button centers a 24dp glyph; the figure puts the glyph 24dp from
// the edges, so the button's margin is 16dp.
const CLOSE_BUTTON_SIZE = 40
const GLYPH_EDGE = 24
const HEADER_EDGE = GLYPH_EDGE - (CLOSE_BUTTON_SIZE - ICON_SIZE) / 2
const DIVIDER_HEIGHT = 1

/** The dock's own frame: the capped width, the token height, stretched and clipped. */
export function sideSheetDockBox(
  width: number,
  height: NonNullable<ViewStyle['height']>,
): ViewStyle {
  return {
    width,
    height,
    alignSelf: 'stretch',
    flexDirection: 'column',
    overflow: 'hidden',
  }
}

/**
 * The header frame's padding: the 16dp start pad only while a leading icon sits in the row, and
 * the 24dp glyph inset on the end. Glyph 24dp from the end: the 40dp button insets the 24dp glyph
 * by 8dp.
 */
export function sideSheetHeaderBox(hasIcon: boolean): ViewStyle {
  return {
    paddingLeft: hasIcon
      ? PADDING_H_WITH_ICON
      : PADDING_H,
    paddingRight: HEADER_EDGE,
    paddingTop: HEADER_EDGE,
  }
}

/** The header's content row: the icon slot, the headline and the close on one line. */
export function sideSheetHeaderRow(): ViewStyle {
  return {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: HEADER_GAP,
  }
}

/** The plain leading-icon slot's box: exactly the glyph, so both icon forms share a start edge. */
export function sideSheetIconSlotBox(): ViewStyle {
  return {
    width: ICON_SIZE,
    height: ICON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  }
}

/** The headline cell: fills the gap between the icon and the close, and truncates instead. */
export function sideSheetHeadlineBox(): ViewStyle {
  return { flex: 1, minWidth: 0 }
}

/** The scrolling body's insets. */
export function sideSheetBodyInsets(): ViewStyle {
  return {
    paddingLeft: PADDING_H,
    paddingRight: PADDING_H,
    paddingTop: BODY_PADDING_V,
    paddingBottom: BODY_PADDING_V,
  }
}

/** The optional rule above the action row. */
export function sideSheetDividerBox(): ViewStyle {
  return { height: DIVIDER_HEIGHT }
}

/** The action row: left-aligned buttons in array order, dismissive first. */
export function sideSheetActionsRow(): ViewStyle {
  return {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: ACTION_GAP,
    paddingLeft: PADDING_H,
    paddingRight: PADDING_H,
    paddingTop: ACTIONS_PADDING_TOP,
    paddingBottom: ACTIONS_PADDING_BOTTOM,
  }
}

/** The scrim's fill box, behind the docked sheet. */
export function sideSheetScrimBox(): ViewStyle {
  return {
    position: 'absolute',
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
  }
}

/** The panel the modal sheet slides in: docked to the trailing edge, full height. */
export function sideSheetPanelBox(): ViewStyle {
  return {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
  }
}
