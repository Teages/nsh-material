/**
 * The navigation drawer's token resolvers: the `focus.indicator.*` ring as an nsh outline.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-drawer/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/NavigationDrawer.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   NavigationDrawerTokens.kt
 */

import type { ViewStyle } from 'nsh'
import type { StaticColor } from '../../foundation/token/component-tokens'

/** The `focus.indicator.*` ring as an nsh OUTLINE; a `null` row returns `{}`. */
export function drawerFocusIndicator(tokens: {
  focus: {
    indicator: {
      thickness: () => number | null
      offset: () => number | null
      color: () => StaticColor
    }
  }
}): ViewStyle {
  const thickness = tokens.focus.indicator.thickness()
  const offset = tokens.focus.indicator.offset()
  if (thickness === null || offset === null)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}
