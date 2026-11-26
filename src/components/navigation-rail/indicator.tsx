/**
 * The collapsed destination's active indicator: an absolute fill inside the 56×32 pill area that
 * scales from the icon's width to the pill's while it fades.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-rail/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {NavigationRail.kt,WideNavigationRail.kt}
 */

import type { NavigationRailItemModel } from './item-model'

import { View } from 'nsh'
import { noTransitionWhenReduced } from '../../foundation/motion'
import { navigationRailIndicatorFill, navigationRailIndicatorFrame } from './layout'

/** The collapsed selection indicator, drawn behind the destination's icon. */
export function NavigationRailIndicator(props: { model: NavigationRailItemModel }) {
  const m = props.model
  return (
    <View
      accessibilityElementsHidden
      style={[
        navigationRailIndicatorFrame(m.indicatorRadius(), m.indicatorScale()),
        {
          transitionProperty: 'transform',
          ...m.spatialSpring(),
          ...noTransitionWhenReduced(),
        },
      ]}
    >
      <View
        style={[
          navigationRailIndicatorFill(m.indicatorRadius(), m.indicatorFill()),
          {
            transitionProperty: 'backgroundColor',
            ...m.effectsSpring(),
          },
        ]}
      />
    </View>
  )
}
