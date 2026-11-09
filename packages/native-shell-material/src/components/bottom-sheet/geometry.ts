/**
 * The bottom sheet's DRAG-anchor geometry: the pinned settle rule both the
 * modal surface's pan and the standard dock's pan/handle use.
 *
 * References:
 * - .agents/skills/material-3/references/androidx-material3/SheetDefaults.kt:70-90
 *   (`SheetState(positionalThreshold, velocityThreshold)`), `:577-579`
 *   (`PositionalThreshold = 56.dp`, `VelocityThreshold = 125.dp`), `:727-760`
 *   (`rememberSheetState` passes those CONSTANTS — the positional threshold is
 *   56dp, not a fraction of the anchor distance).
 * - .agents/skills/material-3/references/androidx-material3/BottomSheet.kt:
 *   200-345 — the anchors: `Hidden at fullHeight`,
 *   `PartiallyExpanded at fullHeight - visibleHeight` and
 *   `Expanded at max(0, fullHeight - sheetHeight)`; the drag settles on
 *   `AnchoredDraggableDefaults.flingBehavior(positionalThreshold = { _ ->
 *   state.positionalThreshold.invoke() })`.
 * - androidx compose foundation `AnchoredDraggable.kt` at the pinned commit
 *   (not vendored in this repo): `computeTarget` at ~1485-1525 and
 *   `DefaultDraggableAnchors.closestAnchor` at ~1633-1650 — the exact maths
 *   mirrored below (a copy was fetched from the pinned commit for this review;
 *   nothing was added to the repo).
 *
 * OFFSET SPACE: this family's card is bottom-anchored, so an offset measures
 * how far the sheet is translated DOWN from its fully-open rest — larger =
 * further down, exactly androidx's anchor ordering (Expanded < Partial <
 * Hidden). `expanded` is therefore 0 here, where androidx computes
 * `max(0, fullHeight - sheetHeight)` for a sheet it places from the top; both
 * describe "fully open, resting at the bottom edge".
 */

/** androidx `SheetDefaults.PositionalThreshold` — 56dp, a CONSTANT (not a fraction). */
export const SHEET_POSITIONAL_THRESHOLD = 56
/** androidx `SheetDefaults.VelocityThreshold` — 125dp per second. */
export const SHEET_VELOCITY_THRESHOLD = 125

/** The states a release can settle on (the sheet's anchors + "no change"). */
export type BottomSheetDragTargetValue = 'expanded' | 'partial' | 'dismiss' | 'settle'

/**
 * The sheet's real anchor OFFSETS (distance translated down from the fully
 * open rest; ascending).
 */
export interface BottomSheetDragAnchors {
  /** The fully-open anchor's offset (0 in this family's bottom-anchored space). */
  expanded: number
  /** The partially-expanded anchor's offset; omit when the sheet has no partial anchor. */
  partial?: number
  /** The Hidden anchor's offset (fully off-screen); omit when the surface cannot dismiss (the inline dock). */
  hidden?: number
}

export interface BottomSheetDragInput {
  anchors: BottomSheetDragAnchors
  /** The anchor the sheet rests at when the drag begins. */
  current: 'expanded' | 'partial'
  /** The RELEASED offset in the same space (the drag's end, not the resting anchor). */
  offset: number
  /** The release velocity (positive = downward), points per second. */
  velocityY?: number
}

interface AnchorEntry {
  name: Exclude<BottomSheetDragTargetValue, 'settle'>
  position: number
}

/**
 * Where a released drag settles — androidx's `AnchoredDraggable.computeTarget`
 * over the sheet's REAL anchor positions (SheetDefaults' 56dp positional /
 * 125dp·s⁻¹ velocity thresholds, `SheetState` passing the constants):
 *
 * - velocity 0: the anchor with the SMALLEST |anchor − offset| (no direction).
 * - |velocity| ≥ 125: the nearest anchor from the released offset in the
 *   velocity's direction (`closestAnchor(offset, searchUpwards = v > 0)`).
 * - otherwise: `left` = the nearest anchor at or above the offset, `right` =
 *   the nearest at or below it; with `relative` measured from the anchor the
 *   velocity comes FROM (v > 0 starts at `left`, v < 0 at `right`) the target
 *   is the far anchor once `relative >= 56`, else the near one.
 *
 * The result is the anchor's name, or `'settle'` when it is the anchor the
 * sheet already rests at. A non-finite offset/velocity counts as no movement;
 * the offset is clamped into the anchor range first (a release outside it, or
 * a degenerate anchor set, cannot index past the ends — androidx's `!!` would
 * throw there, this returns the end anchor).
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

  /** androidx `closestAnchor`: absolute nearest, or the nearest in one direction. */
  const closest = (direction: -1 | 0 | 1): AnchorEntry => {
    let best = anchors[0]!
    let bestDistance = Number.POSITIVE_INFINITY
    for (const entry of anchors) {
      // Upward (direction -1) = smaller offsets (screen up), downward = larger.
      if (direction > 0 && entry.position < at)
        continue
      if (direction < 0 && entry.position > at)
        continue
      const distance = Math.abs(entry.position - at)
      // androidx keeps the LATER anchor on a tie (`distance <= minDistance`).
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
    // SheetState passes the CONSTANT 56, not `distance / 2` (the framework
    // default): computeTarget's `relativeThreshold` is the pinned 56dp here.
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
