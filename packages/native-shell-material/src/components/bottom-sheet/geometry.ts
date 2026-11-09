/**
 * The bottom sheet's DRAG-anchor geometry: the pinned settle rule both the
 * modal surface's pan and the standard dock's pan/handle use.
 *
 * References:
 * - .agents/skills/material-3/references/androidx-material3/SheetDefaults.kt:74-90
 *   (`SheetState(positionalThreshold, velocityThreshold)` — the positional
 *   threshold "is the distance from the start of a transition … added or
 *   subtracted from/to the origin offset", the velocity threshold is the speed
 *   "the end velocity has to exceed in order to animate to the next state, even
 *   if the positionalThreshold has not been reached") and `:577-579`
 *   (`PositionalThreshold = 56.dp`, `VelocityThreshold = 125.dp`).
 * - .agents/skills/material-3/references/androidx-material3/
 *   BottomSheetScaffold.kt:269-345 (the standard sheet's anchors:
 *   PartiallyExpanded at `layoutHeight - peekHeightPx`, Hidden at
 *   `layoutHeight`, Expanded at `layoutHeight - sheetHeight`).
 */

/** androidx `SheetDefaults.PositionalThreshold` — 56dp from the drag's start. */
export const SHEET_POSITIONAL_THRESHOLD = 56
/** androidx `SheetDefaults.VelocityThreshold` — 125dp per second. */
export const SHEET_VELOCITY_THRESHOLD = 125

/** The anchors a release can land on (the sheet's three states). */
export type BottomSheetDragTargetValue = 'expanded' | 'partial' | 'dismiss' | 'settle'

export interface BottomSheetDragInput {
  /** The anchor the sheet rests at when the drag begins. */
  anchor: 'partial' | 'expanded'
  /** Whether the content has a partial anchor of its own (androidx `hasPartiallyExpandedState`). */
  twoAnchors: boolean
  /** The drag's total offset along the sheet axis (negative = up). */
  y?: number
  /** The release velocity along the sheet axis (negative = up), points per second. */
  velocityY?: number
}

/**
 * Where a released drag settles — androidx's `AnchoredDraggable` settle rule
 * with the pinned thresholds, searched FROM THE RELEASE OFFSET.
 *
 * The EFFECTIVE direction is the release velocity when it passes the pinned
 * velocity threshold, otherwise the offset when it passes the positional
 * threshold, otherwise none (a cancelled or unmoved release settles). The
 * target is the next anchor in that direction from the released offset
 * (SheetDefaults.kt:82-85 — the velocity threshold lets the end velocity
 * "animate to the next state, even if the positionalThreshold has not been
 * reached"; the positional doc measures "the distance from the start of a
 * transition", i.e. the search starts where the finger let go):
 *
 * - effective direction UP with the offset ABOVE the current anchor → the next
 *   anchor up from the offset, i.e. a `partial` two-anchor sheet goes to
 *   `expanded`; anything already expanded (or a single-anchor sheet) has no
 *   anchor above the release point and settles.
 * - effective direction DOWN with the offset BELOW the current anchor → an
 *   `expanded` two-anchor sheet goes back to `partial`; a `partial` sheet
 *   (with or without its own partial anchor) goes to `dismiss` — the Hidden
 *   anchor (androidx's `settleToDismiss`: only a sheet that is NOT expanded
 *   dismisses; ModalBottomSheet.kt:125-133).
 * - Anything else settles: in particular a velocity pointing OPPOSITE the
 *   release offset (y −100 with a +600 flick, y +100 with a −600 flick) can
 *   only reach the CURRENT anchor from where it let go. A ZERO offset does not
 *   block a flick — the velocity threshold exists for a release that barely
 *   moved.
 *
 * Thresholds are INCLUSIVE (exactly 56dp / 125dp·s⁻¹ counts as passed — the
 * pinned values are themselves the boundary). The function is total: a
 * non-finite offset or velocity counts as no movement.
 */
export function bottomSheetDragTarget(input: BottomSheetDragInput): BottomSheetDragTargetValue {
  const y = Number.isFinite(input.y)
    ? input.y as number
    : 0
  const velocity = Number.isFinite(input.velocityY)
    ? input.velocityY as number
    : 0
  // The effective direction: the velocity when it passes its threshold (it may
  // animate "even if the positionalThreshold has not been reached"), else the
  // offset when it passes the positional threshold, else none.
  const effective = Math.abs(velocity) >= SHEET_VELOCITY_THRESHOLD
    ? Math.sign(velocity)
    : Math.abs(y) >= SHEET_POSITIONAL_THRESHOLD
      ? Math.sign(y)
      : 0
  // The next anchor is searched FROM THE RELEASE POINT: the effective
  // direction may not point back AGAINST the released offset (the offset's
  // sign is the gate; a zero offset does not block a flick — the velocity
  // threshold exists precisely for a flick that barely moved).
  if (effective < 0 && y <= 0) {
    return input.anchor === 'partial' && input.twoAnchors
      ? 'expanded'
      : 'settle'
  }
  if (effective > 0 && y >= 0) {
    return input.anchor === 'expanded' && input.twoAnchors
      ? 'partial'
      : 'dismiss'
  }
  return 'settle'
}
