/**
 * The search bar's pure resolvers over its component tokens: the disabled slot colour and the
 * pill's hover surface.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/SearchBarTokens.kt
 */

import type { StaticColor } from '../../foundation/token/component-tokens'

import { blend, withAlpha } from '../../foundation/style'

/** One slot's colour at its disabled state layer (`color` at `opacity`). */
export function searchBarDisabledColor(
  pair: { readonly color: () => StaticColor, readonly opacity: () => number },
): StaticColor {
  return withAlpha(pair.color(), pair.opacity())
}

/** The pill's surface under the pointer: its container under the hover state layer. */
export function searchBarHoverColor(
  tokens: {
    container: { color: () => StaticColor }
    hover: { stateLayer: { color: () => StaticColor, opacity: () => number } }
  },
  containerColor?: StaticColor,
): StaticColor {
  return blend(
    containerColor ?? tokens.container.color(),
    tokens.hover.stateLayer.color(),
    tokens.hover.stateLayer.opacity(),
  )
}
