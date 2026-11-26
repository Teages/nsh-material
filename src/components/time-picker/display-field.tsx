/**
 * One dial display field: the token-row field box around a REAL text input. Tab/pointer focus
 * selects the phase; typing edits the value inline.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { InputRef } from 'nsh'
import type { TimePickerFields } from './field-model'
import type { TimePickerModel } from './picker-model'
import type { TimePickerPhase } from './types'

import { View } from 'nsh'
import { Input } from 'nsh/base'
import { blend } from '../../foundation/style'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom, stateLayerOpacityFrom } from '../../foundation/token/read'

export function TimePickerDisplayField(props: {
  model: TimePickerModel
  fields: TimePickerFields
  field: TimePickerPhase
}) {
  const md = useMaterialTheme()
  const m = props.model
  const field = props.field

  /**
   * specs.md time-selector hover: an 8% state layer of the side's label color
   * over the container. Both the active and resting fields take it.
   */
  const displayHoverFill = (selected: boolean) => {
    const set = m.c()
    const container = selected
      ? set.timeSelectorSelectedContainer
      : set.timeSelectorUnselectedContainer
    const layer = selected
      ? set.timeSelectorSelectedLabel
      : set.timeSelectorUnselectedLabel
    if (typeof container !== 'string' || typeof layer !== 'string')
      return undefined
    return blend(container, layer, stateLayerOpacityFrom(md, 'hover'))
  }

  const active = () => m.phase() === field && !m.props.disabled

  return (
    <View
      style={{
        width: m.m().fieldW,
        height: m.m().fieldH,
        borderRadius: cornerRadiusFrom(md, m.m().shape, m.m().fieldH),
        backgroundColor: active()
          ? m.c().timeSelectorSelectedContainer
          : m.c().timeSelectorUnselectedContainer,
        alignItems: 'center',
        justifyContent: 'center',
      }}
      hoverStyle={
        m.props.disabled
          ? undefined
          : {
              backgroundColor: displayHoverFill(active()),
            }
      }
    >
      <Input
        ref={(node: InputRef) => {
          props.fields.setNode(field, node)
          if (m.phase() === field && node)
            m.props.activeFieldRef?.(node)
        }}
        value={props.fields.fieldText(field)()}
        onChange={({ value }) => props.fields.onFieldText(field, value)}
        onFocus={() => {
          props.fields.focusField(field)
        }}
        onBlur={() => {
          props.fields.blurField(field)
        }}
        onSubmit={() => {
          props.fields.submitField(field)
        }}
        submitBehavior="submit"
        keyboardType="number-pad"
        maxLength={2}
        disabled={m.props.disabled}
        readonly={m.props.disabled}
        accessibilityLabel={`${m.groupLabel()} — ${field === 'hour'
          ? 'hour'
          : 'minute'} ${m.displayText(field)}`}
        accessibilityState={{ selected: m.phase() === field, disabled: m.props.disabled }}
        testID={m.idOf(`${field}-field`)}
        style={{
          width: '100%',
          height: '100%',
          backgroundColor: 'transparent',
          textAlign: 'center',
          ...m.tokens.timeSelector.labelText.type(),
          color: m.dim(active()
            ? m.c().timeSelectorSelectedLabel
            : m.c().timeSelectorUnselectedLabel),
        }}
      />
    </View>
  )
}
