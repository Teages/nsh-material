/**
 * The password-visibility eye glyph, drawn locally because the shared icon set carries no eye.
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/accessibility.md
 * - .agents/skills/material-implementation/source/androidx-material3/SecureTextField.kt
 */

import type { CanvasRenderingContext2D } from 'nsh'

import { Canvas } from 'nsh'

type Point = [number, number]
type Cubic = [Point, Point, Point, Point]

/** Upper-left lid quarter: left corner to top centre. */
const UPPER_LEFT: Cubic = [
  [2.5, 12],
  [5.5, 7],
  [8.5, 5],
  [12, 5],
]
/** Upper-right lid quarter: top centre to right corner. */
const UPPER_RIGHT: Cubic = [
  [12, 5],
  [15.5, 5],
  [18.5, 7],
  [21.5, 12],
]
/** Lower-left lid quarter: left corner to bottom centre. */
const LOWER_LEFT: Cubic = [
  [2.5, 12],
  [5.5, 17],
  [8.5, 19],
  [12, 19],
]
/** Lower-right lid quarter: bottom centre to right corner. */
const LOWER_RIGHT: Cubic = [
  [12, 19],
  [15.5, 19],
  [18.5, 17],
  [21.5, 12],
]

/** Perpendicular clearance of the lid ends from the slash centreline (|x-y| = 4). */
const LID_CLEARANCE = 4
/** Angular half-gap in the iris ring around the slash crossings (asin(2.5 / 4)). */
const RING_GAP = Math.asin(2.5 / 4)

function cubicPoint(cubic: Cubic, t: number): Point {
  const u = 1 - t
  const [p0, p1, p2, p3] = cubic
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ]
}

/** de Casteljau split of a cubic at `t` into its two halves. */
function splitCubic(cubic: Cubic, t: number): [Cubic, Cubic] {
  const lerp = (a: Point, b: Point): Point => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
  ]
  const [p0, p1, p2, p3] = cubic
  const q0 = lerp(p0, p1)
  const q1 = lerp(p1, p2)
  const q2 = lerp(p2, p3)
  const r0 = lerp(q0, q1)
  const r1 = lerp(q1, q2)
  const s = lerp(r0, r1)
  return [
    [p0, q0, r0, s],
    [s, r1, q2, p3],
  ]
}

/** Parameter where `x - y` first reaches `target` on a monotonic lid quarter. */
function clearanceT(cubic: Cubic, target: number): number {
  let lo = 0
  let hi = 1
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2
    const point = cubicPoint(cubic, mid)
    if (point[0] - point[1] < target)
      lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

function strokeCubic(cx: CanvasRenderingContext2D, [p0, p1, p2, p3]: Cubic) {
  cx.moveTo(p0[0], p0[1])
  cx.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], p3[0], p3[1])
}

function drawEye(cx: CanvasRenderingContext2D, off: boolean) {
  cx.beginPath()
  if (!off) {
    strokeCubic(cx, UPPER_LEFT)
    strokeCubic(cx, UPPER_RIGHT)
    strokeCubic(cx, LOWER_LEFT)
    strokeCubic(cx, LOWER_RIGHT)
    cx.stroke()
  }
  else {
    // Split the two lid quarters the slash crosses, keeping both ends clear of it.
    for (const quarter of [UPPER_LEFT, LOWER_RIGHT]) {
      const before = splitCubic(quarter, clearanceT(quarter, -LID_CLEARANCE))[0]
      const after = splitCubic(quarter, clearanceT(quarter, LID_CLEARANCE))[1]
      strokeCubic(cx, before)
      strokeCubic(cx, after)
    }
    strokeCubic(cx, UPPER_RIGHT)
    strokeCubic(cx, LOWER_LEFT)
    cx.stroke()
  }

  // Hollow iris ring, broken around the slash while off.
  cx.beginPath()
  if (!off) {
    cx.arc(12, 12, 4, 0, Math.PI * 2)
  }
  else {
    const angle = Math.PI / 4
    cx.arc(12, 12, 4, angle + RING_GAP, 5 * angle - RING_GAP)
    cx.stroke()
    cx.beginPath()
    cx.arc(12, 12, 4, 5 * angle + RING_GAP, angle - RING_GAP + Math.PI * 2)
  }
  cx.stroke()

  if (off) {
    cx.beginPath()
    cx.moveTo(3, 3)
    cx.lineTo(21, 21)
    cx.stroke()
  }
}

export function EyeIcon(props: { off: boolean, size: number, color: string }) {
  return (
    <Canvas
      style={{ width: props.size, height: props.size }}
      draw={(cx) => {
        const scale = props.size / 24
        cx.scale(scale, scale)
        cx.strokeStyle = props.color
        cx.lineWidth = 2
        cx.lineCap = 'round'
        cx.lineJoin = 'round'
        drawEye(cx, props.off)
      }}
    />
  )
}
