/**
 * The vertical item's indicator slot: the pill's own box with the resident pill, the state layer
 * over it and the icon box inside it.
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
import { NavigationBarIconBox } from './icon-box'
import { navigationBarIndicatorSlotStyle, navigationBarVerticalStateLayerFrame } from './layout'
import { NavigationBarPill } from './pill'
import { NavigationBarStateLayer } from './state-layer'

/** The indicator slot (56×32 expressive / 64×32 baseline). */
export function NavigationBarIndicator(props: { model: NavigationBarItemModel }) {
  const m = props.model
  return (
    <View
      style={navigationBarIndicatorSlotStyle({
        width: m.pill().width,
        height: m.pill().height,
      })}
    >
      <NavigationBarPill model={m} radius={m.pillRadius()} />
      <NavigationBarStateLayer
        model={m}
        frame={() => navigationBarVerticalStateLayerFrame({
          active: m.active(),
          pillWidth: m.pill().width,
          pillHeight: m.pill().height,
          radius: m.pillRadius(),
        })}
      />
      <NavigationBarIconBox model={m} />
    </View>
  )
}
