/**
 * The rail surface: the collapsed or expanded destination rail, standard or modal, with its header
 * block and scrolling destinations. One surface for every inline presentation, so a variant change
 * morphs the width instead of swapping trees.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-rail/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {NavigationRail.kt,WideNavigationRail.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {NavigationRailCollapsed,NavigationRailExpanded,NavigationRailVerticalItem,NavigationRailHorizontalItem}Tokens.kt
 */

import type { NavigationRailTokenContract } from './tokens'
import type { NavigationRailSurfaceProps } from './types'

import { Scroll, View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { RAIL_PANEL_Z } from './constants'
import { navigationRailHeader } from './header'
import { NavigationRailItem } from './item'
import { navigationRailContainerShape, navigationRailJustifyContent } from './layout'
import { createNavigationRailModel } from './model'
import { NAVIGATION_RAIL_TOKEN_NAME, NAVIGATION_RAIL_TOKENS } from './tokens'

/** NOTE: the hub defines no rail bottom space; androidx's NavigationRailVerticalPadding is 4dp. */
const RAIL_BOTTOM_PAD = 4

/** The rail surface: collapsed or expanded items, standard or modal. */
export function NavigationRailSurface(props: NavigationRailSurfaceProps) {
  // nsh looks a context up once: bind the tokens and the theme in the body.
  const tokens = useCompTokens<NavigationRailTokenContract>(
    NAVIGATION_RAIL_TOKEN_NAME,
    NAVIGATION_RAIL_TOKENS,
  )
  const md = useMaterialTheme()
  const m = createNavigationRailModel(props, tokens, md)

  return (
    <View
      role="tablist"
      testID={m.rail.testID}
      onLayout={m.rail.onLayout}
      class={m.rail.class}
      // No pressable container: a pressable tablist root is ONE accessibility
      // element on iOS and would hide the destinations.
      style={[
        {
          ...(m.expandedContainer()
            ? {
                // `null` clears a collapsed `width`; `undefined` would leave it.
                width: null,
                minWidth: m.expandedWidth().minimum,
                maxWidth: m.expandedWidth().maximum,
              }
            : {
                width: m.collapsedWidth(),
                minWidth: null,
                maxWidth: null,
              }),
          ...(props.overlay
            ? {
                position: 'absolute',
                left: 0,
                top: 0,
                bottom: 0,
                zIndex: RAIL_PANEL_Z,
              }
            : {}),
          ...props.panelStyle,
          alignSelf: 'stretch',
          paddingTop: m.topSpace(),
          paddingBottom: RAIL_BOTTOM_PAD,
          backgroundColor: m.containerColor(),
          ...(m.containerElevation()
            ? { boxShadow: m.containerElevation() ?? undefined }
            : {}),
          ...navigationRailContainerShape(m.containerRadius(), props.overlay === true),
          alignItems: 'center',
          overflow: 'hidden',
        },
        m.rail.style,
      ]}
    >
      {navigationRailHeader(m)}
      {/* Destinations scroll only when a header pushes the last item past the rail
          (the page keeps them fixed while the body scrolls). minHeight 0 lets the
          flex child shrink on the web, where the default minimum is the content. */}
      <Scroll
        scrollbar={false}
        style={{
          alignSelf: 'stretch',
          flex: 1,
          minHeight: 0,
        }}
        contentStyle={{
          flexGrow: 1,
          alignItems: 'stretch',
          justifyContent: navigationRailJustifyContent(m.alignment),
          rowGap: m.itemGap(),
        }}
      >
        <Each of={m.rail.items} key={item => item.id}>
          {(item, index) => (
            <NavigationRailItem item={item} index={index} model={m} />
          )}
        </Each>
      </Scroll>
    </View>
  )
}
