/**
 * The basic dialog's headline slot: headline-small, centered when an icon sits above it.
 *
 * References:
 * - .agents/skills/material-design/references/components/dialogs/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/DialogTokens.kt
 */

import type { DialogModel } from './model'

import { Text, View } from 'nsh'

function toAlign(a: 'center' | 'start'): 'center' | 'flex-start' {
  return a === 'center'
    ? 'center'
    : 'flex-start'
}

export function DialogHeadline(props: { model: DialogModel }) {
  const { model } = props
  const { props: dialogProps, tokens } = model

  return (
    <View
      testID={model.id('headline')}
      style={{
        alignSelf: toAlign(dialogProps.icon != null
          ? 'center'
          : 'start'),
      }}
    >
      <Text
        style={[
          tokens.headline.type(),
          {
            color: tokens.headline.color(),
          },
        ]}
      >
        {dialogProps.headline}
      </Text>
    </View>
  )
}
