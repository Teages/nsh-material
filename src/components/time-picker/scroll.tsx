/**
 * `TimeScroll` — the MD3 Expressive scroll time picker: two wheel fields, hours and minutes, in the
 * vibrant style, with the 12h period column when the clock needs it.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { CornerToken } from '../../foundation/token/keys'
import type { TimeInputTokenContract, TimePickerTokenContract } from './tokens'
import type { TimeScrollProps } from './types'

import { Text, View } from 'nsh'
import { withAlpha } from '../../foundation/style'
import { from12h } from '../../foundation/time'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { ScrollField } from '../scroll-field'
import {
  DISABLED_CONTENT_OPACITY,
  SCROLL_LABEL_TYPE_ROLE,
  SUPPORTING_TEXT_TOP_GAP,
} from './constants'
import { dialFaceHour } from './dial-math'
import { PeriodSelector } from './period-selector'
import { createTimeScrollModel } from './scroll-model'
import {
  TIME_INPUT_TOKEN_NAME,
  TIME_INPUT_TOKENS,
  TIME_PICKER_TOKEN_NAME,
  TIME_PICKER_TOKENS,
} from './tokens'

export function TimeScroll(props: TimeScrollProps) {
  const tokens = useCompTokens<TimePickerTokenContract>(TIME_PICKER_TOKEN_NAME, TIME_PICKER_TOKENS)
  const inputTokens = useCompTokens<TimeInputTokenContract>(TIME_INPUT_TOKEN_NAME, TIME_INPUT_TOKENS)
  const md = useMaterialTheme()
  const model = createTimeScrollModel(props, inputTokens, tokens)

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          flexDirection: 'column',
          alignItems: 'center',
          padding: props.contained === true
            ? model.m().padding
            : 0,
          backgroundColor: props.contained === true
            ? model.c().container
            : undefined,
          borderRadius: props.contained === true
            ? cornerRadiusFrom(md, model.m().containerShape, 0)
            : undefined,
          ...(props.contained === true && model.m().containerElevation.boxShadow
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
                { color: model.c().headline },
              ]}
              >{props.label}
              </Text>
            </View>
          )
        : null}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <ScrollField
          count={model.hourItems()}
          value={model.hourIndex()}
          onValueChange={index => model.setHour(model.hourFromIndex(index))}
          formatItem={index => String(model.hourAt(index))}
          itemHeight={model.itemH()}
          height={model.m().fieldH}
          width={model.m().fieldW}
          shape={tokens.vibrant.fieldShape() as CornerToken}
          containerColor={model.c().scrollContainer}
          contentColor={model.c().scrollContent}
          selectedContentColor={model.c().scrollSelectedContent}
          itemTypeRole={SCROLL_LABEL_TYPE_ROLE}
          selectedTypeRole={SCROLL_LABEL_TYPE_ROLE}
          selectedTypeSet="baseline"
          disabled={props.disabled}
          disabledContainerColor={model.c().scrollContainer}
          disabledContentColor={withAlpha(model.c().scrollContent, DISABLED_CONTENT_OPACITY)}
          disabledSelectedContentColor={withAlpha(model.c().scrollContent, DISABLED_CONTENT_OPACITY)}
          accessibilityLabel={`${model.groupLabel()} — hour`}
          testID={props.testID
            ? `${props.testID}-hour`
            : 'hour'}
        />
        <View style={{ width: model.m().sepW, alignItems: 'center', justifyContent: 'center' }}>
          <Text
            style={[
              tokens.timeSelector.separator.type(),
              { textAlign: 'center', color: model.c().inputSeparator },
            ]}
          >
            :
          </Text>
        </View>
        <ScrollField
          count={60}
          value={model.minuteValue()}
          onValueChange={model.setMinute}
          formatItem={index => String(index).padStart(2, '0')}
          itemHeight={model.itemH()}
          height={model.m().fieldH}
          width={model.m().fieldW}
          shape={tokens.vibrant.fieldShape() as CornerToken}
          containerColor={model.c().scrollContainer}
          contentColor={model.c().scrollContent}
          selectedContentColor={model.c().scrollSelectedContent}
          itemTypeRole={SCROLL_LABEL_TYPE_ROLE}
          selectedTypeRole={SCROLL_LABEL_TYPE_ROLE}
          selectedTypeSet="baseline"
          disabled={props.disabled}
          disabledContainerColor={model.c().scrollContainer}
          disabledContentColor={withAlpha(model.c().scrollContent, DISABLED_CONTENT_OPACITY)}
          disabledSelectedContentColor={withAlpha(model.c().scrollContent, DISABLED_CONTENT_OPACITY)}
          accessibilityLabel={`${model.groupLabel()} — minute`}
          testID={props.testID
            ? `${props.testID}-minute`
            : 'minute'}
        />
        <If when={!model.is24()}>
          {/* No outline: the AM/PM toggle no longer renders a border (androidx TimePicker.kt
              `periodSelectorBorderColor`: "no longer used"). */}
          <PeriodSelector
            value={model.period}
            onSelect={(next) => {
              model.period.set(next)
              model.setHour(from12h(dialFaceHour(model.hourValue()), next) ?? model.hourValue())
            }}
            disabled={props.disabled}
            width={model.m().periodW}
            height={model.m().periodH}
            shape={model.m().periodShape}
            colors={{
              selectedContainer: model.c().periodSelectedContainer,
              unselectedContainer: model.c().periodUnselectedContainer,
              selectedLabel: model.c().periodSelectedLabel,
              unselectedLabel: model.c().periodUnselectedLabel,
              outline: model.c().periodOutline,
            }}
            labelType={() => tokens.periodSelector.labelText.type()}
            startGap={tokens.vibrant.periodTogglePadding()}
            testID={props.testID
              ? `${props.testID}-ampm`
              : 'timepicker-ampm'}
          />
        </If>
      </View>
      {props.supportingText != null
        ? (
            <View style={{ alignSelf: 'stretch', marginTop: SUPPORTING_TEXT_TOP_GAP }}>
              <Text style={[
                tokens.supportingText.type(),
                { color: model.c().supporting },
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
