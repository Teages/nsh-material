/**
 * The indeterminate wavy ring: androidx's rotating wavy arc, one node chain per ring sample.
 *
 * References:
 * - .agents/skills/material-design/references/components/progress-indicators/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ProgressIndicator,WavyProgressIndicator}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {ProgressIndicator,LinearProgressIndicator,CircularProgressIndicator}Tokens.kt
 */

import type { AnimatedNode } from 'nsh'
import type { ProgressTokenContract } from './tokens'
import type { ImplProps } from './types'
import { Canvas } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { indeterminateCycle, sinTurns, wavePhase } from './animated'
import { capForShape, drawColors } from './data'
import { TWO_PI, wavyArcTopology, wavyRingGeometry } from './geometry'
import { PROGRESS_TOKENS } from './tokens'

/**
 * The indeterminate wavy ring: androidx's rotating wavy arc on the flat ring's 6s cycle, zero JS per frame.
 *
 * NOTE: the arc ends fade through the ~2.5-sample alpha gate instead of crisp round caps, and
 * single-sample sub-paths meet in overlapping round caps (no joins, sub-pixel bumps).
 */
export function IndeterminateWavyRing(
  props: ImplProps & {
    size?: number
    strokeWidth?: number
    amplitude?: number
    waves?: number
    wavelength?: number
  },
) {
  const tokens = useCompTokens<ProgressTokenContract>('progressIndicator', PROGRESS_TOKENS)
  const md = useMaterialTheme()
  const cycle = indeterminateCycle(md)
  const phase = wavePhase()
  const geo = () =>
    wavyRingGeometry(
      props.size ?? tokens.circular.withWave.size(),
      props.strokeWidth ?? tokens.circular.activeIndicator.thickness(),
      props.amplitude ?? tokens.circular.activeIndicator.wave.amplitude(),
      props.waves,
      props.wavelength ?? tokens.circular.activeIndicator.wave.wavelength(),
    )
  const trackStroke = () => tokens.circular.track.thickness()
  return (
    <Canvas
      testID={props.testID}
      role="progressbar"
      accessibilityLabel={props.accessibilityLabel ?? 'Loading'}
      accessibilityState={{ busy: true }}
      class={`shrink-0 ${props.class ?? ''}`}
      style={{ width: geo().size, height: geo().size, ...props.style }}
      draw={(cx, { width }) => {
        const colors = drawColors(props, tokens)
        const { strokeWidth, amplitude, waves, radius: r } = geo()
        const c = width / 2
        const { samples, fadeTurns } = wavyArcTopology(waves)
        cx.lineCap = capForShape(tokens.activeIndicator.shape())
        cx.lineJoin = 'round'
        // 12 o'clock (0.75 turns) + the composed rotation, negated once so every sample resolves (θ_i − rot) mod 1.
        const negRotTurns = cycle.rotationDeg.div(360).add(0.75).mul(-1)
        if (props.trackColor !== undefined) {
          // The normally transparent FLAT track, with the determinate form's gap sweep.
          const size = geo().size
          const rotRad = negRotTurns.mul(-TWO_PI)
          const sweepRad = cycle.progress.mul(TWO_PI)
          const gapRad
            = ((tokens.circular.trackActiveIndicatorSpace() + strokeWidth) / (Math.PI * size)) * TWO_PI
          const gapApplied = cycle.progress.interpolate({
            inputRange: [0, gapRad / TWO_PI, 1],
            outputRange: [0, gapRad, gapRad],
          })
          const trackStart = rotRad.add(sweepRad).add(gapApplied)
          cx.lineWidth = trackStroke()
          cx.lineCap = capForShape(tokens.track.shape())
          cx.strokeStyle = colors.track
          cx.beginPath()
          cx.arc(c, c, r, trackStart, trackStart.add(TWO_PI).sub(sweepRad).sub(gapApplied.mul(2)))
          cx.stroke()
        }
        // One node chain per sample: d_i in turns, the wave radius off the arc length, the vertex, the alpha gate.
        const xs: AnimatedNode[] = []
        const ys: AnimatedNode[] = []
        const alphas: AnimatedNode[] = []
        for (let i = 0; i < samples; i++) {
          const theta = (TWO_PI * i) / samples
          const d = negRotTurns.add(i / samples).mod(1)
          const radial = sinTurns(d.mul(waves).sub(phase))
            .mul(amplitude)
            .add(r)
          xs.push(radial.mul(Math.cos(theta)).add(c))
          ys.push(radial.mul(Math.sin(theta)).add(c))
          alphas.push(
            cycle.progress
              .sub(d)
              .div(fadeTurns)
              .interpolate({
                inputRange: [0, 1],
                outputRange: [0, 1],
              }),
          )
        }
        // Single-sample sub-paths: adjacent round caps overlap into a continuous stroke where their alphas agree.
        cx.lineWidth = strokeWidth
        cx.strokeStyle = colors.ink
        for (let i = 0; i < samples; i++) {
          const j = (i + 1) % samples
          cx.globalAlpha = alphas[i]
          cx.beginPath()
          cx.moveTo(xs[i], ys[i])
          cx.lineTo(xs[j], ys[j])
          cx.stroke()
        }
        cx.globalAlpha = 1
      }}
    />
  )
}
