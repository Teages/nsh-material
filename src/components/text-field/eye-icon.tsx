/**
 * The password-visibility eye glyph, drawn locally because the shared icon set carries no eye.
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/accessibility.md
 * - .agents/skills/material-implementation/source/androidx-material3/SecureTextField.kt
 */

import type { CanvasRenderingContext2D } from 'nsh'

import { Canvas } from 'nsh'

/**
 * The visibility glyphs on the house 24-grid (stroke 2, round caps): an almond eye with a filled
 * pupil, struck through while the text hides. The shared icon set carries no eye.
 */
function drawEye(cx: CanvasRenderingContext2D, open: boolean) {
  cx.beginPath()
  cx.moveTo(2.5, 12)
  cx.bezierCurveTo(5.5, 7.2, 18.5, 7.2, 21.5, 12)
  cx.bezierCurveTo(18.5, 16.8, 5.5, 16.8, 2.5, 12)
  cx.closePath()
  cx.stroke()
  cx.beginPath()
  cx.arc(12, 12, 2.6, 0, Math.PI * 2)
  cx.fill()
  if (!open) {
    cx.beginPath()
    cx.moveTo(4.5, 4.5)
    cx.lineTo(19.5, 19.5)
    cx.stroke()
  }
}

export function EyeIcon(props: { open: boolean, size: number, color: string }) {
  return (
    <Canvas
      style={{ width: props.size, height: props.size }}
      draw={(cx) => {
        const scale = props.size / 24
        cx.scale(scale, scale)
        cx.strokeStyle = props.color
        cx.fillStyle = props.color
        cx.lineWidth = 2
        cx.lineCap = 'round'
        cx.lineJoin = 'round'
        drawEye(cx, props.open)
      }}
    />
  )
}
