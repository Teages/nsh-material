/**
 * The row's ONE sliding active indicator: the bar box that springs its position and its width scale
 * to the selected tab's measured track.
 *
 * References:
 * - .agents/skills/material-design/references/components/tabs/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tab,TabRow}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Primary,Secondary}NavigationTabTokens.kt
 */

import type { TabsIndicator } from './indicator-motion'
import type { TabsModel } from './model'
import { View } from 'nsh'
import { tabIndicatorColor, tabIndicatorHeight, tabIndicatorShape } from './data'
import { rowIndicatorBox } from './layout'

export function TabRowIndicator(props: {
  model: TabsModel
  indicator: TabsIndicator
}) {
  const m = props.model
  return (
    <View
      testID={m.props.testID
        ? `${m.props.testID}-default-indicator`
        : undefined}
      style={rowIndicatorBox({
        variant: m.variant(),
        width: props.indicator.barWidth(),
        height: tabIndicatorHeight(m.variant(), m.tokens),
        radius: tabIndicatorShape(m.variant(), m.tokens),
        color: tabIndicatorColor(m.variant(), m.tokens),
        translateX: props.indicator.x,
        scaleX: props.indicator.barScale,
      })}
    />
  )
}
