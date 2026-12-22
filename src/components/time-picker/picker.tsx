/**
 * `TimePicker` — the MD3 dial time picker: the display row, the 256dp clock face with its hour and
 * minute phases, the selector handle/track and 12 pressable numbers per ring.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { AmPm } from '../../foundation/time'
import type { TimeInputTokenContract, TimePickerTokenContract } from './tokens'
import type { TimePickerProps } from './types'

import { Text, View } from 'nsh'
import { from12h } from '../../foundation/time'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { HORIZONTAL_PERIOD_GAP, PERIOD_GAP, SUPPORTING_TEXT_TOP_GAP } from './constants'
import { TimePickerDial } from './dial-face'
import { dialFaceHour } from './dial-math'
import { TimePickerDisplayFields } from './display-fields'
import { PeriodSelector } from './period-selector'
import { createTimePickerGesture } from './picker-gesture'
import { createTimePickerModel } from './picker-model'
import {
  TIME_INPUT_TOKEN_NAME,
  TIME_INPUT_TOKENS,
  TIME_PICKER_TOKEN_NAME,
  TIME_PICKER_TOKENS,
} from './tokens'

export function TimePicker(props: TimePickerProps) {
  const tokens = useCompTokens<TimePickerTokenContract>(TIME_PICKER_TOKEN_NAME, TIME_PICKER_TOKENS)
  const inputTokens = useCompTokens<TimeInputTokenContract>(TIME_INPUT_TOKEN_NAME, TIME_INPUT_TOKENS)
  const md = useMaterialTheme()
  const model = createTimePickerModel(props, tokens, inputTokens)
  const gesture = createTimePickerGesture(model)

  /**
   * The period toggle keeps the 12h face's own half-day when it flips (the display toggles read
   * the hour off the model, so nothing else is kept in step).
   */
  const selectPeriod = (next: AmPm) => {
    model.period.set(next)
    model.setHour(from12h(dialFaceHour(model.hour()), next) ?? model.hour())
  }

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          flexDirection: 'column',
          alignItems: 'center',
          padding: model.m().padding,
          backgroundColor: model.m().contained
            ? model.c().container
            : undefined,
          borderRadius: model.m().contained
            ? cornerRadiusFrom(md, model.m().containerShape, 0)
            : undefined,
          ...(model.m().contained && model.m().containerElevation.boxShadow
            ? { boxShadow: model.m().containerElevation.boxShadow }
            : {}),
        },
        props.style,
      ]}
    >
      {props.label != null
        ? (
            <View style={{ alignSelf: 'stretch', marginBottom: 8 }}>
              <Text style={[
                tokens.headline.type(),
                {
                  color: model.dim(model.c().headline),
                },
              ]}
              >
                {props.label}
              </Text>
            </View>
          )
        : null}
      {/* The display row: hour + minute fields; in the VERTICAL form the
          12h period toggle rides beside them (52×80), in the HORIZONTAL
      form it is the 216×38 row UNDER them (the landscape display column). */}
      {model.horizontal()
        ? (
            <View
              testID={model.idOf('layout-horizontal')}
              style={{ flexDirection: 'row', alignItems: 'center' }}
            >
              <View style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                <TimePickerDisplayFields model={model} />
                <If when={!model.is24()}>
                  <View
                    testID={model.idOf('ampm-horizontal')}
                    style={{ paddingTop: HORIZONTAL_PERIOD_GAP }}
                  >
                    {/* No outline: the AM/PM toggle no longer renders a border (androidx
                        TimePicker.kt `periodSelectorBorderColor`: "no longer used"). */}
                    <PeriodSelector
                      value={model.period}
                      onSelect={selectPeriod}
                      disabled={props.disabled}
                      width={model.m().periodW}
                      height={model.m().periodH}
                      shape={model.m().periodShape}
                      colors={model.periodColors()}
                      labelType={() => tokens.periodSelector.labelText.type()}
                      horizontal
                      testID={model.idOf('ampm')}
                    />
                  </View>
                </If>
              </View>
              <View style={{ width: model.m().horizontalGap }} />
              <TimePickerDial model={model} gesture={gesture} />
            </View>
          )
        : (
            <View
              testID={model.idOf('layout-vertical')}
              style={{ alignItems: 'center' }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <TimePickerDisplayFields model={model} />
                <If when={!model.is24()}>
                  {/* No outline, as the horizontal form above. */}
                  <PeriodSelector
                    value={model.period}
                    onSelect={selectPeriod}
                    disabled={props.disabled}
                    width={model.m().periodW}
                    height={model.m().periodH}
                    shape={model.m().periodShape}
                    colors={model.periodColors()}
                    labelType={() => tokens.periodSelector.labelText.type()}
                    startGap={props.vibrant
                      ? tokens.vibrant.periodToggleLargePadding()
                      : PERIOD_GAP}
                    testID={model.idOf('ampm')}
                  />
                </If>
              </View>
              <View style={{ height: model.m().displayToDial }} />
              <TimePickerDial model={model} gesture={gesture} />
              <View style={{ height: model.m().bottomMargin }} />
            </View>
          )}
      {props.supportingText != null
        ? (
            <View style={{ alignSelf: 'stretch', marginTop: SUPPORTING_TEXT_TOP_GAP }}>
              <Text style={[
                tokens.supportingText.type(),
                {
                  color: model.dim(model.c().supporting),
                },
              ]}
              >
                {props.supportingText}
              </Text>
            </View>
          )
        : null}
    </View>
  )
}
