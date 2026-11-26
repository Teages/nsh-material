/**
 * SearchView's resolvers over the token tree: the header height, the popup's shadow and scrim tint,
 * the result rows' state layers and the four corner radii.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{SearchView,Scrim}Tokens.kt
 */

import type { ViewStyle } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { SearchBarTokenContract } from '../search-bar'
import type { SearchViewTokenContract } from './tokens'

import { withAlpha } from '../../foundation/style'
import { cornerRadiusFrom, stateLayerOpacityFrom } from '../../foundation/token/read'

/** The header row's height: the docked or the full-screen row. */
export function searchViewHeaderHeight(
  tokens: ComponentTokenTree<SearchViewTokenContract>,
  docked: boolean,
): number {
  return docked
    ? tokens.docked.header.container.height()
    : tokens.fullScreen.header.container.height()
}

/** The popup's level-3 elevation, or no shadow when the row publishes none. */
export function searchViewPanelShadow(
  tokens: ComponentTokenTree<SearchViewTokenContract>,
): ViewStyle {
  const shadow = tokens.container.elevation().boxShadow
  return shadow === null
    ? {}
    : { boxShadow: shadow }
}

/** The docked scrim: the scrim colour at the set's opacity. */
export function searchViewScrimTint(
  tokens: ComponentTokenTree<SearchViewTokenContract>,
): string {
  return withAlpha(tokens.scrim.color(), tokens.scrim.opacity())
}

/** The built-in result rows' state layers and text colour. */
export function searchViewResultColors(md: BaseTheme): {
  hover: string
  focus: string
  text: string
} {
  return {
    hover: withAlpha(md.sys.color.onSurface(), stateLayerOpacityFrom(md, 'hover')),
    focus: withAlpha(md.sys.color.onSurface(), stateLayerOpacityFrom(md, 'focus')),
    text: md.sys.color.onSurface(),
  }
}

/** The full-screen surface's container corner. */
export function searchFullScreenRadius(
  md: BaseTheme,
  tokens: ComponentTokenTree<SearchViewTokenContract>,
): number {
  return cornerRadiusFrom(md, tokens.fullScreen.container.shape(), 1)
}

/** The docked popup's container corner. */
export function searchDockedContainerRadius(
  md: BaseTheme,
  tokens: ComponentTokenTree<SearchViewTokenContract>,
): number {
  return cornerRadiusFrom(md, tokens.docked.container.shape(), 1)
}

/** The docked popup's results frame corner. */
export function searchDockedResultsRadius(
  md: BaseTheme,
  tokens: ComponentTokenTree<SearchViewTokenContract>,
): number {
  return cornerRadiusFrom(md, tokens.contained.docked.results.shape(), 1)
}

/** The embedded bar's corner inside the docked popup (the bar's own height is the base). */
export function searchDockedBarRadius(
  md: BaseTheme,
  tokens: ComponentTokenTree<SearchViewTokenContract>,
  barTokens: ComponentTokenTree<SearchBarTokenContract>,
): number {
  return cornerRadiusFrom(md, tokens.contained.docked.bar.shape(), barTokens.container.height())
}
