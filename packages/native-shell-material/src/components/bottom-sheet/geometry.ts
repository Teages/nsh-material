/**
 * The bottom sheet's DRAG-anchor geometry: the pinned settle rule both the modal surface's
 * pan and the standard dock's pan/handle use.
 *
 * References:
 * - .agents/skills/material-3/references/androidx-material3/SheetDefaults.kt:70-90,
 *   :577-579, :727-760 (`SheetState` passes the CONSTANT 56dp positional threshold)
 * - .agents/skills/material-3/references/androidx-material3/BottomSheet.kt:200-345 (the
 *   anchors: Hidden at fullHeight, PartiallyExpanded at fullHeight − visibleHeight,
 *   Expanded at max(0, fullHeight − sheetHeight))
 * - androidx compose foundation `AnchoredDraggable.kt` at the pinned commit (not vendored):
 *   `computeTarget` ~1485-1525, `closestAnchor` ~1633-1650
 *
 * OFFSET SPACE: the card is bottom-anchored, so an offset measures how far the sheet is
 * translated DOWN from its fully-open rest (larger = further down, androidx's ordering).
 */

/** androidx `SheetDefaults.PositionalThreshold` — 56dp, a CONSTANT (not a fraction). */
export const SHEET_POSITIONAL_THRESHOLD = 56
/** androidx `SheetDefaults.VelocityThreshold` — 125dp per second. */
export const SHEET_VELOCITY_THRESHOLD = 125

export type BottomSheetDragTargetValue = 'expanded' | 'partial' | 'dismiss' | 'settle'

export interface BottomSheetDragAnchors {
  expanded: number
  partial?: number
  hidden?: number
}

export interface BottomSheetDragInput {
  anchors: BottomSheetDragAnchors
  current: 'expanded' | 'partial'
  offset: number
  velocityY?: number
}

interface AnchorEntry {
  name: Exclude<BottomSheetDragTargetValue, 'settle'>
  position: number
}

/**
 * Where a released drag settles — androidx's `AnchoredDraggable.computeTarget` over the
 * sheet's REAL anchor positions: velocity 0 takes the nearest anchor; |velocity| ≥ 125 takes
 * the nearest in its direction; otherwise the far anchor once the distance from the anchor
 * the velocity comes FROM reaches the constant 56dp, else the near one.
 */
export function bottomSheetDragTarget(input: BottomSheetDragInput): BottomSheetDragTargetValue {
  const offset = Number.isFinite(input.offset)
    ? input.offset as number
    : 0
  const velocity = Number.isFinite(input.velocityY)
    ? input.velocityY as number
    : 0
  const anchors: AnchorEntry[] = []
  const push = (name: AnchorEntry['name'], position: number | undefined) => {
    if (position === undefined || !Number.isFinite(position))
      return
    if (anchors.some(entry => entry.position === position))
      return
    anchors.push({ name, position })
  }
  push('expanded', input.anchors.expanded)
  push('partial', input.anchors.partial)
  push('dismiss', input.anchors.hidden)
  anchors.sort((a, b) => a.position - b.position)
  if (anchors.length === 0)
    return 'settle'
  const min = anchors[0]!.position
  const max = anchors[anchors.length - 1]!.position
  const at = Math.min(max, Math.max(min, offset))

  const closest = (direction: -1 | 0 | 1): AnchorEntry => {
    let best = anchors[0]!
    let bestDistance = Number.POSITIVE_INFINITY
    for (const entry of anchors) {
      if (direction > 0 && entry.position < at)
        continue
      if (direction < 0 && entry.position > at)
        continue
      const distance = Math.abs(entry.position - at)
      if (distance <= bestDistance) {
        best = entry
        bestDistance = distance
      }
    }
    return best
  }

  let target: AnchorEntry
  if (velocity === 0) {
    target = closest(0)
  }
  else if (Math.abs(velocity) >= SHEET_VELOCITY_THRESHOLD) {
    target = closest(velocity > 0
      ? 1
      : -1)
  }
  else {
    const downward = velocity > 0
    const left = closest(-1)
    const right = closest(1)
    const threshold = SHEET_POSITIONAL_THRESHOLD
    const from = downward
      ? left
      : right
    const relative = Math.abs(from.position - at)
    target = relative >= threshold
      ? (downward
          ? right
          : left)
      : (downward
          ? left
          : right)
  }
  return target.name === input.current
    ? 'settle'
    : target.name
}
