/**
 * The clock face: the canvas with the phase's numbers as 48×48 pressable views on top, plus the
 * selector handle layer. The face OWNS the responder, so a press on a number reaches the number and
 * everything else reaches the canvas, whose origin makes `locationX/Y` dial coordinates.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { CanvasRenderingContext2D } from 'nsh'
import type { TimePickerGesture } from './picker-gesture'
import type { TimePickerModel } from './picker-model'

import { Canvas, View } from 'nsh'
import { drawTimeDial } from './dial-draw'
import { TimePickerDialHandle } from './dial-handle'
import { TimePickerDialLabel } from './dial-label'
import { dialLabels } from './dial-labels'
import { dialFaceHour } from './dial-math'

export function TimePickerDial(props: { model: TimePickerModel, gesture: TimePickerGesture }) {
  const m = props.model
  const drawFace = (cx: CanvasRenderingContext2D, size: { width: number, height: number }) => {
    drawTimeDial(cx, size, {
      dialSize: m.dialSize(),
      colors: m.c(),
      dim: m.dim,
      phase: m.phase(),
      value: m.phase() === 'hour'
        ? m.hour()
        : m.minute(),
      variant: m.variant(),
      trackWidth: m.tokens.clockDial.selector.track.container.width(),
      handleRadius: m.tokens.clockDial.selector.handle.container.size() / 2,
      centerRadius: m.tokens.clockDial.selector.center.container.size() / 2,
    })
  }

  /** The live selection label the hub's a11y table asks the dial to read. */
  const faceA11y = () => {
    if (m.phase() === 'hour') {
      return `${m.groupLabel()} — hour ${m.is24()
        ? m.hour()
        : dialFaceHour(m.hour())} of ${m.is24()
        ? 24
        : 12}`
    }
    return `${m.groupLabel()} — minute ${m.minute()} of 60`
  }

  return (
    <View
      role="group"
      accessibilityLabel={faceA11y()}
      style={{
        width: m.dialSize(),
        height: m.dialSize(),
      }}
    >
      {/* panActivation lets the PLATFORM claim the drag on the main thread
          once the finger travels (10 points, any direction), so a scroll
          view around the picker cannot take the gesture first
          (touch-and-gestures.md §Pans inside scroll views). A tap never
          activates the pan and reaches `onPress`. */}
      <Canvas
        testID={m.idOf('dial')}
        style={{
          width: m.dialSize(),
          height: m.dialSize(),
        }}
        draw={drawFace}
        panActivation={{}}
        {...props.gesture.responders}
      />
      <If when={m.phase() === 'hour'}>
        {dialLabels('hour', m.variant()).map(label => (
          <TimePickerDialLabel model={m} gesture={props.gesture} label={label} />
        ))}
      </If>
      <If when={m.phase() === 'minute'}>
        {dialLabels('minute', m.variant()).map(label => (
          <TimePickerDialLabel model={m} gesture={props.gesture} label={label} />
        ))}
      </If>
      <TimePickerDialHandle model={m} />
    </View>
  )
}
