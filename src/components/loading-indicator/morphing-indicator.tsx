/**
 * The indeterminate indicator: the seven-shape cycle's morph loop, drawn as one rotating polygon.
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
import { VERTEX_COUNT } from '../../foundation/shape'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { createMorphCycle, MORPH_KEYS } from './animated'
import { paintShape } from './draw'
import { shapeFrame } from './geometry'
import { createLoadingIndicatorModel } from './model'
import { LOADING_INDICATOR_TOKENS } from './tokens'

export function MorphingIndicator(props: LoadingIndicatorProps) {
  const tokens = useCompTokens<LoadingIndicatorTokenContract>('loadingIndicator', LOADING_INDICATOR_TOKENS)
  const model = createLoadingIndicatorModel(props, tokens)
  const { morph, rotation } = createMorphCycle()
  return (
    <Canvas
      role="progressbar"
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? 'Loading'}
      accessibilityState={{ busy: true }}
      accessibilityElementsHidden={props.accessibilityElementsHidden}
      class={`shrink-0 ${props.class ?? ''}`}
      style={{
        width: model.width(),
        height: model.height(),
        ...props.style,
      }}
      draw={(cx, { width }) => {
        const frame = shapeFrame(width, model.indicatorScale())
        paintShape(cx, frame, model.color(), rotation, (context) => {
          for (let v = 0; v < VERTEX_COUNT; v++) {
            const x = morph
              .interpolate({ inputRange: MORPH_KEYS.inputRange, outputRange: MORPH_KEYS.xOutputs[v] })
              .mul(frame.pathRadius)
            const y = morph
              .interpolate({ inputRange: MORPH_KEYS.inputRange, outputRange: MORPH_KEYS.yOutputs[v] })
              .mul(frame.pathRadius)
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
