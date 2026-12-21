/**
 * `AnimatedFab`'s drawable container: the two silhouettes' canvas points, the per-vertex radius
 * interpolation between them and the elevation shadow drawn ON the morphed path (so the cookie's
 * bites show the shadow following its silhouette, never a circular halo).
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

/** Padding around the 56dp face for the canvas shadow (level3/4 offset + blur + spread ≤ 20). */
const SHADOW_PAD = 24
/**
 * Source exile for a shadow pass: the shape is drawn far off-canvas while the
 * shadow offset brings its shadow back in place, so the shape's own fill cannot
 * spill around the silhouette when the path is inflated by the layer's spread.
 */
const SHADOW_SOURCE_EXILE = 10000

export function AnimatedFabCanvas(props: { model: AnimatedFabModel }) {
  const model = props.model
  const size = model.size()
  return (
    // Per-vertex radius interpolation on the shared grid: animated values
    // replay natively, so the draw re-runs on the colorway / interaction
    // signals but not per morph frame.
    <Canvas
      style={{
        position: 'absolute',
        left: -SHADOW_PAD,
        top: -SHADOW_PAD,
        width: size.width + SHADOW_PAD * 2,
        height: size.height + SHADOW_PAD * 2,
        pointerEvents: 'none',
      }}
      draw={(cx, { width, height }) => {
        const box = Math.min(width, height) - SHADOW_PAD * 2
        const half = box / 2
        const centerX = width / 2
        const centerY = height / 2
        const baseRadius = Math.max(0, half - 0.5)
        const circle = animatedFabPoints('circle', box)
        const cookie = animatedFabPoints('cookie', box)
        /**
         * Traces the morphed silhouette, inflated by `spread` about the centre
         * (exact for the circle, a fine approximation for the cookie — Canvas
         * shadows have no spread) and shifted by `shiftX`.
         */
        const trace = (spread: number, shiftX: number) => {
          const scale = baseRadius > 0
            ? Math.max(0, (baseRadius + spread) / baseRadius)
            : 1
          cx.beginPath()
          for (let i = 0; i < VERTEX_COUNT; i++) {
            const x = model.morph.interpolate({
              inputRange: [0, 1],
              outputRange: [
                centerX + (circle[i][0] - half) * scale + shiftX,
                centerX + (cookie[i][0] - half) * scale + shiftX,
              ],
            })
            const y = model.morph.interpolate({
              inputRange: [0, 1],
              outputRange: [
                centerY + (circle[i][1] - half) * scale,
                centerY + (cookie[i][1] - half) * scale,
              ],
            })
            if (i === 0) {
              cx.moveTo(x, y)
            }
            else {
              cx.lineTo(x, y)
            }
          }
          cx.closePath()
        }

        const fill = model.fillColor()
        const layers = model.shadowLayers()
        for (const layer of layers) {
          trace(layer.spread, -SHADOW_SOURCE_EXILE)
          cx.fillStyle = fill
          cx.shadowColor = layer.color
          cx.shadowBlur = layer.blur
          cx.shadowOffsetX = layer.offsetX + SHADOW_SOURCE_EXILE
          cx.shadowOffsetY = layer.offsetY
          cx.fill()
        }
        // The shape itself goes on top with no shadow (the layers above only
        // cast their shadow into the padded canvas).
        trace(0, 0)
        cx.shadowColor = 'transparent'
        cx.shadowBlur = 0
        cx.shadowOffsetX = 0
        cx.shadowOffsetY = 0
        cx.fillStyle = fill
        cx.fill()
      }}
    />
  )
}
