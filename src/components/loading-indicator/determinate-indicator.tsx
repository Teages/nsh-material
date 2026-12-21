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

import type { AnimatedNode } from 'nsh'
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
  props: LoadingIndicatorProps & { progress: number | AnimatedNode },
) {
  const tokens = useCompTokens<LoadingIndicatorTokenContract>('loadingIndicator', LOADING_INDICATOR_TOKENS)
  const model = createLoadingIndicatorModel(props, tokens)
  return (
    <Canvas
      role="progressbar"
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? 'Loading'}
      accessibilityValue={typeof props.progress === 'number'
        ? {
            min: 0,
            max: 100,
            now: Math.round(clamp01(props.progress) * 100),
          }
        : undefined}
      accessibilityElementsHidden={props.accessibilityElementsHidden}
      class={`shrink-0 ${props.class ?? ''}`}
      style={{
        width: model.width(),
        height: model.height(),
        ...props.style,
      }}
      draw={(cx, { width }) => {
        const frame = shapeFrame(width, model.indicatorScale())
        if (typeof props.progress === 'number') {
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
          return
        }
        // The native node path: every vertex radius and the counter-clockwise
        // rotation are node math, so the morph follows a pull without JS per frame.
        const p = props.progress.interpolate({
          inputRange: [0, 1],
          outputRange: [0, 1],
          extrapolate: 'clamp',
        })
        paintShape(cx, frame, model.color(), p.mul(-Math.PI), (context) => {
          for (let v = 0; v < VERTEX_COUNT; v++) {
            const theta = (v / VERTEX_COUNT) * Math.PI * 2
            const from = DETERMINATE_RADII[0][v] ?? 1
            const to = DETERMINATE_RADII[1][v] ?? from
            const radius = p.mul(to - from).add(from)
            const x = radius.mul(Math.cos(theta) * frame.pathRadius)
            const y = radius.mul(Math.sin(theta) * frame.pathRadius)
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
