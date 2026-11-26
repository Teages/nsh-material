/**
 * The Expressive vertical menu's section label row: a label and its optional supporting
 * text, with no role, press, focus or Tab stop.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/MenuTokens.kt
 */

import type { MenusTokenContract } from './tokens'
import type { MenuSectionLabelProps } from './types'

import { Text, View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { MenuContext } from './context'
import { MENUS_TOKEN_NAME, MENUS_TOKENS } from './tokens'

/** A section label row (Expressive anatomy elements 8/9): no role, press, focus or Tab stop. */
export function MenuSectionLabel(props: MenuSectionLabelProps) {
  const menus = useCompTokens<MenusTokenContract>(MENUS_TOKEN_NAME, MENUS_TOKENS)
  const menuCtx = MenuContext()
  const set = menus[menuCtx.color()]
  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          paddingLeft: menus.leadingSpace(),
          paddingRight: menus.trailingSpace(),
          paddingTop: 8,
          paddingBottom: 4,
          flexDirection: 'column',
          rowGap: 2,
        },
        props.style,
      ]}
    >
      <Text
        style={[
          menus.labelText.type(),
          {
            color: set.sectionLabelText(),
            numberOfLines: 1,
          },
        ]}
      >
        {props.label}
      </Text>
      {props.supportingText != null
        ? (
            <Text
              style={[
                menus.supportingText.type(),
                {
                  color: set.item.supportingText(),
                  numberOfLines: 1,
                },
              ]}
            >
              {props.supportingText}
            </Text>
          )
        : null}
    </View>
  )
}
