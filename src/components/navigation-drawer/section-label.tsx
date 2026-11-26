/**
 * A navigation drawer section label: the title-small headline row that groups destinations (the
 * anatomy's subhead).
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-drawer/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/NavigationDrawer.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   NavigationDrawerTokens.kt
 */

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { NavigationDrawerTokenContract } from './tokens'

import { Text, View } from 'nsh'
import { navigationDrawerSectionLabelBox } from './layout'

/** A group label between destination rows (the hub's title-small subhead). */
export function NavigationDrawerSectionRow(props: {
  label: string
  tokens: ComponentTokenTree<NavigationDrawerTokenContract>
}) {
  return (
    <View style={navigationDrawerSectionLabelBox()}>
      <Text
        style={[
          props.tokens.headline.type(),
          {
            color: props.tokens.headline.color(),
            numberOfLines: 1,
          },
        ]}
      >
        {props.label}
      </Text>
    </View>
  )
}
