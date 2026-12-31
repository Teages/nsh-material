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
import type { WavyHandoffPhase, WavyHandoffState } from './wavy-handoff'
import { Canvas, cleanup, computed, createAnimatedValue, effect, reduceMotion, signal } from 'nsh'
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

interface WavyMemo {
  state: WavyHandoffState
  reduced: boolean
  changed: boolean
  phaseChange?: { from: WavyHandoffPhase, to: WavyHandoffPhase }
  fromSettle: boolean
  appliedSettle: number
}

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
  const handoff = createAnimatedValue(initialTarget === null
    ? 0
    : 1)
  const lastFinite = computed<number>((prev) => {
    const target = resolveTarget()
    if (target !== null)
      return target
    return prev ?? 0
  })
  const settleRequest = signal<{ seq: number, phase: WavyHandoffPhase } | null>(null)
  let settleSeq = 0
  let disposed = false
  cleanup(() => {
    disposed = true
  })

  const waveMemo = computed<WavyMemo>((prev) => {
    const target = resolveTarget()
    const reduced = reduceMotion()
    const settle = settleRequest()
    const prevState = prev?.state
    const prevAppliedSettle = prev?.appliedSettle ?? 0
    const appliedSettle = settle !== null && settle.seq > prevAppliedSettle
      ? settle.seq
      : prevAppliedSettle
    if (reduced) {
      const next = initialWavyHandoff(target)
      const changed = prevState === undefined
        || prevState.phase !== next.phase
        || prevState.target !== next.target
        || prevState.from !== next.from
      const phaseChange = prevState !== undefined && prevState.phase !== next.phase
        ? { from: prevState.phase, to: next.phase }
        : undefined
      if (
        prev !== undefined
        && prev.reduced
        && !changed
        && prevAppliedSettle === appliedSettle
      ) {
        return prev
      }
      return {
        state: changed
          ? next
          : (prevState ?? next),
        reduced: true,
        changed,
        phaseChange,
        fromSettle: false,
        appliedSettle,
      }
    }
    let next = prevState === undefined
      ? initialWavyHandoff(target)
      : nextWavyHandoff(prevState, target)
    let fromSettle = false
    if (
      settle !== null
      && settle.seq > prevAppliedSettle
      && next.phase === settle.phase
      && (next.phase === 'handoff-to-determinate' || next.phase === 'handoff-to-indeterminate')
    ) {
      next = initialWavyHandoff(next.target)
      fromSettle = true
    }
    const changed = prevState === undefined
      || prevState.phase !== next.phase
      || prevState.target !== next.target
      || prevState.from !== next.from
    const phaseChange = prevState !== undefined && prevState.phase !== next.phase
      ? { from: prevState.phase, to: next.phase }
      : undefined
    if (
      prev !== undefined
      && !prev.reduced
      && !changed
      && prevAppliedSettle === appliedSettle
    ) {
      return prev
    }
    return {
      state: changed
        ? next
        : (prevState ?? next),
      reduced: false,
      changed,
      phaseChange,
      fromSettle,
      appliedSettle,
    }
  })
  const state = computed(() => waveMemo().state)
  const requestSettle = (phase: WavyHandoffPhase) => {
    if (disposed)
      return
    settleRequest.set({ seq: ++settleSeq, phase })
  }

  let seenMemo: WavyMemo | undefined
  effect(() => {
    const memo = waveMemo()
    if (seenMemo === memo)
      return
    const previous = seenMemo
    seenMemo = memo
    if (previous === undefined)
      return
    const next = memo.state
    if (memo.reduced) {
      if (!memo.changed)
        return
      handoff.set(wavyHandoffGoal(next))
      if (memo.phaseChange !== undefined) {
        const from = memo.phaseChange.from
        if (next.phase === 'determinate' && from !== 'determinate')
          cycle.stop()
        else if (next.phase === 'indeterminate' && from !== 'indeterminate')
          cycle.restart()
      }
      return
    }
    if (memo.fromSettle || memo.phaseChange === undefined)
      return
    const action = wavyHandoffCycleAction(memo.phaseChange.from, memo.phaseChange.to)
    const settleTo = (goal: number) => {
      void timingTo(handoff, goal, {
        duration: durationFrom(md, 'long4'),
        easing: easingFrom(md, 'emphasized.decelerate'),
      }, false).then(({ finished }) => {
        if (disposed || !finished)
          return
        const latest = state()
        if (latest.phase !== next.phase)
          return
        requestSettle(next.phase)
      })
    }
    if (action === 'finish-then-restart') {
      // Mid-handoff reversal: keep the frozen rotation/sweep until handoff reaches
      // 1 (weight 0), then restart invisibly and blend 1 → 0 into the live cycle.
      void timingTo(handoff, 1, {
        duration: durationFrom(md, 'short2'),
        easing: easingFrom(md, 'emphasized.accelerate'),
      }, false).then(({ finished }) => {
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
