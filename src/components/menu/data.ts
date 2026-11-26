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
import type { MenusTokenContract, MenuTokenContract } from './tokens'
import type { MenuColor } from './types'

import { shadowWithColor } from '../../foundation/style'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { CONTAINER_MIN_WIDTH } from './geometry'

/** The container's shape, fill and level-2 elevation, re-tinted from `shadow-color`. */
export function menuContainerSurface(
  md: BaseTheme,
  tokens: ComponentTokenTree<MenuTokenContract>,
  menus: ComponentTokenTree<MenusTokenContract>,
  state: {
    expressive: boolean
    color: MenuColor
  },
): ViewStyle {
  return {
    borderRadius: cornerRadiusFrom(
      md,
      state.expressive
        ? menus.containerShape()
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
