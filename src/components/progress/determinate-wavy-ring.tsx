/**
 * The determinate wavy ring: the value's wavy arc, the amplitude envelope and the gap-split track.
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
import { circularArcGeometry, clamp01, RING_SAMPLES_PER_WAVE, TWO_PI, wavyRingGeometry } from './geometry'
import { PROGRESS_TOKENS } from './tokens'

/** The determinate wavy arc: `value` of the ring, the amplitude envelope and the gap-split track. */
export function DeterminateWavyRing(
  props: ImplProps & {
    value: number
    size?: number
    strokeWidth?: number
    amplitude?: number
    waves?: number
    wavelength?: number
  },
) {
  const tokens = useCompTokens<ProgressTokenContract>('progressIndicator', PROGRESS_TOKENS)
  const md = useMaterialTheme()
  const phase = wavePhase()
  const env = amplitudeEnvelope(() => props.value, md)
  const geo = () =>
    wavyRingGeometry(
      props.size ?? tokens.circular.withWave.size(),
      props.strokeWidth ?? tokens.circular.activeIndicator.thickness(),
      props.amplitude ?? tokens.circular.activeIndicator.wave.amplitude(),
      props.waves,
      props.wavelength ?? tokens.circular.activeIndicator.wave.wavelength(),
    )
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
      style={{ width: geo().size, height: geo().size, ...props.style }}
      draw={(cx) => {
        const colors = drawColors(props, tokens)
        const { strokeWidth, amplitude, waves, radius: r } = geo()
        const size = geo().size
        const frac = clamp01(props.value)
        const c = size / 2
        cx.lineWidth = strokeWidth
        cx.lineCap = capForShape(tokens.activeIndicator.shape())
        cx.lineJoin = 'round'
        const arc = circularArcGeometry(
          size,
          props.value,
          strokeWidth,
          tokens.circular.trackActiveIndicatorSpace(),
        )
        const rad = Math.PI / 180
        if (arc.trackSweepDeg > 0.5) {
          cx.lineWidth = tokens.circular.track.thickness()
          cx.lineCap = capForShape(tokens.track.shape())
          cx.strokeStyle = colors.track
          cx.beginPath()
          cx.arc(c, c, r, arc.trackStartDeg * rad, (arc.trackStartDeg + arc.trackSweepDeg) * rad)
          cx.stroke()
        }
        if (frac > 0) {
          const sweep = frac * TWO_PI
          const steps = Math.max(8, waves * RING_SAMPLES_PER_WAVE)
          const amp = env.mul(amplitude)
          const k = waves / r
          cx.strokeStyle = colors.ink
          cx.beginPath()
          for (let i = 0; i <= steps; i++) {
            const f = i / steps
            const theta = -Math.PI / 2 + sweep * f
            const arcLen = sweep * r * f
            const radial = sinNode(phase.mul(-TWO_PI).add(k * arcLen)).mul(amp).add(r)
            const x = radial.mul(Math.cos(theta)).add(c)
            const y = radial.mul(Math.sin(theta)).add(c)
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
