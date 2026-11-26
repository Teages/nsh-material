/**
 * The basic dialog's action row: the dismiss/confirm text Buttons in the host's projected action
 * theme, end-aligned under the optional divider.
 *
 * References:
 * - .agents/skills/material-design/references/components/dialogs/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/AlertDialog.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/DialogTokens.kt
 */

import type { DialogModel } from './model'

import { Keyboard, View } from 'nsh'
import { Button } from '../button'
import { DialogActionTheme } from './action-theme'

const ACTION_GAP = 8
/** body→actions 24dp = the 16dp row gap + this 8dp. */
const ACTION_EXTRA_SPACE_ABOVE = 8

export function DialogActions(props: { model: DialogModel }) {
  const { model } = props
  const { props: dialogProps, tokens } = model

  return (
    <DialogActionTheme source={model.themeSource} action={tokens.action}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'flex-end',
          columnGap: ACTION_GAP,
          paddingTop:
            !dialogProps.divider && (dialogProps.children != null || dialogProps.form != null)
              ? ACTION_EXTRA_SPACE_ABOVE
              : 0,
        }}
      >
        {dialogProps.dismiss != null
          ? (
              <Button
                ref={node => (model.nodes.dismiss = node)}
                variant="text"
                size="sm"
                label={dialogProps.dismiss.label}
                disabled={dialogProps.dismiss.disabled}
                onPress={() => {
                  Keyboard.dismiss()
                  dialogProps.dismiss?.onPress()
                }}
                testID={model.id('dismiss')}
              />
            )
          : null}
        {dialogProps.confirm != null
          ? (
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
                testID={model.id('confirm')}
              />
            )
          : null}
      </View>
    </DialogActionTheme>
  )
}
