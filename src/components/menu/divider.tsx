/**
 * Menu's divider entry: the standalone Divider in the menu's measurement padding.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/MenuTokens.kt
 */

import type { MenuDividerProps } from './types'

import { View } from 'nsh'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { Divider } from '../divider'

/** The divider's measurement padding and its inset to the item content edges. */
const DIVIDER_PADDING_V = 8
const DIVIDER_INSET_H = 12

export function MenuDivider(props: MenuDividerProps) {
  const md = useMaterialTheme()
  return (
    <View
      class={props.class}
      style={[
        {
          // Measurements only: thickness stays the standalone divider's. Color is the
          // baseline menu row (surface-variant), which the standalone divider's
          // outline-variant would paint darker; the deprecated row is not published.
          paddingTop: DIVIDER_PADDING_V,
          paddingBottom: DIVIDER_PADDING_V,
          paddingLeft: DIVIDER_INSET_H,
          paddingRight: DIVIDER_INSET_H,
        },
        props.style,
      ]}
    >
      <Divider
        testID={props.testID}
        onLayout={props.onLayout}
        style={{
          backgroundColor: md.sys.color.surfaceVariant(),
        }}
      />
    </View>
  )
}
