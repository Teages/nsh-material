/**
 * NavigationBar's reactive read model: the variant and arrangement reads over props, and the
 * container rows they select. Every member is a closure over the SAME props object — the component
 * body runs once, so a style expression is where a read becomes a dependency. Placement math stays
 * out: the bar calls `./layout` with these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-bar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {NavigationBar.kt,ShortNavigationBar.kt,NavigationItem.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {NavigationBar,NavigationBarVerticalItem,NavigationBarHorizontalItem}Tokens.kt
 */

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { NavigationBarBaselineTokenContract } from './baseline-tokens'
import type { NavigationBarTokenContract } from './tokens'
import type { NavigationBarProps } from './types'

import { cornerRadiusFrom } from '../../foundation/token/read'

export function createNavigationBarModel(
  props: NavigationBarProps,
  deps: {
    tokens: ComponentTokenTree<NavigationBarTokenContract>
    baselineTokens: ComponentTokenTree<NavigationBarBaselineTokenContract>
    md: BaseTheme
  },
) {
  // nsh looks a context up once: the caller binds `tokens`/`baselineTokens`/`md` in the component
  // body, so the model takes them as arguments rather than looking anything up itself.
  const { tokens, baselineTokens, md } = deps
  const baseline = () => props.variant === 'baseline'
  // The baseline set has no centered arrangement (androidx's baseline Row has none).
  const centered = () => !baseline() && (props.arrangement ?? 'equalWeight') === 'centered'
  const containerHeight = () => baseline()
    ? baselineTokens.container.height()
    : tokens.container.height()
  const containerColor = () => baseline()
    ? baselineTokens.container.color()
    : tokens.container.color()
  const containerElevation = () => baseline()
    ? baselineTokens.container.elevation()
    : tokens.container.elevation()
  const containerShape = () => baseline()
    ? baselineTokens.container.shape()
    : tokens.container.shape()
  const betweenSpace = () => baseline()
    ? baselineTokens.betweenSpace()
    : tokens.item.betweenSpace()
  /** `container.shape` = corner.none (0); the row stays the radius channel. */
  const containerRadius = () => cornerRadiusFrom(md, containerShape(), containerHeight())

  return {
    props,
    centered,
    containerHeight,
    containerColor,
    containerElevation,
    containerRadius,
    betweenSpace,
  }
}
