/**
 * The indeterminate wavy linear bar: the flat form's two lines, each drawn as a wave anchored to absolute x.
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
import {
  collapseAfter,
  LINEAR_INDETERMINATE,
  linePositionNode,
  segmentEndBefore,
  segmentStartAfter,
  segmentWidth,
  sinNode,
  wavePhase,
} from './animated'
import { capForShape, drawColors } from './data'
import { atX } from './draw'
import { linearSegments, TWO_PI, wavyLinearGeometry } from './geometry'
import { PROGRESS_TOKENS } from './tokens'

/** The indeterminate wavy linear: the flat form's two-line choreography, each line a wave anchored to absolute x. */
export function IndeterminateWavyLinear(
  props: ImplProps & { height?: number, amplitude?: number, wavelength?: number },
) {
  const tokens = useCompTokens<ProgressTokenContract>('progressIndicator', PROGRESS_TOKENS)
  const md = useMaterialTheme()
  const motion = LINEAR_INDETERMINATE
  const l1 = motion.lines[0]
  const l2 = motion.lines[1]
  const head1 = linePositionNode({ delay: l1.headDelay, duration: l1.headDuration }, motion.cycle, md)
  const tail1 = linePositionNode({ delay: l1.tailDelay, duration: l1.tailDuration }, motion.cycle, md)
  const head2 = linePositionNode({ delay: l2.headDelay, duration: l2.headDuration }, motion.cycle, md)
  const tail2 = linePositionNode({ delay: l2.tailDelay, duration: l2.tailDuration }, motion.cycle, md)
  const phase = wavePhase()
  const height = () => props.height ?? tokens.linear.withWave.height()
  return (
    <Canvas
      testID={props.testID}
      role="progressbar"
      accessibilityLabel={props.accessibilityLabel ?? 'Loading'}
      accessibilityState={{ busy: true }}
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
          props.wavelength ?? tokens.linear.indeterminate.activeIndicator.wave.wavelength(),
          false,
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
        const gapFraction = linearSegments(
          width,
          0,
          g.stroke,
          false,
          {
            gap: tokens.linear.trackActiveIndicatorSpace(),
            stopSize: tokens.linear.stopIndicator.size(),
            trailingSpace: tokens.linear.stopIndicator.trailingSpace(),
          },
        ).gapFraction
        const span = width - g.stroke // barEnd − barStart
        const barStart = g.stroke / 2
        const k = TWO_PI / g.wavelength
        cx.lineJoin = 'round'
        const trackSeg = (from: AnimatedNode, to: AnimatedNode | number, gateNode: AnimatedNode) => {
          if (!colors.trackVisible)
            return
          cx.lineCap = capForShape(tokens.track.shape())
          cx.lineWidth = trackStroke
          cx.globalAlpha = gateNode.div(g.stroke)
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
        trackSeg(segmentStartAfter(head1, gapFraction), 1, collapseAfter(head1, gapFraction, g.stroke))
        const waveLine = (tail: AnimatedNode, head: AnimatedNode) => {
          cx.lineCap = capForShape(tokens.activeIndicator.shape())
          cx.lineWidth = g.stroke
          cx.strokeStyle = colors.ink
          cx.beginPath()
          const steps = 24
          for (let i = 0; i <= steps; i++) {
            const f = i / steps
            const x = tail
              .mul(span * (1 - f))
              .add(head.mul(span * f))
              .add(barStart)
            const y = sinNode(x.mul(k).sub(phase.mul(TWO_PI))).mul(g.amplitude).add(mid)
            if (i === 0) {
              cx.moveTo(x, y)
            }
            else {
              cx.lineTo(x, y)
            }
          }
          cx.stroke()
        }
        waveLine(tail1, head1)
        if (colors.trackVisible) {
          cx.lineCap = capForShape(tokens.track.shape())
          cx.lineWidth = trackStroke
          cx.globalAlpha = segmentWidth(tail1, head2, gapFraction, g.stroke).div(g.stroke)
          cx.strokeStyle = colors.track
          cx.beginPath()
          cx.moveTo(atX(segmentStartAfter(head2, gapFraction), barStart, span), mid)
          cx.lineTo(atX(segmentEndBefore(tail1, gapFraction), barStart, span), mid)
          cx.stroke()
          cx.globalAlpha = 1
        }
        waveLine(tail2, head2)
        if (colors.trackVisible) {
          cx.lineCap = capForShape(tokens.track.shape())
          cx.lineWidth = trackStroke
          cx.globalAlpha = segmentWidth(tail2, null, gapFraction, g.stroke).div(g.stroke)
          cx.strokeStyle = colors.track
          cx.beginPath()
          cx.moveTo(barStart, mid)
          cx.lineTo(atX(segmentEndBefore(tail2, gapFraction), barStart, span), mid)
          cx.stroke()
          cx.globalAlpha = 1
        }
      }}
    />
  )
}
