/**
 * The basic dialog's content slot: the body inside a supporting-text `<Text>` and the caller's form
 * beside it, both scrolling between the pinned headline and actions.
 *
 * References:
 * - .agents/skills/material-design/references/components/dialogs/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/DialogTokens.kt
 */

import type { DialogModel } from './model'

import { Scroll, Text, View } from 'nsh'

export function DialogContent(props: {
  model: DialogModel
  /** The card's own stack gap; the content keeps the same rhythm. */
  rowGap: number
}) {
  const { model, rowGap } = props
  const { props: dialogProps, tokens } = model

  return (
    <Scroll
      testID={model.id('content')}
      style={{ flexShrink: 1 }}
    >
      <View style={{ alignSelf: 'stretch', rowGap }}>
        {dialogProps.children != null
          ? (
              <Text
                style={[
                  tokens.supportingText.type(),
                  {
                    color: tokens.supportingText.color(),
                  },
                ]}
              >
                {dialogProps.children}
              </Text>
            )
          : null}
        {dialogProps.form ?? null}
      </View>
    </Scroll>
  )
}
