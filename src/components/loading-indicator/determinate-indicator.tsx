/**
 * The determinate indicator: the Circle → SoftBurst morph frozen at `progress`, no timeline.
 *
 * References:
 * - .agents/skills/material-design/references/components/loading-indicator/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/LoadingIndicator.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   LoadingIndicatorTokens.kt
 */

import type { LoadingIndicatorTokenContract } from './tokens'
import type { LoadingIndicatorProps } from './types'

import { Canvas } from 'nsh'
import { morphPolygonPoints, VERTEX_COUNT } from '../../foundation/shape'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { clamp01 } from '../progress'
import { paintShape } from './draw'
import { DETERMINATE_RADII, determinateRotationDegrees, shapeFrame } from './geometry'
import { createLoadingIndicatorModel } from './model'
import { LOADING_INDICATOR_TOKENS } from './tokens'

export function DeterminateMorphingIndicator(
  props: LoadingIndicatorProps & { progress: number },
) {
  const tokens = useCompTokens<LoadingIndicatorTokenContract>('loadingIndicator', LOADING_INDICATOR_TOKENS)
  const model = createLoadingIndicatorModel(props, tokens)
  return (
    <Canvas
      role="progressbar"
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? 'Loading'}
      accessibilityValue={{
        min: 0,
        max: 100,
        now: Math.round(clamp01(props.progress) * 100),
      }}
      accessibilityElementsHidden={props.accessibilityElementsHidden}
      class={`shrink-0 ${props.class ?? ''}`}
      style={{
        width: model.width(),
        height: model.height(),
        ...props.style,
      }}
      draw={(cx, { width }) => {
        const frame = shapeFrame(width, model.indicatorScale())
        const p = clamp01(props.progress)
        const points = morphPolygonPoints(
          DETERMINATE_RADII[0],
          DETERMINATE_RADII[1],
          p,
          frame.pathRadius * 2,
        )
        paintShape(cx, frame, model.color(), (determinateRotationDegrees(p) * Math.PI) / 180, (context) => {
          for (let v = 0; v < VERTEX_COUNT; v++) {
            const [x, y] = points[v]
            if (v === 0) {
              context.moveTo(x, y)
            }
            else {
              context.lineTo(x, y)
            }
          }
        })
      }}
    />
  )
}
