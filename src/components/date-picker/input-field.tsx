/**
 * The Date Picker family's visual text field over a shared date-input state; blur canonicalizes the
 * display, Enter is the caller's.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DateInput,DatePickerDialog}.kt
 */

import type { InputRef } from 'nsh'
import type { DateInputState } from './input-state'

import { TextField } from '../text-field'

export function DateInputField(props: {
  state: DateInputState
  label?: string
  placeholder?: string
  helperText?: string
  accessibilityLabel?: string
  autoFocus?: boolean
  inputRef?: (node: InputRef) => void
  onFocusChange?: (focused: boolean) => void
  /** A press anywhere on the field after it focused the input. */
  onPress?: () => void
  testID?: string
}) {
  const label = props.label ?? 'Date'
  const helper = props.helperText
  return (
    <TextField
      variant="outlined"
      label={label}
      accessibilityLabel={props.accessibilityLabel ?? label}
      placeholder={props.placeholder}
      {...(props.autoFocus === undefined
        ? {}
        : { autoFocus: props.autoFocus })}
      // TODO(nsh): an undefined `ref` is not a no-op ("no setter for property") — remove when it is.
      {...(props.inputRef === undefined
        ? {}
        : { inputRef: props.inputRef })}
      value={props.state.text()}
      onChange={({ value: raw }) => props.state.setText(raw)}
      error={props.state.errorText() != null}
      supportingText={props.state.errorText() ?? helper}
      // Leaving the field writes the canonical display (never before); the caller's own commit runs after.
      onFocusChange={(focused) => {
        if (!focused)
          props.state.canonicalize()
        props.onFocusChange?.(focused)
      }}
      onPress={props.onPress}
      testID={props.testID}
    />
  )
}
