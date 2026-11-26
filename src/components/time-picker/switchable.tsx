/**
 * `SwitchableTimePicker` — one picker, both official modes: the dial, the text input and the
 * keyboard/clock IconButton that swaps them. The committed VALUE and the dial PHASE survive the swap.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { TimeInputTokenContract, TimePickerTokenContract } from './tokens'
import type { SwitchableTimePickerProps, TimePickerPhase } from './types'

import { effect, signal, Text, View } from 'nsh'
import { normalizeTime } from '../../foundation/time'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { IconButton } from '../button'
import { timePickerColors } from './colors'
import { CONTROL_TARGET } from './constants'
import { timePickerMetrics } from './data'
import { TimeInput } from './input'
import { TimePicker } from './picker'
import { ToggleGlyph } from './toggle-glyph'
import {
  TIME_INPUT_TOKEN_NAME,
  TIME_INPUT_TOKENS,
  TIME_PICKER_TOKEN_NAME,
  TIME_PICKER_TOKENS,
} from './tokens'

export function SwitchableTimePicker(props: SwitchableTimePickerProps) {
  const tokens = useCompTokens<TimePickerTokenContract>(TIME_PICKER_TOKEN_NAME, TIME_PICKER_TOKENS)
  const inputTokens = useCompTokens<TimeInputTokenContract>(TIME_INPUT_TOKEN_NAME, TIME_INPUT_TOKENS)
  const md = useMaterialTheme()
  const mode = signal<'dial' | 'input'>('dial')
  const committed = signal<string | undefined>(normalizeTime(props.value))
  const phase = signal<TimePickerPhase>('hour')
  let lastEmitted = normalizeTime(props.value)

  effect(() => {
    const next = props.mode
    if (next !== undefined && next !== mode())
      mode.set(next)
  })
  effect(() => {
    const norm = normalizeTime(props.value)
    if (norm === lastEmitted)
      return
    lastEmitted = norm
    committed.set(norm)
  })

  const commit = (next: string | undefined) => {
    lastEmitted = next
    committed.set(next)
    props.onChange?.(next)
  }
  const setMode = (next: 'dial' | 'input') => {
    if (mode() === next)
      return
    mode.set(next)
    props.onModeChange?.(next)
  }

  const m = () =>
    timePickerMetrics(
      { picker: tokens, input: inputTokens },
      {
        kind: 'dial',
        vibrant: props.vibrant,
        contained: props.contained,
        is24: (props.variant ?? 24) === 24,
      },
    )
  const c = () =>
    timePickerColors({ picker: tokens, input: inputTokens }, { vibrant: props.vibrant })

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          flexDirection: 'column',
          alignItems: 'stretch',
          padding: m().padding,
          backgroundColor: m().contained
            ? c().container
            : undefined,
          borderRadius: m().contained
            ? cornerRadiusFrom(md, m().containerShape, 0)
            : undefined,
          ...(m().contained && m().containerElevation.boxShadow
            ? { boxShadow: m().containerElevation.boxShadow }
            : {}),
        },
        props.style,
      ]}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginBottom: props.label != null
            ? 8
            : 0,
        }}
      >
        {props.label != null
          ? (
              <Text style={[
                tokens.headline.type(),
                { color: c().headline },
              ]}
              >{props.label}
              </Text>
            )
          : null}
      </View>
      <If when={mode() === 'dial'}>
        <TimePicker
          value={committed()}
          onChange={next => commit(next)}
          variant={props.variant}
          phase={phase()}
          onPhaseChange={next => phase.set(next)}
          autoSwitchToMinute={props.autoSwitchToMinute}
          disabled={props.disabled}
          vibrant={props.vibrant}
          contained={false}
          accessibilityLabel={props.accessibilityLabel}
          supportingText={props.supportingText}
          testID={props.testID
            ? `${props.testID}-clock`
            : undefined}
        />
      </If>
      <If when={mode() === 'input'}>
        <TimeInput
          value={committed()}
          onChange={next => commit(next)}
          variant={props.variant}
          disabled={props.disabled}
          vibrant={props.vibrant}
          accessibilityLabel={props.accessibilityLabel}
          supportingText={props.supportingText}
          steppers={false}
          testID={props.testID
            ? `${props.testID}-input`
            : undefined}
        />
      </If>
      {/* guidelines.md "Toggle between dial & input": the keyboard icon
          sits in the lower left. The 48dp frame is the hub target. */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'flex-start',
          marginTop: 8,
        }}
      >
        <IconButton
          variant="standard"
          disabled={props.disabled}
          style={{ width: CONTROL_TARGET, height: CONTROL_TARGET }}
          icon={(
            <ToggleGlyph
              name={mode() === 'dial'
                ? 'keyboard'
                : 'clock'}
              size={24}
            />
          )}
          accessibilityLabel={mode() === 'dial'
            ? 'Toggle input picker'
            : 'Toggle dial picker'}
          onPress={() => setMode(mode() === 'dial'
            ? 'input'
            : 'dial')}
          testID={props.testID
            ? `${props.testID}-toggle`
            : 'timepicker-toggle'}
        />
      </View>
    </View>
  )
}
