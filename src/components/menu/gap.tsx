/**
 * The Expressive vertical menu's group gap: a non-focusable spacer between sections.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/MenuTokens.kt
 */

import type { MenusTokenContract } from './tokens'
import type { MenuGapProps } from './types'

import { View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { MENUS_TOKEN_NAME, MENUS_TOKENS } from './tokens'

export function MenuGap(props: MenuGapProps) {
  const menus = useCompTokens<MenusTokenContract>(MENUS_TOKEN_NAME, MENUS_TOKENS)
  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          height: menus.gap(),
        },
        props.style,
      ]}
    />
  )
}
