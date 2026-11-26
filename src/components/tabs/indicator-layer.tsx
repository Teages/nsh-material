/**
 * The caller's custom active-indicator slot: an absolute layer filling the tablist, so its element
 * positions itself in row coordinates from `TabsIndicatorState`.
 *
 * References:
 * - .agents/skills/material-design/references/components/tabs/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tab,TabRow}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Primary,Secondary}NavigationTabTokens.kt
 */

import type { TabsModel } from './model'
import { View } from 'nsh'
import { selectedIndex } from './geometry'
import { indicatorLayerBox } from './layout'

export function TabsIndicatorLayer(props: { model: TabsModel }) {
  const m = props.model
  return (
    <View style={indicatorLayerBox()}>
      {/* The state object is built inside the JSX so the slot re-invokes on selection/layout changes. */}
      {m.props.indicator?.({
        selectedId: m.props.value,
        selectedIndex: selectedIndex(m.props.items.map(item => item.id), m.props.value),
        tabPositions: m.positions(),
      })}
    </View>
  )
}
