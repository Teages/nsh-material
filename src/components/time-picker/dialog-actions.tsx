/**
 * The time dialog's action row: the visible Cancel and the confirm that commits the draft.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { TimePickerDialogModel } from './dialog-model'

import { View } from 'nsh'
import { Button } from '../button'
import { DIALOG_ACTIONS_GAP } from './constants'

export function TimePickerDialogActions(props: { model: TimePickerDialogModel }) {
  const m = props.model
  return (
    <>
      {m.cancelVisible() || m.props.confirm != null
        ? (
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', columnGap: DIALOG_ACTIONS_GAP }}>
              {m.cancelVisible()
                ? (
                    /* The Cancel text button: it dismisses through the family
                       path and never commits the draft. */
                    <Button
                      variant="text"
                      size="sm"
                      label={m.cancelLabel()}
                      onPress={m.cancelPress}
                      testID={m.props.testID
                        ? `${m.props.testID}-cancel`
                        : undefined}
                    />
                  )
                : null}
              {m.props.confirm != null
                ? (
                    <Button
                      variant="text"
                      size="sm"
                      label={m.props.confirm.label}
                      disabled={!m.draftValid()}
                      onPress={m.commit}
                      testID={m.props.testID
                        ? `${m.props.testID}-confirm`
                        : undefined}
                    />
                  )
                : null}
            </View>
          )
        : null}
    </>
  )
}
