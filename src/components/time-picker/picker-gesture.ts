/**
 * TimePicker's dial input layer: the canvas responder's tap-vs-drag bookkeeping and the three
 * selection entrances (tap, drag, pressed number). It writes the model's signals and the field
 * buffers, and reports through the caller's props.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { GestureResponderEvent } from 'nsh'
import type { DialLabel } from './dial-labels'
import type { TimePickerFields } from './field-model'
import type { TimePickerModel } from './picker-model'
import type { TimePickerPhase } from './types'
import { dialHourFromSector, dialRingFromPoint, dialValueFromPoint } from './dial-math'

export function createTimePickerGesture(model: TimePickerModel, fields: TimePickerFields) {
  // Drag bookkeeping (plain closure state, not reactive: it only decides
  // tap-vs-drag on release).
  let pressOrigin: { x: number, y: number } | null = null
  let pressMoved = false
  let pressPhase: TimePickerPhase = 'hour'

  /** The hour a dial sector selects (androidx onTap's ring rule included). */
  const hourFromPoint = (dx: number, dy: number, granularity: 'tick' | 'precise') =>
    dialHourFromSector(
      dialValueFromPoint(dx, dy, 'hour', granularity),
      dialRingFromPoint(dx, dy),
      model.variant(),
      model.period(),
    )

  const tapPoint = (dx: number, dy: number) => {
    if (model.props.disabled)
      return
    if (model.phase() === 'hour') {
      model.setHour(hourFromPoint(dx, dy, 'tick'))
      model.afterHourPick()
      fields.syncFieldText()
      return
    }
    model.setMinute(dialValueFromPoint(dx, dy, 'minute', 'tick'))
    fields.syncFieldText()
  }

  const dragPoint = (dx: number, dy: number) => {
    if (model.props.disabled)
      return
    if (model.phase() === 'hour') {
      model.setHour(hourFromPoint(dx, dy, 'precise'))
      fields.syncFieldText()
      return
    }
    model.setMinute(dialValueFromPoint(dx, dy, 'minute', 'precise'))
    fields.syncFieldText()
  }

  const pressLabel = (label: DialLabel) => {
    if (model.props.disabled)
      return
    if (label.phase === 'hour') {
      const sector = label.value % 12 === 0
        ? 12
        : label.value % 12
      model.setHour(dialHourFromSector(sector, label.ring, model.variant(), model.period()))
      model.afterHourPick()
      fields.syncFieldText()
      return
    }
    model.setMinute(label.value)
    fields.syncFieldText()
  }

  const responders = {
    onStartShouldSetResponder: () => !model.props.disabled,
    onResponderGrant: (e: GestureResponderEvent) => {
      pressOrigin = { x: e.locationX, y: e.locationY }
      pressPhase = model.phase()
      pressMoved = false
    },
    onResponderMove: (e: GestureResponderEvent) => {
      if (pressOrigin === null)
        return
      const dx = e.locationX - model.dialSize() / 2
      const dy = e.locationY - model.dialSize() / 2
      if (!pressMoved) {
        // A little travel is still a tap (the platform's own slop is
        // wider); past it the gesture is a drag from the first pixel.
        pressMoved = Math.hypot(e.locationX - pressOrigin.x, e.locationY - pressOrigin.y) > 4
      }
      if (pressMoved)
        dragPoint(dx, dy)
    },
    onResponderRelease: (e: GestureResponderEvent) => {
      const origin = pressOrigin
      pressOrigin = null
      if (origin !== null && !pressMoved) {
        tapPoint(e.locationX - model.dialSize() / 2, e.locationY - model.dialSize() / 2)
        return
      }
      if (pressMoved && pressPhase === 'hour')
        model.afterHourPick()
      pressMoved = false
    },
    onResponderTerminate: () => {
      pressOrigin = null
      pressMoved = false
    },
  }

  return {
    responders,
    tapPoint,
    dragPoint,
    pressLabel,
  }
}

export type TimePickerGesture = ReturnType<typeof createTimePickerGesture>
