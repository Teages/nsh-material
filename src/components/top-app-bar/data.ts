/**
 * The top app bar family's token-tree reads and the spoken names of its slots: one size set's height
 * and type scales, the chrome measurements and an action's accessible name (the leading button's
 * is the caller's `leadingAccessibilityLabel`, else "Navigation").
 *
 * References:
 * - .agents/skills/material-design/references/components/app-bars/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AppBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   AppBar{,Small,Medium,Large,MediumFlexible,LargeFlexible}Tokens.kt
 */

import type { TextStyle } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { TopAppBarTokenContract } from './tokens'
import type { TopAppBarActionItem, TopAppBarSize } from './types'

import { isActionDescriptor } from './types'

/** One size set's row: the container height (the with-subtitle row when the bar has a subtitle) and its two scales. */
export interface AppBarSizeSet {
  height: number
  title: TextStyle
  subtitle: TextStyle
}

/** `small` has no with-subtitle height row; the flexible sets do. */
export function appBarSizeSet(
  size: TopAppBarSize,
  hasSubtitle: boolean,
  tokens: ComponentTokenTree<TopAppBarTokenContract>,
): AppBarSizeSet {
  if (size === 'small') {
    return {
      height: tokens.small.container.height(),
      title: tokens.small.title.type(),
      subtitle: tokens.small.subtitle.type(),
    }
  }
  const flex = size === 'medium'
    ? tokens.mediumFlexible
    : tokens.largeFlexible
  return {
    height: hasSubtitle
      ? flex.withSubtitle.container.height()
      : flex.container.height(),
    title: flex.title.type(),
    subtitle: flex.subtitle.type(),
  }
}

/** The small set's container height: the chrome row every phase shares. */
export function appBarChromeHeight(tokens: ComponentTokenTree<TopAppBarTokenContract>): number {
  return tokens.small.container.height()
}

/** The common 24dp icon row (the small set repeats it). */
export function appBarChromeIconSize(tokens: ComponentTokenTree<TopAppBarTokenContract>): number {
  return tokens.small.icon.size()
}

/** An action's NAME (no badge text), shared by the visible row and the overflow menu. */
export function appBarActionLabel(
  action: TopAppBarActionItem,
  index: number,
  actionLabels: string[] | undefined,
): string {
  const own = isActionDescriptor(action)
    ? action.accessibilityLabel
    : undefined
  return own ?? actionLabels?.[index] ?? `Action ${index + 1}`
}

/** The action's ONE spoken name: its name, then the badge's text. */
export function appBarActionSpokenName(
  action: TopAppBarActionItem,
  index: number,
  actionLabels: string[] | undefined,
): string {
  const name = appBarActionLabel(action, index, actionLabels)
  const badge = isActionDescriptor(action)
    ? (action.badgeLabel ?? '')
    : ''
  return badge === ''
    ? name
    : `${name}, ${badge}`
}
