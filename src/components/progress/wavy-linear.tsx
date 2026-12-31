/**
 * The Expressive wavy linear bar: one persistent canvas that handoffs between
 * the two-line indeterminate loop and the value-driven wave.
 *
 * References:
 * - .agents/skills/material-design/references/components/progress-indicators/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ProgressIndicator,WavyProgressIndicator}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/internal/
 *   LinearWavyProgressModifiers.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {ProgressIndicator,LinearProgressIndicator,CircularProgressIndicator}Tokens.kt
 */

import type { AnimatedNode } from 'nsh'
import type { ProgressTokenContract } from './tokens'
import type { WavyLinearProgressProps } from './types'
import type { WavyHandoffPhase, WavyHandoffState } from './wavy-handoff'
import { Canvas, cleanup, computed, createAnimatedValue, effect, reduceMotion, signal } from 'nsh'
import { timingTo } from '../../foundation/motion'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { durationFrom, easingFrom } from '../../foundation/token/read'
import {
  amplitudeEnvelope,
  collapseAfter,
  LINEAR_INDETERMINATE,
  playLinePosition,
  segmentEndBefore,
  segmentStartAfter,
  segmentWidth,
  sinNode,
  wavePhase,
} from './animated'
import { capForShape, drawColors } from './data'
import { atX, fillStopMarker } from './draw'
import { linearSegments, TWO_PI, wavyLinearGeometry } from './geometry'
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

/** The Expressive wavy linear bar: indeterminate by default, determinate when `value` is finite. */
export function WavyLinearProgress(props: WavyLinearProgressProps) {
  const tokens = useCompTokens<ProgressTokenContract>('progressIndicator', PROGRESS_TOKENS)
  const md = useMaterialTheme()
  const motion = LINEAR_INDETERMINATE
  const l1 = motion.lines[0]
  const l2 = motion.lines[1]
  const head1 = createAnimatedValue(0)
  const tail1 = createAnimatedValue(0)
  const head2 = createAnimatedValue(0)
  const tail2 = createAnimatedValue(0)
  const lineNodes = [
    {
      node: head1,
      spec: { delay: l1.headDelay, duration: l1.headDuration },
    },
    {
      node: tail1,
      spec: { delay: l1.tailDelay, duration: l1.tailDuration },
    },
    {
      node: head2,
      spec: { delay: l2.headDelay, duration: l2.headDuration },
    },
    {
      node: tail2,
      spec: { delay: l2.tailDelay, duration: l2.tailDuration },
    },
  ] as const
  const startLines = () => {
    for (const { node, spec } of lineNodes)
      void playLinePosition(node, spec, motion.cycle, md)
  }
  const freezeLines = () => {
    for (const { node } of lineNodes)
      void node.stop()
  }
  startLines()
  const phase = wavePhase()
  const env = amplitudeEnvelope(() => resolveWavyProgress(props.value) ?? 0.5, md)

  const initialTarget = resolveWavyProgress(props.value)
  const handoff = createAnimatedValue(initialTarget === null
    ? 0
    : 1)
  const lastFinite = computed<number>((prev) => {
    const target = resolveWavyProgress(props.value)
    if (target !== null)
      return target
    return prev ?? 0
  })
  const settleRequest = signal<{ seq: number, phase: WavyHandoffPhase } | null>(null)
  let settleSeq = 0
  let disposed = false
  cleanup(() => {
    disposed = true
    for (const { node } of lineNodes)
      void node.stop()
  })

  const waveMemo = computed<WavyMemo>((prev) => {
    const target = resolveWavyProgress(props.value)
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
          freezeLines()
        else if (next.phase === 'indeterminate' && from !== 'indeterminate')
          startLines()
      }
      return
    }
    if (memo.fromSettle || memo.phaseChange === undefined)
      return
    const action = wavyHandoffCycleAction(memo.phaseChange.from, memo.phaseChange.to)
    const settleTo = (goal: number) => {
      void timingTo(handoff, goal, {
        duration: durationFrom(md, 'long2'),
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
      // Mid-handoff reversal: keep the frozen line positions until handoff reaches
      // 1 (weight 0), then restart invisibly and blend 1 → 0 into the live cycle.
      void timingTo(handoff, 1, {
        duration: durationFrom(md, 'short2'),
        easing: easingFrom(md, 'emphasized.accelerate'),
      }, false).then(({ finished }) => {
        if (disposed || !finished || state().phase !== next.phase)
          return
        startLines()
        settleTo(0)
      })
      return
    }
    if (action === 'freeze')
      freezeLines()
    else if (action === 'restart')
      startLines()
    settleTo(wavyHandoffGoal(next))
  })

  const target = () => resolveWavyProgress(props.value)
  const stop = props.stopIndicator ?? true
  const height = () => props.height ?? tokens.linear.withWave.height()

  return (
    <Canvas
      testID={props.testID}
      role="progressbar"
      accessibilityLabel={props.accessibilityLabel ?? 'Loading'}
      accessibilityValue={wavyAccessibilityValue(target())}
      accessibilityState={wavyAccessibilityState(target())}
      class={`w-full ${props.class ?? ''}`}
      style={{
        height: height(),
        ...props.style,
      }}
      draw={(cx, { width }) => {
        const stateValue = state()
        const settledDet = stateValue.phase === 'determinate'
        const colors = drawColors(props, tokens)
        const h = height()
        const amplitudeTokens = tokens.linear.activeIndicator.wave.amplitude()
        const indetWavelength = tokens.linear.indeterminate.activeIndicator.wave.wavelength()
        const detWavelength = tokens.linear.activeIndicator.wave.wavelength()
        const gIndet = wavyLinearGeometry(
          h,
          props.amplitude ?? amplitudeTokens,
          props.wavelength ?? indetWavelength,
          false,
        )
        const gDet = wavyLinearGeometry(
          h,
          props.amplitude ?? amplitudeTokens,
          props.wavelength ?? detWavelength,
          true,
        )
        const g = {
          ...gDet,
          stroke: Math.max(
            2,
            Math.min(tokens.linear.activeIndicator.thickness(), gDet.height - 2 * gDet.amplitude),
          ),
        }
        const trackStroke = Math.max(
          2,
          Math.min(tokens.linear.track.thickness(), g.height - 2 * g.amplitude),
        )
        const mid = g.height / 2
        const detValue = resolveWavyProgress(props.value) ?? lastFinite()
        const seg = linearSegments(
          width,
          detValue,
          g.stroke,
          stop,
          {
            gap: tokens.linear.trackActiveIndicatorSpace(),
            stopSize: tokens.linear.stopIndicator.size(),
            trailingSpace: tokens.linear.stopIndicator.trailingSpace(),
          },
        )
        const barStart = g.stroke / 2
        const span = width - g.stroke
        const f = handoff
        const oneMinusF = f.mul(-1).add(1)
        const targetNode = f.mul(detValue)
        // Mirrors linearHandoffFrame: on the way to determinate the four line
        // positions are the frozen snapshot from handoff start (never the looping
        // cycle, which would wrap 1→0 mid-blend); on the way back they are a
        // freshly restarted cycle blended out of (0, detValue).
        const line1Tail = tail1.mul(oneMinusF)
        const line1Head = head1.mul(oneMinusF).add(targetNode)
        const line2Tail = tail2.mul(oneMinusF).add(targetNode)
        const line2Head = head2.mul(oneMinusF).add(targetNode)
        const kIndet = TWO_PI / gIndet.wavelength
        const kDet = TWO_PI / gDet.wavelength
        const kNode = f.mul(kDet - kIndet).add(kIndet)
        const ampNode = env.sub(1).mul(f).add(1).mul(g.amplitude)
        const gapFraction = seg.gapFraction

        cx.lineJoin = 'round'
        const trackSeg = (from: AnimatedNode, to: AnimatedNode | number, gateNode: AnimatedNode) => {
          if (!colors.trackVisible)
            return
          cx.lineCap = capForShape(tokens.track.shape())
          cx.lineWidth = trackStroke
          cx.globalAlpha = gateNode.div(g.stroke).mul(oneMinusF)
          cx.strokeStyle = colors.track
          cx.beginPath()
          cx.moveTo(atX(from, barStart, span), mid)
          if (typeof to === 'number') {
            cx.lineTo(barStart + span * to, mid)
          }
          else {
            cx.lineTo(atX(to, barStart, span), mid)
          }
          cx.stroke()
          cx.globalAlpha = 1
        }

        if (!settledDet) {
          trackSeg(
            segmentStartAfter(head1, gapFraction),
            1,
            collapseAfter(head1, gapFraction, g.stroke),
          )
          if (colors.trackVisible) {
            cx.lineCap = capForShape(tokens.track.shape())
            cx.lineWidth = trackStroke
            cx.globalAlpha = segmentWidth(tail1, head2, gapFraction, g.stroke)
              .div(g.stroke)
              .mul(oneMinusF)
            cx.strokeStyle = colors.track
            cx.beginPath()
            cx.moveTo(atX(segmentStartAfter(head2, gapFraction), barStart, span), mid)
            cx.lineTo(atX(segmentEndBefore(tail1, gapFraction), barStart, span), mid)
            cx.stroke()
            cx.globalAlpha = 1
          }
        }

        if (colors.trackVisible && seg.frac < 1 && seg.trackStart < seg.barEnd - 0.5) {
          cx.lineCap = capForShape(tokens.track.shape())
          cx.lineWidth = trackStroke
          cx.globalAlpha = f
          cx.strokeStyle = colors.track
          cx.beginPath()
          cx.moveTo(seg.trackStart, mid)
          cx.lineTo(seg.barEnd, mid)
          cx.stroke()
          cx.globalAlpha = 1
        }

        if (stop && seg.frac < 1) {
          cx.fillStyle = colors.stop
          cx.globalAlpha = f
          fillStopMarker(cx, seg.stopCenterX, mid, seg.stopRadius, tokens.stopIndicator.shape())
          cx.globalAlpha = 1
        }

        const waveLine = (
          tailNode: AnimatedNode,
          headNode: AnimatedNode,
          alphaNode: AnimatedNode | number,
        ) => {
          cx.lineCap = capForShape(tokens.activeIndicator.shape())
          cx.lineWidth = g.stroke
          cx.strokeStyle = colors.ink
          cx.globalAlpha = alphaNode
          cx.beginPath()
          const steps = 32
          for (let i = 0; i <= steps; i++) {
            const t = i / steps
            const fracNode = tailNode.mul(1 - t).add(headNode.mul(t))
            const x = atX(fracNode, barStart, span)
            const y = sinNode(x.mul(kNode).sub(phase.mul(TWO_PI))).mul(ampNode).add(mid)
            if (i === 0) {
              cx.moveTo(x, y)
            }
            else {
              cx.lineTo(x, y)
            }
          }
          cx.stroke()
          cx.globalAlpha = 1
        }

        if (!settledDet || seg.frac > 0)
          waveLine(line1Tail, line1Head, 1)

        if (!settledDet) {
          waveLine(line2Tail, line2Head, oneMinusF)
          if (colors.trackVisible) {
            cx.lineCap = capForShape(tokens.track.shape())
            cx.lineWidth = trackStroke
            cx.globalAlpha = segmentWidth(tail2, null, gapFraction, g.stroke)
              .div(g.stroke)
              .mul(oneMinusF)
            cx.strokeStyle = colors.track
            cx.beginPath()
            cx.moveTo(barStart, mid)
            cx.lineTo(atX(segmentEndBefore(tail2, gapFraction), barStart, span), mid)
            cx.stroke()
            cx.globalAlpha = 1
          }
        }
      }}
    />
  )
}
