/**
 * TimeInput's filled field box: the state-coloured container around the real `<Input>` (hour or
 * minute), with the focus ring, hover layer and a select-all on focus.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { InputRef } from 'nsh'
import type { TimeInputModel } from './input-model'

import { View } from 'nsh'
import { Input } from 'nsh/base'
import { blend } from '../../foundation/style'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom, stateLayerOpacityFrom } from '../../foundation/token/read'
import { inputFieldFill, inputFieldLabelColor, inputFieldOutlineColor } from './data'
import { selectFieldContents } from './select-field'
import { timeInputFocusIndicator } from './tokens'

export interface TimeInputFieldProps {
  model: TimeInputModel
  text: () => string
  onDigit: (raw: string) => void
  focused: () => boolean
  onFocusChange: (next: boolean) => void
  blur: () => void
  submit?: () => void
  /** The field's node, for the caller's initial-focus channel. */
  nodeRef?: (node: InputRef) => void
  placeholder: string
  a11y: () => string
  testID: string | undefined
}

/** One filled field box (hour or minute): the container with the real <Input> inside. */
export function TimeInputField(props: TimeInputFieldProps) {
  const md = useMaterialTheme()
  const m = props.model
  const fieldRadius = () => cornerRadiusFrom(md, m.pm().shape, m.pm().fieldH)
  const focused = () => props.focused() && !m.props.disabled
  let fieldNode: InputRef | null = null
  return (
    <View
      testID={props.testID != null
        ? `${props.testID}-box`
        : undefined}
      // The box is the field's press target: a press on it focuses the Input inside. It is neither
      // a focus stop nor an element (the Input inside is both), and `focusable={false}` keeps a
      // press from blurring an input that already holds the focus.
      accessible={false}
      focusable={false}
      disabled={m.props.disabled}
      onPress={m.props.disabled
        ? undefined
        : () => fieldNode?.focus()}
      style={{
        width: m.pm().fieldW,
        cursor: m.props.disabled
          ? undefined
          : 'text',
        height: m.pm().fieldH,
        borderRadius: fieldRadius(),
        borderWidth: m.tokens.timeInputField.focus.outline.width(),
        borderColor: inputFieldOutlineColor(m.pcs(), {
          focused: focused(),
          error: m.props.error === true,
          disabled: m.props.disabled === true,
        }),
        backgroundColor: inputFieldFill(m.pcs(), {
          focused: focused(),
          error: m.props.error === true,
          disabled: m.props.disabled === true,
        }),
        alignItems: 'center',
        justifyContent: 'center',
        // This box is not the focus stop (the <Input> inside is), so it cannot carry
        // `focusVisibleStyle` and follows `focused()`: nsh shows `focus-visible` for an
        // editing Input however it was focused (`focus_shows`: `edits || keyboard_moves_focus()`).
        ...(focused()
          // eslint-disable-next-line no-restricted-syntax -- the box itself is no focus stop; the <Input> inside is, so it paints from `focused()`
          ? timeInputFocusIndicator(m.tokens)
          : {}),
      }}
      hoverStyle={
        m.props.disabled || focused()
          ? undefined
          : {
              backgroundColor: blend(
                m.pcs().inputFieldContainer,
                m.tokens.timeInputField.hover.stateLayer.color(),
                stateLayerOpacityFrom(md, 'hover'),
              ),
            }
      }
    >
      <Input
        // A function ref: the field keeps the node for its select-all and hands it on.
        ref={(node) => {
          fieldNode = node
          props.nodeRef?.(node)
        }}
        value={props.text()}
        onChange={({ value }) => props.onDigit(value)}
        onFocus={() => {
          props.onFocusChange(true)
          selectFieldContents(fieldNode, props.text().length)
        }}
        onBlur={props.blur}
        onSubmit={props.submit}
        placeholder={props.placeholder}
        keyboardType="number-pad"
        maxLength={2}
        disabled={m.props.disabled}
        readonly={m.props.disabled}
        accessibilityLabel={props.a11y()}
        testID={props.testID}
        style={{
          width: '100%',
          backgroundColor: 'transparent',
          textAlign: 'center',
          ...m.tokens.timeInputField.labelText.type(),
          color: inputFieldLabelColor(m.pcs(), {
            focused: focused(),
            disabled: m.props.disabled === true,
          }),
        }}
      />
    </View>
  )
}
