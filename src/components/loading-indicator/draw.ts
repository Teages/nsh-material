/**
 * LoadingIndicator's shared canvas paint: both the morph and the determinate form fill and stroke
 * one centered, rotated, closed path in the same round-join stroke.
 *
 * References:
 * - .agents/skills/material-design/references/components/loading-indicator/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/LoadingIndicator.kt
 */

import type { AnimatedNode } from 'nsh'

import type { AnimatedColor } from '../../foundation/token/component-tokens'
import type { LoadingIndicatorShapeFrame } from './geometry'

/**
 * Paint the shape `trace` lays down, in the frame resolved for the drawn width: the fill and the
 * round-join stroke share one colour, and the path is translated to the canvas center and rotated
 * by `rotationRad`.
 */
export function paintShape(
  cx: any,
  frame: LoadingIndicatorShapeFrame,
  color: AnimatedColor,
  rotationRad: AnimatedNode | number,
  trace: (cx: any) => void,
): void {
  cx.fillStyle = color
  cx.strokeStyle = color
  cx.lineWidth = 2 * frame.corner
  cx.lineJoin = 'round'
  cx.save()
  cx.translate(frame.center, frame.center)
  cx.rotate(rotationRad)
  cx.beginPath()
  trace(cx)
  cx.closePath()
  cx.fill()
  cx.stroke()
  cx.restore()
}
