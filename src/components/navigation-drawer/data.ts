/**
 * The navigation drawer's resolvers over its component tokens: a destination's per-selection,
 * per-interaction colours and the content-facing corner radius.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-drawer/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/NavigationDrawer.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   NavigationDrawerTokens.kt
 */

import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { NavigationDrawerTokenContract } from './tokens'

import { cornerRadiusFrom } from '../../foundation/token/read'

/** The colors of a `comp.navigationDrawer.*` item for a selection and interaction state. */
export function navigationDrawerItemColors(
  options: { selected: boolean, state?: 'hover' | 'focus' | 'pressed' },
  tokens: ComponentTokenTree<NavigationDrawerTokenContract>,
): {
  icon: string
  label: AnimatedColor
  indicator: string
  hover: string
  focus: string
  pressed: string
} {
  const selected = options.selected
  const row = selected ? tokens.active : tokens.inactive
  // The per-state CONTENT rows (the caller picks with pressed > focus > hover).
  const stateRow = options.state === undefined
    ? null
    : row[options.state]
  return {
    icon: stateRow === null
      ? row.icon.color()
      : stateRow.icon.color(),
    label: stateRow === null
      ? row.labelText.color()
      : stateRow.labelText.color(),
    indicator: tokens.activeIndicator.color(),
    // The state-layer COLORS are per-selection rows; their opacities sit at the set root.
    hover: row.hover.stateLayer.color(),
    focus: row.focus.stateLayer.color(),
    pressed: row.pressed.stateLayer.color(),
  }
}

/** The drawer's content-facing corner radius: `container.shape` over `container.width`. */
export function navigationDrawerEndRadius(
  md: BaseTheme,
  tokens: ComponentTokenTree<NavigationDrawerTokenContract>,
): number {
  return cornerRadiusFrom(md, tokens.container.shape(), tokens.container.width())
}
