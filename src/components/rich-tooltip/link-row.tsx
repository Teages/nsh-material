/**
 * The rich tooltip's inline link row: the action label's rows plus a house underline, a focus stop
 * between the body and the buttons that keeps the tooltip shown while it is used.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/{guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/RichTooltipTokens.kt
 */

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { RichTooltipActionLayers } from './data'
import type { RichTooltipTokenContract } from './tokens'

import { signal, Text, View } from 'nsh'
import { hitSlopForTarget } from '../../foundation/style'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { richTooltipFocusRing, richTooltipLinkLabelColor } from './data'
import { ACTION_MIN_HEIGHT } from './layout'

/** The inline link: the action label's rows plus a house underline (no link row exists). */
export function RichTooltipLinkRow(props: {
  label: string
  onPress: () => void
  tokens: ComponentTokenTree<RichTooltipTokenContract>
  layers: () => RichTooltipActionLayers
  onFocus: () => void
  onBlur: () => void
  testID?: string
}) {
  const md = useMaterialTheme()
  const focused = signal(false)
  const hovered = signal(false)
  return (
    <View
      role="link"
      accessibilityLabel={props.label}
      focusable
      hitSlop={hitSlopForTarget(ACTION_MIN_HEIGHT, ACTION_MIN_HEIGHT)}
      testID={props.testID}
      onPress={props.onPress}
      onMouseEnter={() => hovered.set(true)}
      onMouseLeave={() => hovered.set(false)}
      onFocus={() => {
        focused.set(true)
        props.onFocus()
      }}
      onBlur={() => {
        focused.set(false)
        props.onBlur()
      }}
      hoverStyle={{ backgroundColor: props.layers().hover }}
      // The focus layer and ring both follow `focus-visible:`: the focus a press
      // leaves behind draws neither.
      focusVisibleStyle={{
        backgroundColor: props.layers().focus,
        ...richTooltipFocusRing(md),
      }}
      style={{
        alignSelf: 'flex-start',
        marginTop: 8,
        marginBottom: 8,
        paddingLeft: 4,
        paddingRight: 4,
        borderRadius: 4,
      }}
    >
      <Text style={[
        props.tokens.action.labelText.type(),
        {
          color: richTooltipLinkLabelColor(props.tokens, {
            focused: focused(),
            hovered: hovered(),
          }),
          textDecorationLine: 'underline',
        },
      ]}
      >
        {props.label}
      </Text>
    </View>
  )
}
