/**
 * A destination's icon and its badge anchor: the icon at the item's size and content colour, and
 * the badge slot at its top-trailing corner.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-bar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {NavigationBar.kt,ShortNavigationBar.kt,NavigationItem.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {NavigationBar,NavigationBarVerticalItem,NavigationBarHorizontalItem}Tokens.kt
 */

import type { NavigationBarItemModel } from './item-model'

import { View } from 'nsh'
import { RenderIconSlot } from '../../foundation/icon-slot'
import { Badge, BadgeSlot } from '../badge'
import { navigationBarBadgeStyle, navigationBarIconBoxStyle } from './layout'

/** The icon with its badge anchor: a 24dp relative box. */
export function NavigationBarIconBox(props: { model: NavigationBarItemModel }) {
  const m = props.model
  /** The badge slot's child: the caller's element or the family-drawn value. */
  const badgeElement = () => {
    const value = m.item().badgeValue
    if (m.item().badge !== undefined || value === undefined)
      return m.item().badge
    return (
      <Badge
        count={value.count}
        dot={value.dot}
        showZero={value.showZero}
        accessibilityLabel={value.label}
      />
    )
  }
  return (
    <If
      when={m.badge().shown}
      else={(
        <RenderIconSlot
          slot={m.iconState().icon}
          size={m.iconSize()}
          color={m.colors().icon}
          strokeWidth={m.iconState().strokeWidth}
        />
      )}
    >
      <View style={navigationBarIconBoxStyle(m.iconSize())}>
        <RenderIconSlot
          slot={m.iconState().icon}
          size={m.iconSize()}
          color={m.colors().icon}
          strokeWidth={m.iconState().strokeWidth}
        />
        {/* The badge's text is already in the item's name: hiding the subtree keeps
            Android from exposing it as a second stop inside the tab. */}
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={m.badge().placed
            ? navigationBarBadgeStyle({
                size: m.iconSize(),
                dot: m.badge().dot,
              })
            : undefined}
        >
          {m.badge().placed
            ? badgeElement()
            : <BadgeSlot>{badgeElement()}</BadgeSlot>}
        </View>
      </View>
    </If>
  )
}
