/**
 * A destination's label: one label row for both item positions, in the state's content colour.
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

import { Text } from 'nsh'

export function NavigationBarLabel(props: { model: NavigationBarItemModel }) {
  const m = props.model
  return (
    <Text style={[
      m.labelType(),
      { color: m.colors().label },
    ]}
    >
      {m.item().label}
    </Text>
  )
}
