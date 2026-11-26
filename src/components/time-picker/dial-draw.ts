/**
 * The time dial's canvas drawing: the face circle, the 60-mark minute rim, the selector track and
 * the centre dot (androidx drawSelector) — the handle itself stays a view above the numbers.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{TimePicker,ScrollField}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {TimePicker,TimeInput}Tokens.kt
 */

import type { CanvasRenderingContext2D } from 'nsh'
import type { TimePickerColorSet } from './colors'
import type { TimePickerPhase, TimePickerVariant } from './types'
import { withAlpha } from '../../foundation/style'
import { DISABLED_CONTENT_OPACITY } from './constants'
import { DEG, DIAL_METRICS, dialPoint } from './dial-math'

/** One face paint: the resolved reads the canvas draws from (every read happens during `draw`). */
export interface DialFaceView {
  dialSize: number
  colors: TimePickerColorSet
  dim: (color: string) => string
  phase: TimePickerPhase
  value: number
  variant: TimePickerVariant
  trackWidth: number
  handleRadius: number
  centerRadius: number
}

/**
 * The face's own drawing: the circle, the 60-mark minute rim, the selector
 * track and centre dot (androidx drawSelector).
 */
export function drawTimeDial(
  cx: CanvasRenderingContext2D,
  size: { width: number, height: number },
  view: DialFaceView,
) {
  const set = view.colors
  const cx0 = size.width / 2
  const cy0 = size.height / 2
  cx.fillStyle = view.dim(set.dial)
  cx.beginPath()
  cx.arc(cx0, cy0, view.dialSize / 2, 0, Math.PI * 2)
  cx.fill()
  // The minute rim: 60 marks, every 5th emphasized (renderer decision).
  cx.fillStyle = withAlpha(set.dialUnselected, DISABLED_CONTENT_OPACITY)
  for (let i = 0; i < DIAL_METRICS.tickCount; i++) {
    const a = i * DIAL_METRICS.degreesPerMinute * DEG
    const major = i % DIAL_METRICS.tickEvery === 0
    cx.beginPath()
    cx.arc(
      cx0 + DIAL_METRICS.tickSize * Math.sin(a),
      cy0 - DIAL_METRICS.tickSize * Math.cos(a),
      major ? DIAL_METRICS.tickMajor : DIAL_METRICS.tickMinor,
      0,
      Math.PI * 2,
    )
    cx.fill()
  }
  // The selector track stops at the handle's edge. The handle itself is a view
  // above the numbers: drawing it here would leave the other ring's glyphs on
  // top of the circle.
  const at = dialPoint(view.phase, view.value, view.variant)
  const handle = view.handleRadius
  const len = Math.hypot(at.x, at.y) || 1
  const trackColor = view.dim(set.track)
  cx.strokeStyle = trackColor
  cx.lineWidth = view.trackWidth
  cx.lineCap = 'round'
  cx.beginPath()
  cx.moveTo(cx0, cy0)
  cx.lineTo(cx0 + at.x * (1 - handle / len), cy0 + at.y * (1 - handle / len))
  cx.stroke()
  cx.fillStyle = view.dim(set.center)
  cx.beginPath()
  cx.arc(cx0, cy0, view.centerRadius, 0, Math.PI * 2)
  cx.fill()
}
