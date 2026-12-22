/**
 * The Expressive wavy ring: one persistent canvas that handoffs between the
 * looping indeterminate ring and the value-driven wavy arc.
 *
 * References:
 * - .agents/skills/material-design/references/components/progress-indicators/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ProgressIndicator,WavyProgressIndicator}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/internal/
 *   CircularWavyProgressModifiers.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {ProgressIndicator,LinearProgressIndicator,CircularProgressIndicator}Tokens.kt
 */

import type { AnimatedNode } from 'nsh'
import type { ProgressTokenContract } from './tokens'
import type { CircularWavyProgressProps } from './types'
import type { WavyHandoffState } from './wavy-handoff'
import { Canvas, cleanup, createAnimatedValue, effect, reduceMotion, signal } from 'nsh'
import { timingTo } from '../../foundation/motion'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { durationFrom, easingFrom } from '../../foundation/token/read'
import { amplitudeEnvelope, indeterminateCycle, sinNode, sinTurns, wavePhase } from './animated'
import { capForShape, drawColors } from './data'
import {
  circularArcGeometry,
  RING_SAMPLES_PER_WAVE,
  TWO_PI,
  wavyArcTopology,
  wavyRingGeometry,
} from './geometry'
import { PROGRESS_TOKENS } from './tokens'
import {
  initialWavyHandoff,
  nextWavyHandoff,
  resolveWavyProgress,
  wavyAccessibilityState,
  wavyAccessibilityValue,
  wavyHandoffCycleAction,
  wavyHandoffGoal,
} from './wavy-handoff'

/** The Expressive wavy ring: looping by default, determinate when `indeterminate` is false. */
export function CircularWavyProgress(props: CircularWavyProgressProps) {
  const tokens = useCompTokens<ProgressTokenContract>('progressIndicator', PROGRESS_TOKENS)
  const md = useMaterialTheme()
  const cycle = indeterminateCycle(md)
  const phase = wavePhase()
  const resolveTarget = () => props.indeterminate === false
    ? resolveWavyProgress(props.value)
    : null
  const env = amplitudeEnvelope(() => resolveTarget() ?? 0.5, md)

  const initialTarget = resolveTarget()
  const state = signal<WavyHandoffState>(initialWavyHandoff(initialTarget))
  const lastFinite = signal(initialTarget ?? 0)
  const handoff = createAnimatedValue(initialTarget === null
    ? 0
    : 1)
  let disposed = false
  cleanup(() => {
    disposed = true
  })

  effect(() => {
    const target = resolveTarget()
    if (target !== null)
      lastFinite.set(target)
    const current = state()
    const next = nextWavyHandoff(current, target)
    const reduced = reduceMotion()
    if (reduced) {
      const settled = initialWavyHandoff(next.target)
      if (
        settled.phase !== current.phase
        || settled.target !== current.target
        || settled.from !== current.from
      ) {
        if (settled.phase === 'determinate' && current.phase !== 'determinate')
          cycle.stop()
        else if (settled.phase === 'indeterminate' && current.phase !== 'indeterminate')
          cycle.restart()
        state.set(settled)
        handoff.set(wavyHandoffGoal(settled))
      }
      return
    }
    if (
      next.phase === current.phase
      && next.target === current.target
      && next.from === current.from
    ) {
      return
    }
    state.set(next)
    if (next.phase === current.phase)
      return
    const action = wavyHandoffCycleAction(current.phase, next.phase)
    const settleTo = (goal: number) => {
      void timingTo(handoff, goal, {
        duration: durationFrom(md, 'long4'),
        easing: easingFrom(md, 'emphasized.decelerate'),
      }, reduced).then(({ finished }) => {
        if (disposed || !finished)
          return
        const latest = state()
        if (latest.phase !== next.phase)
          return
        state.set(initialWavyHandoff(latest.target))
      })
    }
    if (action === 'finish-then-restart') {
      // Mid-handoff reversal: keep the frozen rotation/sweep until handoff reaches
      // 1 (weight 0), then restart invisibly and blend 1 → 0 into the live cycle.
      void timingTo(handoff, 1, {
        duration: durationFrom(md, 'short2'),
        easing: easingFrom(md, 'emphasized.accelerate'),
      }, reduced).then(({ finished }) => {
        if (disposed || !finished || state().phase !== next.phase)
          return
        cycle.restart()
        settleTo(0)
      })
      return
    }
    if (action === 'freeze')
      cycle.stop()
    else if (action === 'restart')
      cycle.restart()
    settleTo(wavyHandoffGoal(next))
  })

  const target = () => resolveTarget()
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
      accessibilityValue={wavyAccessibilityValue(target())}
      accessibilityState={wavyAccessibilityState(target())}
      class={`shrink-0 ${props.class ?? ''}`}
      style={{ width: geo().size, height: geo().size, ...props.style }}
      draw={(cx) => {
        const stateValue = state()
        const settledDet = stateValue.phase === 'determinate'
        const colors = drawColors(props, tokens)
        const { strokeWidth, amplitude, waves, radius: r } = geo()
        const size = geo().size
        const c = size / 2
        const detValue = resolveTarget() ?? lastFinite()
        const rad = Math.PI / 180

        if (settledDet) {
          const frac = detValue
          cx.lineWidth = strokeWidth
          cx.lineCap = capForShape(tokens.activeIndicator.shape())
          cx.lineJoin = 'round'
          const arc = circularArcGeometry(
            size,
            frac,
            strokeWidth,
            tokens.circular.trackActiveIndicatorSpace(),
          )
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
              const fi = i / steps
              const theta = -Math.PI / 2 + sweep * fi
              const arcLen = sweep * r * fi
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
          return
        }

        const f = handoff
        const oneMinusF = f.mul(-1).add(1)
        const sweepFrac = cycle.progress.mul(oneMinusF).add(f.mul(detValue))
        // The frozen/restarted cycle is read as a normalized snapshot, then
        // interpolated forward to 360° (12 o'clock) without wrapping through 0°.
        const rawStartRotation = cycle.rotationDeg.mod(360)
        const startRotation = rawStartRotation.interpolate({
          inputRange: [0, 1e-6, 360],
          outputRange: [360, 1e-6, 360],
        })
        const rotationDeg = startRotation.add(f.mul(startRotation.mul(-1).add(360)))
        const negRotTurns = rotationDeg.div(360).add(0.75).mul(-1)
        const ampNode = env.sub(1).mul(f).add(1).mul(amplitude)

        cx.lineCap = capForShape(tokens.activeIndicator.shape())
        cx.lineJoin = 'round'
        if (props.trackColor !== undefined) {
          const rotRad = negRotTurns.mul(-TWO_PI)
          const sweepRad = sweepFrac.mul(TWO_PI)
          const gapRad
            = ((tokens.circular.trackActiveIndicatorSpace() + strokeWidth) / (Math.PI * size)) * TWO_PI
          const gapApplied = sweepFrac.interpolate({
            inputRange: [0, gapRad / TWO_PI, 1],
            outputRange: [0, gapRad, gapRad],
          })
          const trackStart = rotRad.add(sweepRad).add(gapApplied)
          cx.lineWidth = tokens.circular.track.thickness()
          cx.lineCap = capForShape(tokens.track.shape())
          cx.strokeStyle = colors.track
          cx.globalAlpha = oneMinusF
          cx.beginPath()
          cx.arc(c, c, r, trackStart, trackStart.add(TWO_PI).sub(sweepRad).sub(gapApplied.mul(2)))
          cx.stroke()
          cx.globalAlpha = 1
        }
        const detArc = circularArcGeometry(
          size,
          detValue,
          strokeWidth,
          tokens.circular.trackActiveIndicatorSpace(),
        )
        if (detArc.trackSweepDeg > 0.5) {
          cx.lineWidth = tokens.circular.track.thickness()
          cx.lineCap = capForShape(tokens.track.shape())
          cx.strokeStyle = colors.track
          cx.globalAlpha = f
          cx.beginPath()
          cx.arc(
            c,
            c,
            r,
            detArc.trackStartDeg * rad,
            (detArc.trackStartDeg + detArc.trackSweepDeg) * rad,
          )
          cx.stroke()
          cx.globalAlpha = 1
        }

        const { samples, fadeTurns } = wavyArcTopology(waves)
        const xs: AnimatedNode[] = []
        const ys: AnimatedNode[] = []
        const alphas: AnimatedNode[] = []
        for (let i = 0; i < samples; i++) {
          const theta = (TWO_PI * i) / samples
          const d = negRotTurns.add(i / samples).mod(1)
          const radial = sinTurns(d.mul(waves).sub(phase)).mul(ampNode).add(r)
          xs.push(radial.mul(Math.cos(theta)).add(c))
          ys.push(radial.mul(Math.sin(theta)).add(c))
          alphas.push(
            sweepFrac
              .sub(d)
              .div(fadeTurns)
              .interpolate({
                inputRange: [0, 1],
                outputRange: [0, 1],
              }),
          )
        }
        cx.lineWidth = strokeWidth
        cx.lineCap = capForShape(tokens.activeIndicator.shape())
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
