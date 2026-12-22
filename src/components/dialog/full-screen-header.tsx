/**
 * The full-screen dialog's 56dp header: the close icon, the title-large headline slot and the
 * end-side text action, in the header's own token row.
 *
 * References:
 * - .agents/skills/material-design/references/components/dialogs/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/DialogTokens.kt
 */

import type { FullScreenDialogModel } from './model'

import { Keyboard, Text, View } from 'nsh'
import { InternalGlyph } from '../../foundation/internal-glyph'
import { Button, IconButton } from '../button'
import { DialogActionTheme } from './action-theme'

// specs.md pads top/left/right 24dp, but a top pad would push the 40dp
// controls out of the 56dp header — so only the horizontal inset applies.
const HEADER_INSET = 24

/** The 56dp header: close icon, headline, text action. Its on-scroll rows have no channel and stay transcribed-not-applied. */
export function FullScreenHeader(props: { model: FullScreenDialogModel }) {
  const { model } = props
  const { props: dialogProps, tokens } = model
  const closeIcon = (
    <InternalGlyph
      name="close"
      size={tokens.header.icon.size()}
      color={tokens.header.icon.color()}
    />
  )

  return (
    <View
      testID={model.id('header')}
      style={{
        height: tokens.header.container.height(),
        alignSelf: 'stretch',
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: HEADER_INSET,
        paddingRight: HEADER_INSET,
        backgroundColor: tokens.header.container.color(),
        boxShadow: tokens.header.container.elevation().boxShadow ?? undefined,
      }}
    >
      <IconButton
        ref={node => (model.nodes.close = node)}
        variant="standard"
        icon={closeIcon}
        accessibilityLabel="Close"
        onPress={model.dismiss}
        testID={model.id('close')}
      />
      {dialogProps.headline != null
        ? (
            <View
              testID={model.id('headline')}
              style={{ flex: 1, justifyContent: 'center' }}
            >
              <Text
                style={[
                  tokens.header.headline.type(),
                  {
                    color: tokens.header.headline.color(),
                    numberOfLines: 1,
                  },
                ]}
              >
                {dialogProps.headline}
              </Text>
            </View>
          )
        : (
            <View style={{ flex: 1 }} />
          )}
      {dialogProps.confirm != null
        ? (
            <DialogActionTheme source={model.themeSource} action={tokens.header.action}>
              <Button
                ref={node => (model.nodes.confirm = node)}
                variant="text"
                size="sm"
                label={dialogProps.confirm.label}
                disabled={dialogProps.confirm.disabled}
                onPress={() => {
                  Keyboard.dismiss()
                  dialogProps.confirm?.onPress()
                }}
                // The text button's own alignSelf is flex-start, which in
                // this row pins the 40dp control to the top of the 56dp
                // header. Center it with the close icon and the title.
                style={{ alignSelf: 'center' }}
                testID={model.id('confirm')}
              />
            </DialogActionTheme>
          )
        : null}
    </View>
  )
}
