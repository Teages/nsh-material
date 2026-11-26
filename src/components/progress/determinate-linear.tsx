/**
 * The determinate linear bar: the active span over its track, with the stop dot at the track's end.
 *
 * References:
 * - .agents/skills/material-design/references/components/progress-indicators/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ProgressIndicator,WavyProgressIndicator}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {ProgressIndicator,LinearProgressIndicator,CircularProgressIndicator}Tokens.kt
 */

import type { ProgressTokenContract } from './tokens'
import type { ImplProps } from './types'
import { Canvas } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { capForShape, drawColors } from './data'
import { fillStopMarker } from './draw'
import { clamp01, linearSegments } from './geometry'
import { PROGRESS_TOKENS } from './tokens'

export function DeterminateLinear(
  props: ImplProps & { value: number, height?: number, stop: boolean },
) {
  const tokens = useCompTokens<ProgressTokenContract>('progressIndicator', PROGRESS_TOKENS)
  const height = () => props.height ?? tokens.linear.height()
  return (
    <Canvas
      testID={props.testID}
      role="progressbar"
      accessibilityLabel={props.accessibilityLabel ?? 'Loading'}
      accessibilityValue={{
        min: 0,
        max: 100,
        now: Math.round(clamp01(props.value) * 100),
      }}
      class={`w-full ${props.class ?? ''}`}
      style={{
        height: height(),
        ...props.style,
      }}
      draw={(cx, { width }) => {
        const colors = drawColors(props, tokens)
        const h = height()
        const mid = h / 2
        const activeStroke = props.height ?? tokens.linear.activeIndicator.thickness()
        const trackStroke = props.height ?? tokens.linear.track.thickness()
        const seg = linearSegments(
          width,
          props.value,
          activeStroke,
          props.stop,
          {
            gap: tokens.linear.trackActiveIndicatorSpace(),
            stopSize: tokens.linear.stopIndicator.size(),
            trailingSpace: tokens.linear.stopIndicator.trailingSpace(),
          },
        )
        cx.lineCap = capForShape(tokens.track.shape())
        if (colors.trackVisible && seg.frac < 1 && seg.trackStart < seg.barEnd - 0.5) {
          cx.lineWidth = trackStroke
          cx.strokeStyle = colors.track
          cx.beginPath()
          cx.moveTo(seg.trackStart, mid)
          cx.lineTo(seg.barEnd, mid)
          cx.stroke()
        }
        if (props.stop && seg.frac < 1) {
          cx.fillStyle = colors.stop
          fillStopMarker(cx, seg.stopCenterX, mid, seg.stopRadius, tokens.stopIndicator.shape())
        }
        if (seg.frac > 0) {
          cx.lineCap = capForShape(tokens.activeIndicator.shape())
          cx.lineWidth = activeStroke
          cx.strokeStyle = colors.ink
          cx.beginPath()
          cx.moveTo(seg.activeStart, mid)
          cx.lineTo(seg.activeEnd, mid)
          cx.stroke()
        }
      }}
    />
  )
}
