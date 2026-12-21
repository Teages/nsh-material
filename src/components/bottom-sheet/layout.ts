/**
 * The bottom sheet's measurements and its static boxes: the card frame for each variant, the
 * content insets, the body scroll box and the handle's wrapper. Numbers in, styles out.
 *
 * References:
 * - .agents/skills/material-design/references/components/bottom-sheets/
 *   {specs,guidelines,accessibility,overview}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ModalBottomSheet,BottomSheet,SheetDefaults}.kt
 */

import type { ViewStyle } from 'nsh'

/** The minimum park, in points below the bottom edge (before the card has measured itself). */
export const SHEET_MIN_PARK = 400

/** The hub's measurements table: full width up to 640dp. */
export const SHEET_MAX_WIDTH = 640
/** House cap: the hub caps the INITIAL position only; no detent machinery. A caller's `maxHeight` replaces it. */
export const SHEET_MAX_HEIGHT = '80%'
/** The house cap as a fraction of the window, for frames with no definite parent height. */
export const SHEET_MAX_HEIGHT_FRACTION = 0.8
/** House continuity: the legacy 16dp content inset (androidx pads nothing). */
const CONTENT_PADDING_H = 16
/** The measurements row: 22dp above and below the 32×4 handle. */
export const SHEET_HANDLE_PADDING_V = 22

/** The card's two content insets (both variants pad the same 16dp). */
export function sheetContentInsets(): ViewStyle {
  return {
    paddingLeft: CONTENT_PADDING_H,
    paddingRight: CONTENT_PADDING_H,
  }
}

/** The modal scrim's box: an absolute fill behind the card. */
export function sheetScrimBox(): ViewStyle {
  return {
    position: 'absolute',
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
  }
}

/** The drag handle's wrapper: the 32×48 press host, centered, around the pill's 22/22 row. */
export function sheetDragHandleBox(): ViewStyle {
  return {
    alignSelf: 'center',
    paddingTop: SHEET_HANDLE_PADDING_V,
    paddingBottom: SHEET_HANDLE_PADDING_V,
  }
}

/** The house cap in points for an inline dock (a percentage would resolve against its own box). */
export function sheetDockMaxHeight(windowHeight: number): number {
  return Math.round(windowHeight * SHEET_MAX_HEIGHT_FRACTION)
}

/** The standard dock's frame: full width up to 640dp, centered; a `height` makes it an anchored frame. */
export function sheetDockBox(height?: number, maxHeight?: number): ViewStyle {
  const box: ViewStyle = {
    flexDirection: 'column',
    width: '100%',
    maxWidth: SHEET_MAX_WIDTH,
    alignSelf: 'center',
  }
  if (height === undefined)
    return box
  return {
    ...box,
    // Both anchors are an explicit height, so the frame changes in the same turn.
    height,
    ...(maxHeight === undefined
      ? {}
      : { maxHeight }),
    overflow: 'hidden',
  }
}

/**
 * The modal card's frame: a bottom-anchored, full-width card capped at `maxHeight` (the house
 * cap when omitted); the surface adds the transforms.
 */
export function sheetModalCardBox(maxHeight: number | `${number}%` = SHEET_MAX_HEIGHT): ViewStyle {
  return {
    flexDirection: 'column',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    width: '100%',
    maxWidth: SHEET_MAX_WIDTH,
    marginLeft: 'auto',
    marginRight: 'auto',
    maxHeight,
    transformOrigin: 'top',
  }
}

/** The card's inner column: the sentinels, the handle, the pinned slots and the scrolling body, counter-scaled together. */
export function sheetModalContentBox(): ViewStyle {
  return {
    flexDirection: 'column',
    flexGrow: 1,
    flexShrink: 1,
    transformOrigin: 'top',
  }
}

/** A pinned slot (the `header`, the `footer`): it keeps its height inside a capped or anchored card — the body is what gives. */
export function sheetPinnedBox(): ViewStyle {
  return {
    flexShrink: 0,
  }
}

/** The body's scroll box inside the card (the handle and the pinned slots around it stay put). */
export function sheetBodyBox(): ViewStyle {
  return {
    flexGrow: 1,
    flexShrink: 1,
  }
}
