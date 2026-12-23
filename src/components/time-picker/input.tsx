/**
 * `TimeInput` — the MD3 text-entry time picker: the filled hh/mm field pair, the 12h AM/PM
 * selector, the +/- minute steppers and the supporting/error line.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { TimeInputTokenContract, TimePickerTokenContract } from './tokens'
import type { TimeInputProps } from './types'

import { Text, View } from 'nsh'
import { InternalGlyph } from '../../foundation/internal-glyph'
import { withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { IconButton } from '../button'
import { CONTROL_TARGET, DISABLED_CONTENT_OPACITY, SUPPORTING_TEXT_TOP_GAP } from './constants'
import { TimeInputField } from './input-field'
import { createTimeInputModel } from './input-model'
import { TimeInputPeriod } from './input-period'
import {
  TIME_INPUT_TOKEN_NAME,
  TIME_INPUT_TOKENS,
  TIME_PICKER_TOKEN_NAME,
  TIME_PICKER_TOKENS,
} from './tokens'

/** The MD3 time input: the filled hh/mm field pair, the 12h AM/PM selector and the steppers. */
export function TimeInput(props: TimeInputProps) {
  const tokens = useCompTokens<TimeInputTokenContract>(TIME_INPUT_TOKEN_NAME, TIME_INPUT_TOKENS)
  const pickerTokens = useCompTokens<TimePickerTokenContract>(
    TIME_PICKER_TOKEN_NAME,
    TIME_PICKER_TOKENS,
  )
  const model = createTimeInputModel(props, tokens, pickerTokens)
  const pcs = () => model.pcs()
  const contentOpacity = () =>
    model.props.disabled
      ? withAlpha(pcs().inputSeparator, DISABLED_CONTENT_OPACITY)
      : pcs().inputSeparator
  const removeIcon = <InternalGlyph name="remove" size={18} />
  const addIcon = <InternalGlyph name="add" size={18} />

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        { flexDirection: 'column' },
        props.style,
      ]}
    >
      {props.label != null
        ? (
            <Text
              style={[
                tokens.headline.type(),
                { color: pcs().inputHeadline, marginBottom: 8 },
              ]}
            >
              {props.label}
            </Text>
          )
        : null}
      <View style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        rowGap: 8,
      }}
      >
        <TimeInputField
          model={model}
          text={() => model.hhText()}
          onDigit={model.setHourText}
          focused={() => model.hourFocused()}
          onFocusChange={next => model.hourFocused.set(next)}
          blur={model.blurHour}
          // Return key walks hh → mm; mm's return blurs.
          submit={model.focusMinute}
          nodeRef={(node) => {
            props.initialFocusRef?.(node)
          }}
          placeholder="hh"
          a11y={model.hourA11y}
          testID={props.testID
            ? `${props.testID}-hour`
            : undefined}
        />
        <View
          testID={props.testID
            ? `${props.testID}-separator`
            : undefined}
          style={{
            width: model.pm().sepW,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text
            style={{
              textAlign: 'center',
              ...tokens.timeInputField.separator.type(),
              color: contentOpacity(),
            }}
          >
            :
          </Text>
        </View>
        <TimeInputField
          model={model}
          text={() => model.mmText()}
          onDigit={model.setMinuteText}
          focused={() => model.mmFocused()}
          onFocusChange={next => model.mmFocused.set(next)}
          blur={model.blurMinute}
          nodeRef={model.setMinuteNode}
          placeholder="mm"
          a11y={model.minuteA11y}
          testID={props.testID
            ? `${props.testID}-minute`
            : undefined}
        />
        {model.is12()
          ? <TimeInputPeriod model={model} />
          : null}
        {props.steppers !== false
          ? (
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                columnGap: 4,
                marginLeft: 8,
              }}
              >
                <IconButton
                  variant="standard"
                  icon={removeIcon}
                  accessibilityLabel={`Decrease ${model.groupLabel()} by ${model.step()} ${model.step() === 1
                    ? 'minute'
                    : 'minutes'}`}
                  disabled={props.disabled}
                  onPress={() => model.stepBy(-1)}
                  style={{ width: CONTROL_TARGET, height: CONTROL_TARGET }}
                  testID={props.testID
                    ? `${props.testID}-step-down`
                    : undefined}
                />
                <IconButton
                  variant="standard"
                  style={{ width: CONTROL_TARGET, height: CONTROL_TARGET }}
                  icon={addIcon}
                  accessibilityLabel={`Increase ${model.groupLabel()} by ${model.step()} ${model.step() === 1
                    ? 'minute'
                    : 'minutes'}`}
                  disabled={props.disabled}
                  onPress={() => model.stepBy(1)}
                  testID={props.testID
                    ? `${props.testID}-step-up`
                    : undefined}
                />
              </View>
            )
          : null}
      </View>
      {model.invalid()
        ? (
            <View
              testID={props.testID
                ? `${props.testID}-error`
                : undefined}
              style={{ marginTop: SUPPORTING_TEXT_TOP_GAP }}
            >
              <Text
                style={[
                  tokens.timeInputField.supportingText.type(),
                  { color: pcs().inputSupportingError },
                ]}
              >
                {`Enter a valid time: ${model.is12()
                  ? 'hour 1–12'
                  : 'hour 0–23'}, minute 0–59.`}
              </Text>
            </View>
          )
        : props.supportingText != null
          ? (
              <Text
                style={[
                  tokens.timeInputField.supportingText.type(),
                  {
                    color: props.error
                      ? pcs().inputSupportingError
                      : pcs().inputSupporting,
                    marginTop: SUPPORTING_TEXT_TOP_GAP,
                  },
                ]}
              >
                {props.supportingText}
              </Text>
            )
          : null}
    </View>
  )
}
