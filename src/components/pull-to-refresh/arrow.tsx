/**
 * Pull-to-refresh's pulling mark: the 16dp Canvas whose recorded drawing is the pinned arc and
 * chevron (androidx PullToRefresh.kt:885-920 `drawArrow`).
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/pulltorefresh/PullToRefresh.kt
 *   (`SpinnerSize` 16.dp, `StrokeWidth` 2.5.dp, `ArrowValues`)
 */

import type { CanvasRenderingContext2D } from 'nsh'
import type { PullToRefreshModel } from './model'

import { Canvas } from 'nsh'
import { ARC_RADIUS, ARROW_HEIGHT, ARROW_WIDTH, SPINNER_SIZE, SPINNER_STROKE } from './geometry'
import { pullArrowNodes } from './motion'

/**
 * The pulling mark's recorded drawing (PullToRefresh.kt:885-920): a 16dp Canvas, a 2.5dp
 * butt-cap arc under the outer rotation, then the 10×5 chevron turned around the CANVAS
 * CENTER.
 */
export function PullToRefreshArrow(props: { model: PullToRefreshModel }) {
  const m = props.model
  const drawPullArrow = (cx: CanvasRenderingContext2D) => {
    const nodes = pullArrowNodes(m.pull, m.threshold())
    const center = SPINNER_SIZE / 2
    const arcRadius = ARC_RADIUS + SPINNER_STROKE / 2
    const halfArrow = nodes.scale.mul(ARROW_WIDTH / 2)
    const translateX = halfArrow.mul(-1).add(arcRadius + center)
    const translateY = center - SPINNER_STROKE
    cx.lineWidth = SPINNER_STROKE
    cx.lineCap = 'butt'
    cx.strokeStyle = m.indicatorColor()
    cx.globalAlpha = m.alpha
    cx.save()
    cx.translate(center, center)
    cx.rotate(nodes.outerRotation)
    cx.translate(-center, -center)
    cx.beginPath()
    cx.arc(center, center, arcRadius, nodes.startAngle, nodes.endAngle)
    cx.stroke()
    cx.restore()
    cx.save()
    cx.translate(center, center)
    cx.rotate(nodes.headRotation)
    cx.translate(-center, -center)
    cx.beginPath()
    cx.moveTo(translateX, translateY)
    cx.lineTo(center + arcRadius, nodes.scale.mul(ARROW_HEIGHT).add(translateY))
    cx.lineTo(halfArrow.add(center + arcRadius), translateY)
    cx.stroke()
    cx.restore()
  }
  return (
    <Canvas
      style={{ width: SPINNER_SIZE, height: SPINNER_SIZE }}
      draw={drawPullArrow}
    />
  )
}
