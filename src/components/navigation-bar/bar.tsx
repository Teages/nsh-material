/**
 * The bar itself: the container rows, the destination cells and the centered arrangement split.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-bar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {NavigationBar.kt,ShortNavigationBar.kt,NavigationItem.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {NavigationBar,NavigationBarVerticalItem,NavigationBarHorizontalItem}Tokens.kt
 */

import type { NavigationBarBaselineTokenContract } from './baseline-tokens'
import type { NavigationBarTokenContract } from './tokens'
import type { NavigationBarProps } from './types'

import { View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import {
  NAVIGATION_BAR_BASELINE_TOKEN_NAME,
  NAVIGATION_BAR_BASELINE_TOKENS,
} from './baseline-tokens'
import { NavigationBarItemCell } from './cell'
import { navigationBarCenteredArrangement } from './layout'
import { createNavigationBarModel } from './model'
import { NAVIGATION_BAR_TOKEN_NAME, NAVIGATION_BAR_TOKENS } from './tokens'

/** The bottom destination bar of phone layouts. The caller owns the safe area (pad the bottom via `style`). */
export function NavigationBar(props: NavigationBarProps) {
  const tokens = useCompTokens<NavigationBarTokenContract>(
    NAVIGATION_BAR_TOKEN_NAME,
    NAVIGATION_BAR_TOKENS,
  )
  const baselineTokens = useCompTokens<NavigationBarBaselineTokenContract>(
    NAVIGATION_BAR_BASELINE_TOKEN_NAME,
    NAVIGATION_BAR_BASELINE_TOKENS,
  )
  const md = useMaterialTheme()
  const m = createNavigationBarModel(props, { tokens, baselineTokens, md })
  const flex = () => navigationBarCenteredArrangement(props.items.length)
  const cells = () => (
    <Each of={props.items} key={item => item.id}>
      {item => (
        <NavigationBarItemCell
          item={item}
          value={() => props.value}
          onChange={props.onChange}
          testID={props.testID}
          variant={props.variant}
        />
      )}
    </Each>
  )
  return (
    <View
      role="tablist"
      testID={props.testID}
      class={props.class}
      style={[
        {
          minHeight: m.containerHeight(),
          flexDirection: 'row',
          // alignItems keeps its "stretch" default: every cell fills the bar's height.
          backgroundColor: m.containerColor(),
          // The container elevation ROW (dp + the nsh boxShadow channel) in both sets.
          boxShadow: m.containerElevation().boxShadow ?? undefined,
          borderRadius: m.containerRadius(),
          // Expressive `item.between-space` (0dp); baseline androidx's 8dp.
          columnGap: m.betweenSpace(),
        },
        props.style,
      ]}
    >
      {m.centered()
        ? (
            <>
              <View style={{ flex: flex().side }} />
              <View style={{ flex: flex().group, flexDirection: 'row' }}>{cells()}</View>
              <View style={{ flex: flex().side }} />
            </>
          )
        : (
            cells()
          )}
    </View>
  )
}
