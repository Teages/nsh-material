/**
 * The determinate circular ring: the value's active arc over its track.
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
import { circularArcGeometry, clamp01 } from './geometry'
import { PROGRESS_TOKENS } from './tokens'

export function DeterminateRing(
  props: ImplProps & { value: number, size?: number, strokeWidth?: number },
) {
  const tokens = useCompTokens<ProgressTokenContract>('progressIndicator', PROGRESS_TOKENS)
  const size = () => props.size ?? tokens.circular.size()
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
      class={`shrink-0 ${props.class ?? ''}`}
      style={{
        width: size(),
        height: size(),
        ...props.style,
      }}
      draw={(cx) => {
        const colors = drawColors(props, tokens)
        const s = size()
        const activeStroke = props.strokeWidth ?? tokens.circular.activeIndicator.thickness()
        const trackStroke = tokens.circular.track.thickness()
        const arc = circularArcGeometry(
          s,
          props.value,
          activeStroke,
          tokens.circular.trackActiveIndicatorSpace(),
        )
        const c = arc.center
        const rad = Math.PI / 180
        if (arc.trackSweepDeg > 0.5) {
          cx.lineWidth = trackStroke
          cx.lineCap = capForShape(tokens.track.shape())
          cx.strokeStyle = colors.track
          cx.beginPath()
          cx.arc(c, c, arc.radius, arc.trackStartDeg * rad, (arc.trackStartDeg + arc.trackSweepDeg) * rad)
          cx.stroke()
        }
        if (arc.sweepDeg > 0) {
          cx.lineWidth = activeStroke
          cx.lineCap = capForShape(tokens.activeIndicator.shape())
          cx.strokeStyle = colors.ink
          cx.beginPath()
          cx.arc(c, c, arc.radius, arc.startDeg * rad, (arc.startDeg + arc.sweepDeg) * rad)
          cx.stroke()
        }
      }}
    />
  )
}
