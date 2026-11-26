/**
 * `AnimatedFab`'s drawable container: the two silhouettes' canvas points and the per-vertex radius
 * interpolation between them.
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/specs.md
 * - .agents/skills/material-design/references/components/floating-action-button/guidelines.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButton.kt
 */

import type { AnimatedFabModel } from './animated-fab-model'
import { Canvas } from 'nsh'
import { VERTEX_COUNT } from '../../foundation/shape'
import { animatedFabPoints } from './shapes'

export function AnimatedFabCanvas(props: { model: AnimatedFabModel }) {
  const model = props.model
  return (
    // Per-vertex radius interpolation on the shared grid: animated values
    // replay natively, so the draw re-runs on the colorway / interaction
    // signals but not per morph frame.
    <Canvas
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: model.size().width,
        height: model.size().height,
      }}
      draw={(cx, { width }) => {
        const circle = animatedFabPoints('circle', width)
        const cookie = animatedFabPoints('cookie', width)
        cx.fillStyle = model.fillColor()
        cx.beginPath()
        for (let i = 0; i < VERTEX_COUNT; i++) {
          const x = model.morph.interpolate({
            inputRange: [0, 1],
            outputRange: [circle[i][0], cookie[i][0]],
          })
          const y = model.morph.interpolate({
            inputRange: [0, 1],
            outputRange: [circle[i][1], cookie[i][1]],
          })
          if (i === 0) {
            cx.moveTo(x, y)
          }
          else {
            cx.lineTo(x, y)
          }
        }
        cx.closePath()
        cx.fill()
      }}
    />
  )
}
