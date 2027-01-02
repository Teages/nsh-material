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
import type { MenuAlign, MenuGroupPosition, MenuItemPosition } from './types'

import { CONTAINER_MAX_WIDTH, CONTAINER_MIN_WIDTH, menuAnchorGap } from './geometry'

/** androidx `DropdownMenuVerticalPadding`. */
const CONTAINER_PADDING_V = 8
/** The in-place catcher's reach beyond the anchor, in points. */
const OUTSIDE_CATCHER_INSET = 64

/** The container rows' frame: 112–280 wide, a stretched column, clipping unless told not to. */
function containerFrame(clipped: boolean, grouped = false): ViewStyle {
  return {
    minWidth: CONTAINER_MIN_WIDTH,
    maxWidth: CONTAINER_MAX_WIDTH,
    flexDirection: 'column',
    alignItems: 'stretch',
    overflow: clipped || grouped
      ? 'visible'
      : 'hidden',
  }
}

/** The 8dp above and below the entries; a grouped menu leaves its edges to its groups. */
function containerPadding(grouped = false): ViewStyle {
  return {
    paddingTop: grouped
      ? 0
      : CONTAINER_PADDING_V,
    paddingBottom: grouped
      ? 0
      : CONTAINER_PADDING_V,
  }
}

/** The container rows: 112–280 wide, 8dp vertical content padding, a stretched column. */
function containerBox(clipped: boolean, grouped = false): ViewStyle {
  return {
    ...containerFrame(clipped, grouped),
    ...containerPadding(grouped),
  }
}

/**
 * The root panel's box: the container frame, its vertical padding carried by the
 * content box instead (`menuPanelContentBox`), which thereby measures the whole panel.
 * A menu whose entries overflow caps its height and shrinks inside a smaller box (the
 * anchored Overlay is held to the same cap); one that fits has no cap, so nothing of
 * its own cuts off what it draws around its edges.
 */
export function menuPanelBox(input: {
  /** True while a submenu is open: the panel must not clip it. */
  clipped: boolean
  /** True when expressive `MenuGroup`s own the surfaces: the panel is transparent. */
  grouped?: boolean
  /** True while the entries overflow: `model.scrolling()`, not the `scrollable` prop. */
  scrollable?: boolean
  /**
   * The resolved cap (`model.capHeight()`: the Overlay's room on an anchored menu, else
   * `maxHeight` or `menuMaxHeight(windowHeight)`), in points.
   */
  capHeight: number
}): ViewStyle {
  return {
    ...containerFrame(input.clipped, input.grouped === true),
    ...(input.scrollable
      ? { maxHeight: input.capHeight, flexShrink: 1, minHeight: 0 }
      : {}),
  }
}

/**
 * The root panel's content box: the entries' column, padded 8dp above and below (a
 * grouped menu's groups sit flush). Laid out at its natural height in a Scroll or out
 * of one, its measured height is the panel's.
 */
export function menuPanelContentBox(grouped: boolean): ViewStyle {
  return {
    flexDirection: 'column',
    alignItems: 'stretch',
    ...containerPadding(grouped),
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
export function menuSubmenuBox(clipped: boolean, grouped = false): ViewStyle {
  return {
    position: 'absolute',
    left: '100%',
    top: 0,
    zIndex: 30,
    width: 'max-content',
    ...containerBox(clipped, grouped),
  }
}

/** The resolved corner radii the group/item positional shape math takes. */
export interface MenuShapeRadii {
  readonly container: number
  readonly activeContainer: number
  readonly inactiveContainer: number
  readonly group: number
  readonly item: number
  readonly selectedItem: number
  readonly itemFirstChild: number
  readonly itemFirstChildInner: number
  readonly itemLastChild: number
  readonly itemLastChildInner: number
}

/** The positional slot of an entry in a list: first, middle, last or a lone child. */
export function menuGroupPosition(index: number, count: number): MenuGroupPosition {
  if (count <= 1)
    return 'single'
  if (index <= 0)
    return 'first'
  if (index >= count - 1)
    return 'last'
  return 'middle'
}

export function menuItemPosition(index: number, count: number): MenuItemPosition {
  return menuGroupPosition(index, count)
}

/**
 * Whether a menu panel (`null` = root, token = cascading submenu) is unfocused
 * because a deeper submenu is open on `path` (M3 Expressive submenu shape morphing).
 */
export function menuPanelInactive(
  panel: unknown | null,
  path: readonly unknown[],
): boolean {
  if (path.length === 0)
    return false
  return panel === null
    ? true
    : path[path.length - 1] !== panel
}

/** The group container's shape: outer corners on the menu edges, small inner corners. */
export function menuGroupRadii(
  position: MenuGroupPosition,
  radii: MenuShapeRadii,
  inactive = false,
): ViewStyle {
  if (inactive)
    return { borderRadius: radii.inactiveContainer }
  if (position === 'single')
    return { borderRadius: radii.container }
  if (position === 'first') {
    return {
      borderTopLeftRadius: radii.activeContainer,
      borderTopRightRadius: radii.activeContainer,
      borderBottomLeftRadius: radii.group,
      borderBottomRightRadius: radii.group,
    }
  }
  if (position === 'last') {
    return {
      borderTopLeftRadius: radii.group,
      borderTopRightRadius: radii.group,
      borderBottomLeftRadius: radii.activeContainer,
      borderBottomRightRadius: radii.activeContainer,
    }
  }
  return { borderRadius: radii.group }
}

/** One row's shape: selected rows take the selected medium shape, else its group slot. */
export function menuItemRadii(
  position: MenuItemPosition,
  selected: boolean,
  radii: MenuShapeRadii,
  groupPosition: MenuGroupPosition = 'single',
  groupInactive = false,
): ViewStyle {
  if (selected)
    return { borderRadius: radii.selectedItem }
  const atTop = position === 'first' || position === 'single'
  const atBottom = position === 'last' || position === 'single'
  const topIsOuter = !groupInactive && (groupPosition === 'single' || groupPosition === 'first')
  const bottomIsOuter = !groupInactive && (groupPosition === 'single' || groupPosition === 'last')
  const top = atTop
    ? (topIsOuter
        ? radii.itemFirstChild
        : radii.itemFirstChildInner)
    : radii.item
  const bottom = atBottom
    ? (bottomIsOuter
        ? radii.itemLastChild
        : radii.itemLastChildInner)
    : radii.item
  if (top === bottom)
    return { borderRadius: top }
  return {
    borderTopLeftRadius: top,
    borderTopRightRadius: top,
    borderBottomLeftRadius: bottom,
    borderBottomRightRadius: bottom,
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
