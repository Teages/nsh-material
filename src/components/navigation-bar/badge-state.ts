/**
 * A destination's badge as the bar sees it: whether it is drawn and spoken, what it says, and how
 * it is placed.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-bar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {NavigationBar.kt,ShortNavigationBar.kt,NavigationItem.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {NavigationBar,NavigationBarVerticalItem,NavigationBarHorizontalItem}Tokens.kt
 */

import type { NavigationBarItem } from './types'

import { badgeAnnouncement } from '../badge'

export interface NavigationBarBadgeState {
  /** badges/accessibility.md: an unread badge is hidden once selected — neither drawn nor spoken. */
  shown: boolean
  /** The spoken text: `badgeLabel`, else the value form's own `badgeAnnouncement`; '' ⇒ decoration. */
  text: string
  /** A value badge is placed by the bar; a caller's `badge` element keeps its own `pin`. */
  placed: boolean
  /** A value badge is a dot when `dot` is set, or when it carries no count. */
  dot: boolean
}

export function navigationBarBadgeState(item: NavigationBarItem, selected: boolean): NavigationBarBadgeState {
  const value = item.badgeValue
  // Only the value form can classify an unread notification; `badge` wins if both are set.
  const hasBadge = item.badge !== undefined || value !== undefined
  const shown = hasBadge && !(value?.unread === true && selected)
  const text = !shown
    ? ''
    : value === undefined
      ? (item.badgeLabel ?? '')
      : (item.badgeLabel ?? badgeAnnouncement({
          count: value.count,
          dot: value.dot,
          showZero: value.showZero,
          accessibilityLabel: value.label,
        }))
  return {
    shown,
    text,
    placed: item.badge === undefined && value !== undefined,
    dot: value?.dot === true || value?.count === undefined,
  }
}
