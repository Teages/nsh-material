/**
 * The clock face: the canvas with the phase's numbers as 48×48 pressable views on top, plus the
 * selector handle layer. The face OWNS the responder (and the scroll pan gate), so a press on a
 * number reaches the number and everything else reaches the face; the gesture maps every pointer
 * from page coordinates against the face's measured origin. The phase-dependent layers swap
 * through the DefaultEffects crossfade.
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
import type { TimePickerPhase } from './types'

import { Canvas, effect, LayoutAnimation, View } from 'nsh'
import { layoutAnimationAllowed } from '../../foundation/motion'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { drawTimeDialFace, drawTimeDialTrack } from './dial-draw'
import { TimePickerDialHandle } from './dial-handle'
import { TimePickerDialLabel } from './dial-label'
import { dialLabels } from './dial-labels'
import { dialFaceHour } from './dial-math'
import { dialPhaseLayout } from './layout'
import { createTimePickerLabelFocus } from './picker-gesture'

/** One phase's face content: selector track, numbered targets and selector handle. */
function TimePickerDialPhase(props: {
  model: TimePickerModel
  gesture: TimePickerGesture
  phase: TimePickerPhase
}) {
  const m = props.model
  const phase = props.phase
  const focus = createTimePickerLabelFocus(m)
  const drawTrack = (cx: CanvasRenderingContext2D, size: { width: number, height: number }) => {
    drawTimeDialTrack(cx, size, {
      dialSize: m.dialSize(),
      colors: m.c(),
      dim: m.dim,
      phase,
      value: phase === 'hour'
        ? m.hour()
        : m.minute(),
      variant: m.variant(),
      trackWidth: m.tokens.clockDial.selector.track.container.width(),
      handleRadius: m.tokens.clockDial.selector.handle.container.size() / 2,
    })
  }
  return (
    <View
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: m.dialSize(),
        height: m.dialSize(),
        pointerEvents: 'box-none',
      }}
    >
      <Canvas
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: m.dialSize(),
          height: m.dialSize(),
          pointerEvents: 'none',
        }}
        draw={drawTrack}
      />
      {dialLabels(phase, m.variant()).map((label, index) => (
        <TimePickerDialLabel model={m} gesture={props.gesture} focus={focus} label={label} index={index} />
      ))}
      <TimePickerDialHandle model={m} phase={phase} />
    </View>
  )
}

export function TimePickerDial(props: { model: TimePickerModel, gesture: TimePickerGesture }) {
  const m = props.model
  const md = useMaterialTheme()

  // AndroidX Crossfades the clock face on DefaultEffects when the phase flips;
  // the layout animation leads the commit that swaps the phase layers.
  let announcedPhase = m.phase()
  effect(() => {
    const next = m.phase()
    if (next === announcedPhase)
      return
    announcedPhase = next
    if (layoutAnimationAllowed())
      LayoutAnimation.configureNext(dialPhaseLayout(md))
  })

  const drawFace = (cx: CanvasRenderingContext2D, size: { width: number, height: number }) => {
    drawTimeDialFace(cx, size, {
      dialSize: m.dialSize(),
      colors: m.c(),
      dim: m.dim,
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
      ref={node => props.gesture.attachFace(node)}
      role="group"
      accessibilityLabel={faceA11y()}
      // panActivation lets the PLATFORM claim the drag on the main thread once
      // the finger travels (10 points, any direction), so a scroll view around
      // the picker cannot take the gesture first (touch-and-gestures.md §Pans
      // inside scroll views), including a drag that starts on a number label.
      // The face OWNS the responder so label-start drags bubble to it and
      // the gesture maps pointer events from dial-relative page coordinates.
      panActivation={{}}
      {...props.gesture.responders}
      style={{
        position: 'relative',
        width: m.dialSize(),
        height: m.dialSize(),
      }}
    >
      <Canvas
        testID={m.idOf('dial')}
        style={{
          width: m.dialSize(),
          height: m.dialSize(),
          pointerEvents: 'none',
        }}
        draw={drawFace}
      />
      <Each of={m.phase() === 'hour'
        ? [`hour:${m.variant()}`]
        : []}
      >
        {() => <TimePickerDialPhase model={m} gesture={props.gesture} phase="hour" />}
      </Each>
      <Each of={m.phase() === 'minute'
        ? [`minute:${m.variant()}`]
        : []}
      >
        {() => <TimePickerDialPhase model={m} gesture={props.gesture} phase="minute" />}
      </Each>
    </View>
  )
}
