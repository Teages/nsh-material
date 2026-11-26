/**
 * Progress's canvas draw helpers: the stop-dot marker and a track fraction → x node.
 *
 * References:
 * - .agents/skills/material-design/references/components/progress-indicators/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ProgressIndicator,WavyProgressIndicator}.kt
 */

import type { AnimatedNode } from 'nsh'

import { TWO_PI } from './geometry'

/** The stop dot: `full` draws a circle, a `none` override the square marker (no current token uses it). */
export function fillStopMarker(
  cx: any,
  x: number,
  y: number,
  radius: number,
  shape: string,
): void {
  cx.beginPath()
  if (shape === 'full') {
    cx.arc(x, y, radius, 0, TWO_PI)
  }
  else {
    cx.rect(x - radius, y - radius, radius * 2, radius * 2)
  }
  cx.fill()
}

/** A track-segment fraction → x (shared by the indeterminate forms). */
export function atX(f: AnimatedNode, barStart: number, span: number): AnimatedNode {
  return f.mul(span).add(barStart)
}
