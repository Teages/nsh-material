/**
 * Pull-to-refresh's pure value math: the pull fraction and its convenience scale, the pinned
 * arrow's angle table, its alpha target and its drawing frame. Numbers in, numbers out — no
 * props, tokens or signals. (Placement lives in ./layout, the AnimatedNode mirror in ./motion.)
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/pulltorefresh/PullToRefresh.kt
 */

/** androidx `PositionalThreshold`; the pure helper runs outside a component scope. */
const DEFAULT_THRESHOLD = 80

/** The default indicator content's glyph size and stroke (PullToRefresh.kt `SpinnerSize` / `StrokeWidth`). */
export const SPINNER_SIZE = 16
export const SPINNER_STROKE = 2.5
/** The pinned arrow's arc radius, arrow width/height and alpha ends. */
export const ARC_RADIUS = 5.5
export const ARROW_WIDTH = 10
export const ARROW_HEIGHT = 5
export const MIN_ALPHA = 0.3
const MAX_ALPHA = 1

/** The pull's fraction toward the refresh threshold, 0..1 (clamped). */
export function pullRefreshProgress(pull: number, threshold: number): number {
  const t = Number.isFinite(threshold) && threshold > 0
    ? threshold
    : DEFAULT_THRESHOLD
  const v = Number.isFinite(pull)
    ? pull
    : 0
  return Math.min(1, Math.max(0, v / t))
}

/** A commonly used indicator scale: `min` at rest → 1 at the threshold. */
export function pullRefreshScale(pull: number, threshold: number, min = 0.6): number {
  const lo = Number.isFinite(min)
    ? Math.min(1, Math.max(0, min))
    : 0.6
  return lo + (1 - lo) * pullRefreshProgress(pull, threshold)
}

/**
 * The pinned pull indicator's arc/arrow values (androidx PullToRefresh.kt:822-950
 * `ArrowValues`), in DEGREES: `adjustedPercent = max(min(1, p) - 0.4, 0) * 5/3`,
 * `tensionPercent = linearTension - linearTension²/4`, `endTrim = adjustedPercent * 0.8`,
 * `rotation = (-0.25 + 0.4*adjustedPercent + tensionPercent) * 0.5`. Pure; the Canvas binds AnimatedNode versions.
 */
export function pullRefreshArrow(progress: number): {
  rotation: number
  startAngle: number
  endAngle: number
  scale: number
} {
  const p = Number.isFinite(progress)
    ? Math.max(0, progress)
    : 0
  const adjustedPercent = Math.max(Math.min(1, p) - 0.4, 0) * 5 / 3
  const overshootPercent = Math.abs(p) - 1
  const linearTension = Math.min(2, Math.max(0, overshootPercent))
  const tensionPercent = linearTension - linearTension ** 2 / 4
  const endTrim = adjustedPercent * 0.8
  const rotation = (-0.25 + 0.4 * adjustedPercent + tensionPercent) * 0.5
  return {
    rotation,
    startAngle: rotation * 360,
    endAngle: (rotation + endTrim) * 360,
    scale: Math.min(1, adjustedPercent),
  }
}

/** The arrow alpha's TARGET (androidx PullToRefresh.kt:825): `progress >= 1` → MaxAlpha, else MinAlpha. */
export function pullRefreshAlphaTarget(pull: number, threshold: number): number {
  const t = Number.isFinite(threshold) && threshold > 0
    ? threshold
    : DEFAULT_THRESHOLD
  const v = Number.isFinite(pull)
    ? pull
    : 0
  return v >= t
    ? MAX_ALPHA
    : MIN_ALPHA
}

/**
 * The pinned arrow FRAME for a 16dp canvas, in the order androidx draws it
 * (PullToRefresh.kt:885-920 `drawArrow`): the path is translated to the arc's edge FIRST, then
 * the DrawScope `rotate` turns the CANVAS around its center. Angles are radians.
 */
export function pullRefreshArrowFrame(progress: number, size = SPINNER_SIZE): {
  pivot: { x: number, y: number }
  points: Array<{ x: number, y: number }>
  outerRotation: number
  headRotation: number
  startAngle: number
  endAngle: number
  arcRadius: number
  stroke: number
  scale: number
} {
  const arrow = pullRefreshArrow(progress)
  const center = size / 2
  const arcRadius = ARC_RADIUS + SPINNER_STROKE / 2
  const stroke = SPINNER_STROKE
  const inset = ARROW_WIDTH / 2 * arrow.scale
  const translateX = arcRadius + center - inset
  const translateY = center - stroke
  const rad = Math.PI / 180
  return {
    pivot: { x: center, y: center },
    points: [
      { x: translateX, y: translateY },
      { x: translateX + ARROW_WIDTH / 2 * arrow.scale, y: translateY + ARROW_HEIGHT * arrow.scale },
      { x: translateX + ARROW_WIDTH * arrow.scale, y: translateY },
    ],
    // DrawScope.rotate turns the canvas around its center; the head adds the END angle.
    outerRotation: arrow.rotation * rad,
    headRotation: (arrow.rotation + arrow.endAngle - stroke) * rad,
    startAngle: arrow.startAngle * rad,
    endAngle: arrow.endAngle * rad,
    arcRadius,
    stroke,
    scale: arrow.scale,
  }
}
