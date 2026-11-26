/**
 * The determinate wavy linear bar: the value-driven wave over its track, with the stop dot at the track's end.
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
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { amplitudeEnvelope, sinNode, wavePhase } from './animated'
import { capForShape, drawColors } from './data'
import { fillStopMarker } from './draw'
import { clamp01, linearSegments, TWO_PI, wavyLinearGeometry } from './geometry'
import { PROGRESS_TOKENS } from './tokens'

export function DeterminateWavyLinear(
  props: ImplProps & {
    value: number
    height?: number
    stop: boolean
    amplitude?: number
    wavelength?: number
  },
) {
  const tokens = useCompTokens<ProgressTokenContract>('progressIndicator', PROGRESS_TOKENS)
  const md = useMaterialTheme()
  const phase = wavePhase()
  const env = amplitudeEnvelope(() => props.value, md)
  const height = () => props.height ?? tokens.linear.withWave.height()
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
        const base = wavyLinearGeometry(
          height(),
          props.amplitude ?? tokens.linear.activeIndicator.wave.amplitude(),
          props.wavelength ?? tokens.linear.activeIndicator.wave.wavelength(),
          true,
        )
        const g = {
          ...base,
          stroke: Math.max(
            2,
            Math.min(tokens.linear.activeIndicator.thickness(), base.height - 2 * base.amplitude),
          ),
        }
        const trackStroke = Math.max(
          2,
          Math.min(tokens.linear.track.thickness(), base.height - 2 * base.amplitude),
        )
        const mid = g.height / 2
        const seg = linearSegments(
          width,
          props.value,
          g.stroke,
          props.stop,
          {
            gap: tokens.linear.trackActiveIndicatorSpace(),
            stopSize: tokens.linear.stopIndicator.size(),
            trailingSpace: tokens.linear.stopIndicator.trailingSpace(),
          },
        )
        const k = TWO_PI / g.wavelength
        cx.lineJoin = 'round'
        if (colors.trackVisible && seg.frac < 1 && seg.trackStart < seg.barEnd - 0.5) {
          cx.lineCap = capForShape(tokens.track.shape())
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
          cx.lineWidth = g.stroke
          cx.strokeStyle = colors.ink
          cx.beginPath()
          const steps = Math.max(8, Math.ceil((seg.activeEnd - seg.activeStart) / 2))
          const amp = env.mul(g.amplitude)
          for (let i = 0; i <= steps; i++) {
            const x = seg.activeStart + ((seg.activeEnd - seg.activeStart) * i) / steps
            const y = sinNode(phase.mul(-TWO_PI).add(k * x)).mul(amp).add(mid)
            if (i === 0) {
              cx.moveTo(x, y)
            }
            else {
              cx.lineTo(x, y)
            }
          }
          cx.stroke()
        }
      }}
    />
  )
}
