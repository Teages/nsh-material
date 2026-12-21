/**
 * The navigation drawer's inline dock: the standard container rows (surface, level 0, the
 * content-facing corners) that both the standard and the dismissible sheet share.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-drawer/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/NavigationDrawer.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   NavigationDrawerTokens.kt
 */

import type { JSX } from 'nsh'
import type { NavigationDrawerTokenContract } from './tokens'
import type { NavigationDrawerProps } from './types'

import { View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { navigationDrawerEndRadius } from './data'
import { navigationDrawerContainerBox, navigationDrawerEndShape, navigationDrawerWidth } from './layout'
import { NAVIGATION_DRAWER_TOKEN_NAME, NAVIGATION_DRAWER_TOKENS } from './tokens'

/** The inline dock (standard / dismissible): both sheets share the hub's standard rows. */
export function NavigationDrawerDock(props: NavigationDrawerProps & { children?: JSX.Element }) {
  const tokens = useCompTokens<NavigationDrawerTokenContract>(
    NAVIGATION_DRAWER_TOKEN_NAME,
    NAVIGATION_DRAWER_TOKENS,
  )
  const md = useMaterialTheme()
  const w = navigationDrawerWidth(props.width ?? tokens.container.width(), tokens.container.width())
  return (
    <View
      // A labeled CONTAINER role is the one that names the drawer and keeps its items
      // (see the `label` doc). NOT `tablist`: the drawer owns no tab panels.
      role="navigation"
      accessibilityLabel={props.label ?? 'Navigation menu'}
      testID={props.testID}
      class={props.class}
      style={[
        {
          ...navigationDrawerContainerBox(w),
          height: tokens.container.height(),
          alignSelf: 'stretch',
          flexDirection: 'column',
          backgroundColor: tokens.standard.container.color(),
          boxShadow: tokens.standard.container.elevation().boxShadow ?? undefined,
          ...navigationDrawerEndShape(navigationDrawerEndRadius(md, tokens)),
          overflow: 'hidden',
        },
        props.style,
      ]}
    >
      {props.children}
    </View>
  )
}
