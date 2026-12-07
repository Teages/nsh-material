/**
 * The docked toolbar's pure placement math: the 48dp cell and its trailing margin, the row wrappers,
 * the hover ink layer, the attached FAB's gap and the flexbox main-axis resolver. Numbers in, style
 * objects out.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AppBar.kt
 *   (FlexibleBottomAppBar, BottomAppBarDefaults)
 */

import type { ViewStyle } from 'nsh'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { DockedToolbarArrangement } from './types'

/** The run's action cell: one 48dp square. */
export const ITEM_CELL = 48

/** NOTE: no toolbar `focus.indicator` row exists; the ring reads the sys rows. */
export function toolbarFocusRing(md: BaseTheme): ViewStyle {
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

/** The icon inside a cell: 24dp. */
export const ITEM_ICON_SIZE = 24

/** The flexbox main-axis resolver behind `arrangement`. */
export function dockedToolbarJustifyContent(
  arrangement: DockedToolbarArrangement,
): 'flex-start' | 'center' | 'flex-end' {
  if (arrangement === 'center')
    return 'center'
  if (arrangement === 'end')
    return 'flex-end'
  return 'flex-start'
}

/** The trailing space after one visible row (0 after the run's last row). */
export function dockedToolbarRowTrailingSpace(input: {
  index: number
  count: number
  overflowing: boolean
  betweenSpace: number
}): number {
  const last = input.index === input.count - 1 && !input.overflowing
  return last
    ? 0
    : input.betweenSpace
}

/** The bar's inner box: the 48dp cells centred in the token height. */
export function dockedToolbarContainerBox(input: {
  height: number
  itemCell: number
  leadingSpace: number
  trailingSpace: number
}): Pick<ViewStyle, 'paddingLeft' | 'paddingRight' | 'paddingTop' | 'paddingBottom'> {
  const vertical = (input.height - input.itemCell) / 2
  return {
    paddingLeft: input.leadingSpace,
    paddingRight: input.trailingSpace,
    paddingTop: vertical,
    paddingBottom: vertical,
  }
}

/** One standard action's resting box (the state colors land on top of it). */
export function dockedToolbarActionCell(input: {
  trailingSpace: number
  container: string
  radius: number
}): ViewStyle {
  return {
    width: ITEM_CELL,
    height: ITEM_CELL,
    minWidth: ITEM_CELL,
    marginRight: input.trailingSpace,
    minHeight: ITEM_CELL,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    backgroundColor: input.container,
    borderRadius: input.radius,
    overflow: 'hidden',
  }
}

/** The overflow trigger's resting box: the same 48dp target, round. */
export function dockedToolbarOverflowCell(container: string): ViewStyle {
  return {
    width: ITEM_CELL,
    height: ITEM_CELL,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    backgroundColor: container,
    borderRadius: ITEM_CELL / 2,
    overflow: 'hidden',
  }
}

/** The hover state layer as a child box (its own ink, so the fill's transition never eases it in). */
export function dockedToolbarHoverLayer(backgroundColor: string): ViewStyle {
  return {
    pointerEvents: 'none',
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor,
  }
}

/** A decorative divider's wrapper: the rule centred in the action cell row. */
export function dockedToolbarDividerBox(trailingSpace: number): ViewStyle {
  return {
    height: ITEM_CELL,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: trailingSpace,
  }
}

/** A caller slot's wrapper: it keeps its own size and its own Tab stops. */
export function dockedToolbarSlotBox(trailingSpace: number): ViewStyle {
  return {
    flexShrink: 0,
    justifyContent: 'center',
    marginRight: trailingSpace,
  }
}

/** The attached FAB's wrapper: off the run by the floating set's `fab.betweenSpace`. */
export function dockedToolbarFabBox(input: {
  side: 'start' | 'end'
  betweenSpace: number
}): ViewStyle {
  return {
    flexShrink: 0,
    ...(input.side === 'start'
      ? { marginRight: input.betweenSpace }
      : { marginLeft: input.betweenSpace }),
  }
}
