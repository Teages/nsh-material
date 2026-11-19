/**
 * The search bar's pure resolvers over its component tokens: the focus ring, the disabled slot
 * colour and the pill's hover surface.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines}.md
 * - .agents/skills/material-3/references/androidx-material3/SearchBar.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/SearchBarTokens.kt
 */

import type { ViewStyle } from 'nsh'
import type { ComponentTokenTree, StaticColor } from '../../foundation/token/component-tokens'
import type { SearchBarTokenContract } from './tokens'

import { blend, withAlpha } from '../../foundation/style'
import { searchBarFocusIndicator } from './tokens'

// NOTE: The search spec gives a 3dp ring with a 2dp offset. The shared rows leave both values null.
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = 2

/** One slot's colour at its disabled state layer (`color` at `opacity`). */
export function searchBarDisabledColor(
  pair: { readonly color: () => StaticColor, readonly opacity: () => number },
): StaticColor {
  return withAlpha(pair.color(), pair.opacity())
}

/** The pill's surface under the pointer: the container under the hover state layer. */
export function searchBarHoverColor(tokens: {
  container: { color: () => StaticColor }
  hover: { stateLayer: { color: () => StaticColor, opacity: () => number } }
}): StaticColor {
  return blend(
    tokens.container.color(),
    tokens.hover.stateLayer.color(),
    tokens.hover.stateLayer.opacity(),
  )
}

export function searchBarFocusRing(
  tokens: Pick<ComponentTokenTree<SearchBarTokenContract>, 'focus'>,
): ViewStyle {
  const published = searchBarFocusIndicator(tokens)
  if (published.outlineWidth != null)
    return published
  return {
    outlineWidth: FOCUS_RING_THICKNESS,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: FOCUS_RING_OFFSET,
    outlineStyle: 'solid',
  }
}
