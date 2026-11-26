/**
 * The indeterminate circular ring: the shared 6s cycle's rotation and progress sweep.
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
import { indeterminateCycle } from './animated'
import { capForShape, drawColors } from './data'
import { TWO_PI } from './geometry'
import { PROGRESS_TOKENS } from './tokens'

/** The official indeterminate ring: the 6s cycle's rotation and sweep, no track unless `trackColor` is passed. */
export function IndeterminateRing(props: ImplProps & { size?: number, strokeWidth?: number }) {
  const tokens = useCompTokens<ProgressTokenContract>('progressIndicator', PROGRESS_TOKENS)
  const md = useMaterialTheme()
  const { rotationDeg, progress } = indeterminateCycle(md)
  const size = () => props.size ?? tokens.circular.size()
  return (
    <Canvas
      testID={props.testID}
      role="progressbar"
      accessibilityLabel={props.accessibilityLabel ?? 'Loading'}
      accessibilityState={{ busy: true }}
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
        const c = s / 2
        const r = Math.max(0, c - activeStroke / 2)
        // 12 o'clock; androidx rotates the whole canvas, composed into the start angle here.
        const startRad = rotationDeg.add(270).mul(Math.PI / 180)
        const sweepRad = progress.mul(TWO_PI)
        if (props.trackColor !== undefined) {
          // The normally transparent track: the determinate form's gap sweep, min(sweep, gap) as a node.
          const gapRad
            = ((tokens.circular.trackActiveIndicatorSpace() + activeStroke) / (Math.PI * s)) * TWO_PI
          const gapApplied = progress.interpolate({
            inputRange: [0, gapRad / TWO_PI, 1],
            outputRange: [0, gapRad, gapRad],
          })
          const trackStart = startRad.add(sweepRad).add(gapApplied)
          cx.lineWidth = trackStroke
          cx.lineCap = capForShape(tokens.track.shape())
          cx.strokeStyle = colors.track
          cx.beginPath()
          cx.arc(c, c, r, trackStart, trackStart.add(TWO_PI).sub(sweepRad).sub(gapApplied.mul(2)))
          cx.stroke()
        }
        cx.lineWidth = activeStroke
        cx.lineCap = capForShape(tokens.activeIndicator.shape())
        cx.strokeStyle = colors.ink
        cx.beginPath()
        cx.arc(c, c, r, startRad, startRad.add(sweepRad))
        cx.stroke()
      }}
    />
  )
}
