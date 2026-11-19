/**
 * The bottom sheet's resolvers over its component tokens: the card surface (fill, top corners,
 * elevation), the 32×4 handle pill and its focus ring, the scrim fill and the handle's block.
 *
 * References:
 * - .agents/skills/material-design/references/components/bottom-sheets/
 *   {specs,guidelines,accessibility,overview}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {ModalBottomSheet,BottomSheet,SheetDefaults}.kt, tokens/{SheetBottom,Scrim}Tokens.kt
 */

import type { ViewStyle } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme, ElevationRow } from '../../foundation/token/material-theme'
import type { SheetBottomTokenContract } from './tokens'

import { withAlpha } from '../../foundation/style'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { SHEET_HANDLE_PADDING_V, SHEET_MAX_WIDTH } from './layout'
import { sheetFocusIndicator } from './tokens'

/** specs.md “Enabled › Focus indicator”: secondary, 3dp thick, 2dp outside (the sys rows are null). */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = 2

/** The card's fill, its two top corners (extra-large, 28dp) and the variant's elevation shadow. */
export function sheetContainerSurface(
  md: BaseTheme,
  tokens: ComponentTokenTree<SheetBottomTokenContract>,
  elevation: ElevationRow,
): ViewStyle {
  const r = cornerRadiusFrom(md, tokens.docked.container.shape(), SHEET_MAX_WIDTH)
  return {
    backgroundColor: tokens.docked.container.color(),
    borderTopLeftRadius: r,
    borderTopRightRadius: r,
    ...(elevation.boxShadow === null
      ? {}
      : { boxShadow: elevation.boxShadow }),
  }
}

/** The 32×4 pill: full-alpha `on-surface-variant`, rounded by the full-shape clamp over its height. */
export function sheetDragHandlePill(
  md: BaseTheme,
  tokens: ComponentTokenTree<SheetBottomTokenContract>,
): ViewStyle {
  return {
    width: tokens.docked.dragHandle.width(),
    height: tokens.docked.dragHandle.height(),
    borderRadius: cornerRadiusFrom(md, 'full', tokens.docked.dragHandle.height()),
    backgroundColor: tokens.docked.dragHandle.color(),
  }
}

/** The handle's focus ring: the published `focus.indicator.*` rows, else the spec's 3dp/2dp ring. */
export function sheetDragHandleFocusStyle(
  tokens: Parameters<typeof sheetFocusIndicator>[0],
): ViewStyle {
  const published = sheetFocusIndicator(tokens)
  if (published.outlineWidth != null)
    return published
  return {
    outlineWidth: FOCUS_RING_THICKNESS,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: FOCUS_RING_OFFSET,
    outlineStyle: 'solid',
  }
}

/** The handle's full block: the 32×4 pill inside its 22/22 wrapper (the dock's top row). */
export function sheetDragHandleBlock(
  tokens: ComponentTokenTree<SheetBottomTokenContract>,
): number {
  return tokens.docked.dragHandle.height() + SHEET_HANDLE_PADDING_V * 2
}

/** The scrim's fill: `md.sys.color.scrim` at the set's 0.32 (androidx ScrimDefaults). */
export function sheetScrimFill(
  tokens: ComponentTokenTree<SheetBottomTokenContract>,
): string {
  return withAlpha(tokens.scrim.color(), tokens.scrim.opacity())
}
