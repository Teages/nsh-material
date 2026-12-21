/**
 * One dial display field: the token-row field box as a TOGGLE. Hub accessibility.md §Labeling
 * elements: "On dial time pickers, the fields are toggles, not directly editable text fields";
 * androidx `TimeSelector` is a selectable `Surface` whose click moves the selection. Tab reaches it
 * and Enter, Space or a press makes its phase the dial's ("Enter on the hour or minute field will
 * allow selection of specific numbers"); the value prints as text. Keyboard ENTRY is the input
 * picker's (`TimeInput`) — nothing here takes a keystroke.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { ViewRef } from 'nsh'
import type { TimePickerModel } from './picker-model'
import type { TimePickerPhase } from './types'

import { Text, View } from 'nsh'
import { createRipple } from '../../foundation/ripple'
import { blend } from '../../foundation/style'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom, stateLayerOpacityFrom } from '../../foundation/token/read'
import { dialLabelFocusRing } from './layout'

export function TimePickerDisplayField(props: {
  model: TimePickerModel
  field: TimePickerPhase
  /** Receives the toggle's node: the active field's is a host's initial-focus channel. */
  onNode: (field: TimePickerPhase, node: ViewRef) => void
}) {
  const md = useMaterialTheme()
  const m = props.model
  const field = props.field
  const ripple = createRipple()
  const disabled = () => m.props.disabled === true
  /** The toggle's selection: the dial's active phase (the a11y state follows it, disabled or not). */
  const selected = () => m.phase() === field
  /** The painted side: a disabled picker shows no active container, as before. */
  const active = () => selected() && !disabled()

  /**
   * The hover and focus layers over the side's container (specs.md time-selector states): the
   * side's label color at the state's opacity, blended over the container.
   */
  const layerFill = (state: 'hover' | 'focus') => {
    const set = m.c()
    const container = active()
      ? set.timeSelectorSelectedContainer
      : set.timeSelectorUnselectedContainer
    const layer = active()
      ? set.timeSelectorSelectedLabel
      : set.timeSelectorUnselectedLabel
    if (typeof container !== 'string' || typeof layer !== 'string')
      return undefined
    return blend(container, layer, stateLayerOpacityFrom(md, state))
  }
  /** The press feedback's one layer: the side's label at the pressed rate. */
  const inkLayer = () => ({
    color: m.dim(active()
      ? m.c().timeSelectorSelectedLabel
      : m.c().timeSelectorUnselectedLabel),
    opacity: stateLayerOpacityFrom(md, 'pressed'),
  })
  const labelColor = () => m.dim(active()
    ? m.c().timeSelectorSelectedLabel
    : m.c().timeSelectorUnselectedLabel)

  return (
    <View
      ref={node => props.onNode(field, node)}
      role="button"
      disabled={disabled()}
      accessibilityLabel={`${m.groupLabel()} — ${field === 'hour'
        ? 'hour'
        : 'minute'} ${m.displayText(field)}`}
      accessibilityState={{
        selected: selected(),
        disabled: disabled(),
      }}
      // androidx TimeSelector's onClick: only a different phase moves the selection, so the
      // active field's own press reports nothing.
      onPress={disabled()
        ? undefined
        : ripple.wrapOnPress(() => m.setPhase(field))}
      onPressDown={disabled()
        ? undefined
        : (e) => {
            ripple.touchProps.onPressDown(e)
          }}
      onPressUp={disabled()
        ? undefined
        : ripple.touchProps.onPressUp}
      onLayout={ripple.touchProps.onLayout}
      testID={m.idOf(`${field}-field`)}
      style={{
        width: m.m().fieldW,
        height: m.m().fieldH,
        borderRadius: cornerRadiusFrom(md, m.m().shape, m.m().fieldH),
        backgroundColor: active()
          ? m.c().timeSelectorSelectedContainer
          : m.c().timeSelectorUnselectedContainer,
        alignItems: 'center',
        justifyContent: 'center',
        // The pressed ink stays inside the field's rounded box.
        overflow: 'hidden',
      }}
      hoverStyle={disabled()
        ? undefined
        : {
            backgroundColor: layerFill('hover'),
          }}
      // The focus layer and the 3dp secondary ring both follow `focus-visible:`: the focus a
      // press leaves behind draws neither (the dial numbers' cue, `dialLabelFocusRing`).
      focusVisibleStyle={disabled()
        ? undefined
        : {
            backgroundColor: layerFill('focus'),
            ...dialLabelFocusRing(md),
          }}
    >
      {ripple.ink(inkLayer())}
      <Text
        style={[
          m.tokens.timeSelector.labelText.type(),
          {
            color: labelColor(),
          },
        ]}
      >
        {m.displayText(field)}
      </Text>
    </View>
  )
}
