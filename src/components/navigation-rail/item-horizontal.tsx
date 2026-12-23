/**
 * The expanded (side-by-side) destination: the 56dp active-indicator pill hugging the icon and
 * label, with the badge beside it.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-rail/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {NavigationRail.kt,WideNavigationRail.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {NavigationRailCollapsed,NavigationRailExpanded,NavigationRailVerticalItem,NavigationRailHorizontalItem}Tokens.kt
 */

import type { NavigationRailItemModel } from './item-model'

import { Text, View } from 'nsh'
import { RenderIconSlot } from '../../foundation/icon-slot'
import { NavigationRailBadge } from './badge'
import { navigationRailHorizontalPillBox } from './layout'

/** The horizontal item set's row: the pill that paints the selection, the icon, the label and the badge. */
export function NavigationRailItemHorizontal(props: { model: NavigationRailItemModel }) {
  const m = props.model
  return (
    /* Expanded item: the pill hugs icon + label and fades on the alpha spring. */
    <View
      style={[
        navigationRailHorizontalPillBox({
          height: m.horizontalPillHeight(),
          iconLabelSpace: m.iconLabelSpace(),
          leadingSpace: m.horizontalPillLeading(),
          trailingSpace: m.horizontalPillTrailing(),
          radius: m.horizontalPillRadius(),
        }),
        {
          backgroundColor: m.indicatorFill(),
          transitionProperty: 'backgroundColor',
          ...m.effectsSpring(),
        },
      ]}
    >
      <RenderIconSlot slot={m.icon()} size={m.iconSize()} color={m.colors().icon} />
      <Text
        style={[
          m.horizontalLabelType(),
          { color: m.colors().label },
        ]}
      >
        {m.label()}
      </Text>
      {/* Expanded badge: beside the label. Its subtree is hidden
          because the item's name already carries `badgeLabel`. */}
      <If when={m.badge() !== undefined}>
        <View style={{ position: 'relative', width: 24, height: 24 }}>
          <NavigationRailBadge badge={m.badge()} />
        </View>
      </If>
    </View>
  )
}
