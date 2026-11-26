/**
 * The date dialogs' action area: the divider above it and the cancel/confirm text buttons, both
 * present only when the caller supplies a commit action.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {DatePickerDialog,DateInput}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{DatePickerModal,DateInputModal}Tokens.kt
 */

import { View } from 'nsh'
import { Button } from '../button'
import { Divider } from '../divider'

export function DatePickerDialogActions(props: {
  testID?: string
  confirm?: { label: string, onPress: () => void }
  disabled: boolean
  onCancel: () => void
  onConfirm: () => void
  /** The divider and button row's side inset (12 on the calendar card, 24 on the input card). */
  inset: number
  /** The bottom padding the input card's row carries (12 there, none on the calendar card). */
  paddingBottom?: number
}) {
  return (
    <>
      {/* The dialog's divider above the actions, only when a confirm action exists. */}
      {props.confirm != null
        ? (
            // NOTE: padding, not Divider margins — a 100% rule plus margins overflows the end corner.
            <View style={{
              paddingLeft: props.inset,
              paddingRight: props.inset,
            }}
            >
              <Divider
                testID={props.testID
                  ? `${props.testID}-divider`
                  : undefined}
              />
            </View>
          )
        : null}
      {props.confirm != null
        ? (
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'flex-end',
                columnGap: 8,
                paddingLeft: props.inset,
                paddingRight: props.inset,
                paddingTop: 8,
                ...(props.paddingBottom === undefined
                  ? {}
                  : { paddingBottom: props.paddingBottom }),
              }}
            >
              <Button
                variant="text"
                size="sm"
                label="Cancel"
                onPress={props.onCancel}
                testID={props.testID
                  ? `${props.testID}-cancel`
                  : undefined}
              />
              <Button
                variant="text"
                size="sm"
                label={props.confirm.label}
                disabled={props.disabled}
                onPress={props.onConfirm}
                testID={props.testID
                  ? `${props.testID}-confirm`
                  : undefined}
              />
            </View>
          )
        : null}
    </>
  )
}
