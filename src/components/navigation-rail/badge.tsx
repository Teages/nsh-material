/**
 * The navigation rail's destination badge: the slot's subtree, hidden from the item's accessible
 * name (the name already carries `badgeLabel`).
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-rail/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {NavigationRail.kt,WideNavigationRail.kt}
 */

import type { JSX } from 'nsh'

import { View } from 'nsh'
import { BadgeSlot } from '../badge'

/** The destination badge, wrapped so the item stays ONE accessibility element. */
export function NavigationRailBadge(props: { badge?: JSX.Element }) {
  return (
    <If when={props.badge}>
      {badge => (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <BadgeSlot>{badge()}</BadgeSlot>
        </View>
      )}
    </If>
  )
}
