/**
 * The resident indicator pill: an absolute fill of its slot that animates its own transform and
 * opacity.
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
import { navigationBarPillStyle } from './layout'

export function NavigationBarPill(props: {
  model: NavigationBarItemModel
  /** The indicator's corner: the vertical pill's own height, the horizontal pill's. */
  radius: number
}) {
  const m = props.model
  return (
    <View
      style={{
        ...navigationBarPillStyle({ radius: props.radius }),
        backgroundColor: m.colors().indicator,
        opacity: m.appear,
        transform: [
          { scaleX: m.expand },
        ],
      }}
    />
  )
}
