/**
 * The indeterminate linear bar: the 1750ms two-line choreography, with the track split around the lines.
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
} from './animated'
import { capForShape, drawColors } from './data'
import { linearSegments } from './geometry'
import { PROGRESS_TOKENS } from './tokens'

/** The official indeterminate linear: two EmphasizedAccelerate lines over the 1750ms cycle, the track split around them. */
export function IndeterminateLinear(props: ImplProps & { height?: number }) {
  const tokens = useCompTokens<ProgressTokenContract>('progressIndicator', PROGRESS_TOKENS)
  const md = useMaterialTheme()
  const motion = LINEAR_INDETERMINATE
  const l1 = motion.lines[0]
  const l2 = motion.lines[1]
  const head1 = linePositionNode({ delay: l1.headDelay, duration: l1.headDuration }, motion.cycle, md)
  const tail1 = linePositionNode({ delay: l1.tailDelay, duration: l1.tailDuration }, motion.cycle, md)
  const head2 = linePositionNode({ delay: l2.headDelay, duration: l2.headDuration }, motion.cycle, md)
  const tail2 = linePositionNode({ delay: l2.tailDelay, duration: l2.tailDuration }, motion.cycle, md)
  const height = () => props.height ?? tokens.linear.height()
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
        const h = height()
        const mid = h / 2
        const activeStroke = tokens.linear.activeIndicator.thickness()
        const trackStroke = tokens.linear.track.thickness()
        const gap = tokens.linear.trackActiveIndicatorSpace()
        const gapFraction = linearSegments(
          width,
          0,
          activeStroke,
          false,
          {
            gap,
            stopSize: tokens.linear.stopIndicator.size(),
            trailingSpace: tokens.linear.stopIndicator.trailingSpace(),
          },
        ).gapFraction
        const span = width - activeStroke // barEnd − barStart (round caps inset)
        const at = (f: AnimatedNode) => f.mul(span).add(activeStroke / 2)
        if (colors.trackVisible) {
          cx.lineCap = capForShape(tokens.track.shape())
          cx.lineWidth = trackStroke
          cx.globalAlpha = collapseAfter(head1, gapFraction, activeStroke).div(activeStroke)
          cx.strokeStyle = colors.track
          cx.beginPath()
          cx.moveTo(at(segmentStartAfter(head1, gapFraction)), mid)
          cx.lineTo(width - activeStroke / 2, mid)
          cx.stroke()
          cx.globalAlpha = 1
        }
        cx.lineCap = capForShape(tokens.activeIndicator.shape())
        cx.lineWidth = activeStroke
        cx.strokeStyle = colors.ink
        cx.beginPath()
        cx.moveTo(at(tail1), mid)
        cx.lineTo(at(head1), mid)
        cx.stroke()
        if (colors.trackVisible) {
          cx.lineCap = capForShape(tokens.track.shape())
          cx.lineWidth = trackStroke
          cx.globalAlpha = segmentWidth(tail1, head2, gapFraction, activeStroke).div(activeStroke)
          cx.strokeStyle = colors.track
          cx.beginPath()
          cx.moveTo(at(segmentStartAfter(head2, gapFraction)), mid)
          cx.lineTo(at(segmentEndBefore(tail1, gapFraction)), mid)
          cx.stroke()
          cx.globalAlpha = 1
        }
        cx.lineCap = capForShape(tokens.activeIndicator.shape())
        cx.lineWidth = activeStroke
        cx.strokeStyle = colors.ink
        cx.beginPath()
        cx.moveTo(at(tail2), mid)
        cx.lineTo(at(head2), mid)
        cx.stroke()
        if (colors.trackVisible) {
          cx.lineCap = capForShape(tokens.track.shape())
          cx.lineWidth = trackStroke
          cx.globalAlpha = segmentWidth(tail2, null, gapFraction, activeStroke).div(activeStroke)
          cx.strokeStyle = colors.track
          cx.beginPath()
          cx.moveTo(activeStroke / 2, mid)
          cx.lineTo(at(segmentEndBefore(tail2, gapFraction)), mid)
          cx.stroke()
          cx.globalAlpha = 1
        }
      }}
    />
  )
}
