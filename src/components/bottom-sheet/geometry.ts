/**
 * The bottom sheet's DRAG-anchor geometry: the pinned settle rule both the modal surface's
 * pan and the standard dock's pan/handle use, plus the anchor positions and the dock's height
 * clamp that rule is applied to.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/SheetDefaults.kt:70-90,
 *   :577-579, :727-760 (`SheetState` passes the CONSTANT 56dp positional threshold)
 * - .agents/skills/material-implementation/source/androidx-material3/BottomSheet.kt:200-345 (the
 *   anchors: Hidden at fullHeight, PartiallyExpanded at fullHeight − visibleHeight,
 *   Expanded at max(0, fullHeight − sheetHeight))
 * - androidx compose foundation `AnchoredDraggable.kt` at the pinned commit (not vendored):
 *   `computeTarget` ~1485-1525, `closestAnchor` ~1633-1650
 *
 * OFFSET SPACE: the card is bottom-anchored, so an offset measures how far the sheet is
 * translated DOWN from its fully-open rest (larger = further down, androidx's ordering).
 */

import type { SheetAnchor } from './types'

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

/** The partial anchor: 50% of the window (guidelines.md §Modal caps the initial position there). */
export const SHEET_PARTIAL_FRACTION = 0.5
/** 1pt of layout rounding tolerance between the two anchors. */
export const SHEET_ANCHOR_EPSILON = 1

/** Half the window, rounded: the partial anchor's cap (both variants measure it the same). */
export function sheetPartialCap(windowHeight: number): number {
  return Math.round(windowHeight * SHEET_PARTIAL_FRACTION)
}

/** Whether a second anchor exists at all (androidx builds the partial one only when it differs). */
export function sheetHasTwoAnchors(naturalHeight: number, partialCap: number): boolean {
  return naturalHeight > partialCap + SHEET_ANCHOR_EPSILON
}

/**
 * Whether the MODAL settles between two anchors: androidx builds the partial one only when it
 * differs from the expanded one, and `skipPartiallyExpanded` drops it whatever the height
 * (`rememberModalBottomSheetState`: the enabled values are Hidden and Expanded alone).
 */
export function sheetModalHasTwoAnchors(input: {
  naturalHeight: number
  partialCap: number
  skipPartiallyExpanded?: boolean
}): boolean {
  return !input.skipPartiallyExpanded && sheetHasTwoAnchors(input.naturalHeight, input.partialCap)
}

/** The modal's anchor set, in the OFFSET space `bottomSheetDragTarget` reads. */
export interface SheetModalAnchors {
  expanded: number
  partial?: number
  hidden: number
}

/**
 * The OFFSET model (pinned: BottomSheet.kt:299-308): the card is BOTTOM-anchored, so all
 * offsets are measured from the fully-open rest — `expanded = 0`, `partial = naturalHeight
 * − partialCap` (built only when a second anchor exists), `hidden = naturalHeight`.
 */
export function sheetModalAnchors(input: {
  naturalHeight: number
  partialCap: number
  twoAnchors: boolean
}): SheetModalAnchors {
  return {
    expanded: 0,
    ...(input.twoAnchors
      ? {
          partial: Math.max(0, input.naturalHeight - input.partialCap),
        }
      : {}),
    hidden: Math.max(0, input.naturalHeight),
  }
}

/** An anchor's rest offset (a one-anchor sheet's `partial` rests at `expanded`). */
export function sheetAnchorOffset(anchor: SheetAnchor, anchors: SheetModalAnchors): number {
  return anchor === 'partial'
    ? (anchors.partial ?? 0)
    : anchors.expanded
}

/** The standard dock's two anchor heights and the frame the live drag paints. */
export interface SheetDockHeights {
  collapsed: number
  expanded: number
  /** The frame to paint: the resting anchor plus the live lift, clamped between the anchors. */
  shown: number
}

/**
 * The dock's heights: the peek, the natural content height (handle, pinned slots and body) and
 * the lift clamped between them.
 */
export function sheetDockHeights(input: {
  /** The collapsed (peek) height; an unanchored dock passes 0. */
  peek: number
  /** The handle's block (the 32×4 pill inside its 22/22 wrapper). */
  handleBlock: number
  /** The pinned `header`'s and `footer`'s heights together (0 without them). */
  pinnedBlock?: number
  /** The body's measured content height. */
  bodyNatural: number
  expanded: boolean
  /** The live drag's lift in points (positive = pulled up). */
  lift: number
}): SheetDockHeights {
  const collapsed = input.peek
  const expanded = Math.max(collapsed, input.handleBlock + (input.pinnedBlock ?? 0) + input.bodyNatural)
  const resting = input.expanded
    ? expanded
    : collapsed
  return {
    collapsed,
    expanded,
    shown: Math.min(expanded, Math.max(collapsed, resting + input.lift)),
  }
}

/** The dock's pan anchors in the modal's offset space: the dock has NO Hidden anchor. */
export function sheetDockAnchors(input: {
  peek: number
  handleBlock: number
  /** The pinned `header`'s and `footer`'s heights together (0 without them). */
  pinnedBlock?: number
  bodyNatural: number
}): { expanded: number, partial: number } {
  const open = 0
  const peekValue = input.peek
  return {
    expanded: open,
    partial: Math.max(open, input.handleBlock + (input.pinnedBlock ?? 0) + input.bodyNatural - peekValue),
  }
}
