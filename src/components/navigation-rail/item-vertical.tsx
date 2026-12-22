/**
 * The collapsed (stacked) destination: the 56×32 pill area with the scaled indicator behind the
 * icon, and the label under it.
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
import { NavigationRailIndicator } from './indicator'
import { navigationRailVerticalPillBox } from './layout'

/** The vertical item set's face: the icon's pill over the label. */
export function NavigationRailItemVertical(props: { model: NavigationRailItemModel }) {
  const m = props.model

  return (
    <>
      {/* Collapsed item: the 56×32 pill area, icon centered. The fill
          scales from the icon's width about its center (the hub's
          "expands from the center of the icon") while it fades. */}
      <View
        style={navigationRailVerticalPillBox({
          width: m.verticalPillWidth(),
          height: m.verticalPillHeight(),
          leadingSpace: m.verticalPillLeading(),
          trailingSpace: m.verticalPillTrailing(),
        })}
      >
        <NavigationRailIndicator model={m} />
        {/* The collapsed badge anchors to the icon's top-trailing corner, in a box of the icon's size. */}
        <If when={m.badge() !== undefined}>
          <View
            style={{
              position: 'relative',
              width: m.iconSize(),
              height: m.iconSize(),
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <RenderIconSlot slot={m.icon()} size={m.iconSize()} color={m.colors().icon} />
            <NavigationRailBadge badge={m.badge()} />
          </View>
        </If>
        <If when={m.badge() === undefined}>
          <RenderIconSlot slot={m.icon()} size={m.iconSize()} color={m.colors().icon} />
        </If>
      </View>
      {/* Label under the pill; `alwaysShowLabel: false` fades the
          unselected ones in place (androidx re-centers them). */}
      <View
        style={{
          opacity: m.labelShown()
            ? 1
            : 0,
          transitionProperty: 'opacity',
          ...m.effectsSpring(),
        }}
      >
        <Text
          style={[
            m.verticalLabelType(),
            { color: m.colors().label },
          ]}
        >
          {m.label()}
        </Text>
      </View>
    </>
  )
}
