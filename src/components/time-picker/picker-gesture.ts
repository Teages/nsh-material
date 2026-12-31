/**
 * TimePicker's dial input layer: the face responder's tap-vs-drag bookkeeping, the three
 * selection entrances (tap, drag, pressed number) and the dial numbers' roving arrow-key focus.
 * It writes the model's signals and reports through the caller's props; the display toggles read
 * the value off the model, so there is no buffer to keep in step.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { GestureResponderEvent, ViewRef } from 'nsh'
import type { RovingItemProps } from '../../foundation/roving-focus'
import type { DialLabel } from './dial-labels'
import type { TimePickerModel } from './picker-model'
import type { TimePickerPhase } from './types'
import { rovingFocus, rovingWebHandoff } from '../../foundation/roving-focus'
import { dialLabels } from './dial-labels'
import { dialHourFromSector, dialRingFromPoint, dialValueFromPoint } from './dial-math'

/** The active face's roving label focus: one Tab stop, arrow keys around the face. */
export interface TimePickerLabelFocus {
  labelStop: (index: number) => boolean
  labelProps: (index: number) => RovingItemProps
}

/**
 * Builds the active face's roving label focus. Called from the mounted phase layer: a phase or
 * variant flip replaces the label set and remounts that layer, so the new face starts with its
 * first number as the one Tab stop (no focus-latch reset through an effect signal write).
 */
export function createTimePickerLabelFocus(model: TimePickerModel): TimePickerLabelFocus {
  const activeLabels = () => dialLabels(model.phase(), model.variant())
  const labelKey = (label: DialLabel) => `${label.phase}-${label.ring}-${label.value}`
  const roving = rovingFocus({
    count: () => activeLabels().length,
    id: (index) => {
      const label = activeLabels()[index]
      return label === undefined
        ? undefined
        : labelKey(label)
    },
    orientation: 'grid',
    wrap: true,
    disabled: () => model.props.disabled === true,
  })
  const handoff = rovingWebHandoff(roving)
  return {
    labelStop: index => roving.isStop(index),
    labelProps: index => handoff.itemProps(index),
  }
}

export function createTimePickerGesture(model: TimePickerModel) {
  // Dial numbers form ONE roving Tab stop per phase: the arrow keys move the
  // keyboard focus around the active face (wrapping like androidx's focus loop),
  // while Enter/Space still selects the focused number through `onPress`.

  // Drag bookkeeping (plain closure state, not reactive: it only decides
  // tap-vs-drag on release).
  let pressOrigin: { x: number, y: number } | null = null
  let pressMoved = false
  let pressPhase: TimePickerPhase = 'hour'
  // A responder event's locationX/Y are relative to the view the finger went
  // down on (a number label), so the dial maps every point from pageX/pageY
  // against the face's measured page origin instead.
  let faceNode: ViewRef | undefined
  let faceOrigin = { x: 0, y: 0 }
  let faceMeasured = false
  const refreshFaceOrigin = () => {
    const node = faceNode
    if (!node)
      return
    void node.measure().then((m) => {
      if (!m)
        return
      faceOrigin = m.pagePosition
      faceMeasured = true
    })
  }
  const localPoint = (e: GestureResponderEvent) => faceMeasured
    ? { x: e.pageX - faceOrigin.x, y: e.pageY - faceOrigin.y }
    : { x: e.locationX, y: e.locationY }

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
      return
    }
    model.setMinute(dialValueFromPoint(dx, dy, 'minute', 'tick'))
  }

  const dragPoint = (dx: number, dy: number) => {
    if (model.props.disabled)
      return
    if (model.phase() === 'hour') {
      model.setHour(hourFromPoint(dx, dy, 'precise'))
      return
    }
    model.setMinute(dialValueFromPoint(dx, dy, 'minute', 'precise'))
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
      return
    }
    model.setMinute(label.value)
  }

  const responders = {
    onStartShouldSetResponder: () => {
      refreshFaceOrigin()
      return !model.props.disabled
    },
    onResponderGrant: (e: GestureResponderEvent) => {
      refreshFaceOrigin()
      const at = localPoint(e)
      pressOrigin = { x: at.x, y: at.y }
      pressPhase = model.phase()
      pressMoved = false
    },
    onResponderMove: (e: GestureResponderEvent) => {
      if (pressOrigin === null)
        return
      const at = localPoint(e)
      const dx = at.x - model.dialSize() / 2
      const dy = at.y - model.dialSize() / 2
      if (!pressMoved) {
        // A little travel is still a tap (the platform's own slop is
        // wider); past it the gesture is a drag from the first pixel.
        pressMoved = Math.hypot(at.x - pressOrigin.x, at.y - pressOrigin.y) > 4
      }
      if (pressMoved)
        dragPoint(dx, dy)
    },
    onResponderRelease: (e: GestureResponderEvent) => {
      const origin = pressOrigin
      pressOrigin = null
      if (origin !== null && !pressMoved) {
        const at = localPoint(e)
        tapPoint(at.x - model.dialSize() / 2, at.y - model.dialSize() / 2)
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
    attachFace: (node: ViewRef) => {
      faceNode = node
      refreshFaceOrigin()
    },
    tapPoint,
    dragPoint,
    pressLabel,
  }
}

export type TimePickerGesture = ReturnType<typeof createTimePickerGesture>
