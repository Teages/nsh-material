/**
 * The modal range picker's action area: the divider above it and the caller's dismiss and confirm text
 * buttons, each present only when the caller supplied that action.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {DateRangePicker,DateRangeInput,DateInput,DatePicker}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/DatePickerModalTokens.kt
 */

import { View } from 'nsh'
import { Button } from '../button'
import { GRID_HORIZONTAL_PADDING } from '../date-picker'
import { Divider } from '../divider'

export function RangeDialogActions(props: {
  testID?: string
  dismiss?: { label: string, onPress?: () => void }
  confirm?: { label: string, onPress: () => void }
  /** The draft validates: the confirm button enables. */
  canConfirm: boolean
  onDismiss: () => void
  onConfirm: () => void
}) {
  return (
    <>
      <Divider
        testID={props.testID
          ? `${props.testID}-divider`
          : undefined}
        style={{
          marginLeft: GRID_HORIZONTAL_PADDING,
          marginRight: GRID_HORIZONTAL_PADDING,
        }}
      />
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'flex-end',
          columnGap: 8,
          paddingLeft: GRID_HORIZONTAL_PADDING,
          paddingRight: GRID_HORIZONTAL_PADDING,
          paddingTop: 8,
          paddingBottom: 8,
        }}
      >
        {props.dismiss === undefined
          ? null
          : (
              <Button
                variant="text"
                size="sm"
                label={props.dismiss.label}
                onPress={() => {
                  props.dismiss?.onPress?.()
                  props.onDismiss()
                }}
                testID={props.testID
                  ? `${props.testID}-dismiss`
                  : undefined}
              />
            )}
        {props.confirm === undefined
          ? null
          : (
              <Button
                variant="text"
                size="sm"
                label={props.confirm.label}
                disabled={!props.canConfirm}
                onPress={props.onConfirm}
                testID={props.testID
                  ? `${props.testID}-confirm`
                  : undefined}
              />
            )}
      </View>
    </>
  )
}
