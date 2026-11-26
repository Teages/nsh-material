/**
 * Menu's pure placement math: the panel and submenu container box, the in-place anchor
 * placement, the panel's scale origin and the outside-press catcher. Numbers in, styles
 * out.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/MenuTokens.kt
 */

import type { ViewStyle } from 'nsh'
import type { MenuAlign } from './types'

import { CONTAINER_MAX_WIDTH, CONTAINER_MIN_WIDTH, menuAnchorGap } from './geometry'

/** androidx `DropdownMenuVerticalPadding`. */
const CONTAINER_PADDING_V = 8
/** The in-place catcher's reach beyond the anchor, in points. */
const OUTSIDE_CATCHER_INSET = 64

/** The container rows: 112–280 wide, 8dp vertical content padding, a stretched column. */
function containerBox(clipped: boolean): ViewStyle {
  return {
    minWidth: CONTAINER_MIN_WIDTH,
    maxWidth: CONTAINER_MAX_WIDTH,
    paddingTop: CONTAINER_PADDING_V,
    paddingBottom: CONTAINER_PADDING_V,
    flexDirection: 'column',
    alignItems: 'stretch',
    overflow: clipped
      ? 'visible'
      : 'hidden',
  }
}

/** The panel box; a scrolling menu caps its height once the entries no longer fit. */
export function menuPanelBox(input: {
  /** True while a submenu is open: the panel must not clip it. */
  clipped: boolean
  scrollable?: boolean
  /** The resolved cap (`maxHeight`, else `menuMaxHeight(windowHeight)`), in points. */
  capHeight: number
}): ViewStyle {
  return {
    ...containerBox(input.clipped),
    ...(input.scrollable
      ? { maxHeight: input.capHeight }
      : {}),
  }
}

/** The in-place mode's placement, absolute against the caller's `relative` parent. */
export function menuPanelPlacement(
  align: MenuAlign | undefined,
  gap: number | undefined,
): ViewStyle {
  return {
    position: 'absolute',
    left: 0,
    zIndex: 20,
    ...(align === 'top'
      ? {
          bottom: '100%',
          marginBottom: menuAnchorGap(gap),
        }
      : {
          top: '100%',
          marginTop: menuAnchorGap(gap),
        }),
  }
}

/**
 * Scale about the edge that touches the anchor; the core may flip the asked-for side,
 * so the origin follows the PLACED side.
 */
export function menuPanelOrigin(
  placed: 'top' | 'bottom' | 'left' | 'right' | null,
  align: MenuAlign | undefined,
): string {
  if (placed == null) {
    return align === 'top'
      ? 'bottom'
      : 'top'
  }
  return placed === 'top'
    ? 'bottom'
    : 'top'
}

/** A submenu panel: the same container box at the row's trailing edge, above the parent panel. */
export function menuSubmenuBox(clipped: boolean): ViewStyle {
  return {
    position: 'absolute',
    left: '100%',
    top: 0,
    zIndex: 30,
    ...containerBox(clipped),
  }
}

/** The in-place mode's outside-press catcher: an invisible press host 64pt beyond the anchor. */
export function menuOutsideCatcherBox(): ViewStyle {
  return {
    position: 'absolute',
    left: -OUTSIDE_CATCHER_INSET,
    top: -OUTSIDE_CATCHER_INSET,
    right: -OUTSIDE_CATCHER_INSET,
    bottom: -OUTSIDE_CATCHER_INSET,
    zIndex: 10,
  }
}
