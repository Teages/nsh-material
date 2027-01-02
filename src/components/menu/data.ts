/**
 * Menu's resolvers over the token tree: the panel and submenu container surface (shape,
 * fill, elevation) for the baseline and the Expressive vertical menu.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/MenuTokens.kt
 */

import type { ViewStyle } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { MenuShapeRadii } from './layout'
import type { MenusTokenContract, MenuTokenContract } from './tokens'
import type { MenuColor, MenuGroupPosition } from './types'

import { shadowWithColor } from '../../foundation/style'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { CONTAINER_MIN_WIDTH } from './geometry'
import { menuGroupRadii } from './layout'

/** The container's shape, fill and level-2 elevation, re-tinted from `shadow-color`. */
export function menuContainerSurface(
  md: BaseTheme,
  tokens: ComponentTokenTree<MenuTokenContract>,
  menus: ComponentTokenTree<MenusTokenContract>,
  state: {
    expressive: boolean
    color: MenuColor
    /** A grouped panel owns the surfaces: the outer panel stays transparent. */
    grouped?: boolean
    /** True while a deeper submenu is open: the panel morphs to the inactive shape. */
    inactive?: boolean
  },
): ViewStyle {
  if (state.expressive && state.grouped === true)
    return {}
  return {
    borderRadius: cornerRadiusFrom(
      md,
      state.expressive
        ? (state.inactive === true
            ? menus.inactiveContainerShape()
            : menus.containerShape())
        : tokens.container.shape(),
      CONTAINER_MIN_WIDTH,
    ),
    backgroundColor: state.expressive
      ? menus[state.color].container.color()
      : tokens.container.color(),
    // container.elevation (level 2) re-tinted from container.shadow-color.
    boxShadow:
      state.expressive
        ? shadowWithColor(
          menus[state.color].container.elevation().boxShadow,
          menus[state.color].container.shadowColor(),
        ) ?? undefined
        : shadowWithColor(
          tokens.container.elevation().boxShadow,
          tokens.container.shadowColor(),
        ) ?? undefined,
  }
}

/** The resolved positional radii for the Expressive menu's groups and items. */
export function menuShapeRadii(
  md: BaseTheme,
  menus: ComponentTokenTree<MenusTokenContract>,
): MenuShapeRadii {
  const radius = (corner: Parameters<typeof cornerRadiusFrom>[1]) =>
    cornerRadiusFrom(md, corner, CONTAINER_MIN_WIDTH)
  return {
    container: radius(menus.containerShape()),
    activeContainer: radius(menus.activeContainerShape()),
    inactiveContainer: radius(menus.inactiveContainerShape()),
    group: radius(menus.groupShape()),
    item: radius(menus.itemShape()),
    selectedItem: radius(menus.selectedItemShape()),
    itemFirstChild: radius(menus.itemFirstChildShape()),
    itemFirstChildInner: radius(menus.itemFirstChildInnerCorner()),
    itemLastChild: radius(menus.itemLastChildShape()),
    itemLastChildInner: radius(menus.itemLastChildInnerCorner()),
  }
}

/** One `MenuGroup` surface: positional shape, standard/vibrant fill and level-2 shadow. */
export function menuGroupSurface(
  md: BaseTheme,
  menus: ComponentTokenTree<MenusTokenContract>,
  state: {
    color: MenuColor
    position: MenuGroupPosition
    inactive?: boolean
  },
): ViewStyle {
  const radii = menuShapeRadii(md, menus)
  const set = menus[state.color]
  return {
    ...menuGroupRadii(state.position, radii, state.inactive === true),
    backgroundColor: set.container.color(),
    boxShadow: shadowWithColor(
      set.container.elevation().boxShadow,
      set.container.shadowColor(),
    ) ?? undefined,
  }
}
