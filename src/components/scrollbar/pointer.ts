/**
 * The interactive scrollbar's pure pointer math: where a point lands along the
 * track, and the scroll position a thumb drag or a track press asks for.
 * Numbers in, numbers out — no props, tokens, signals or events. (The gesture's
 * state machine is ./gesture, the thumb's extents ./geometry, placement
 * ./layout.)
 *
 * A point is given either in the scroll viewport's frame (the bar's outer box)
 * or in the track's own box (the hit surface's local coordinates). Its
 * position ON the track is the distance from the end the offset 0 sits at, so
 * a right-to-left horizontal track reads from its right end.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/InteractiveScrollbar.kt
 *   (`getTrackAxisPosition`, `isPointInTrack`, `isPointInThumb`,
 *   `processThumbDragMove`, `jumpToTrackPosition`)
 */

import type { ScrollbarThumbGeometry } from './geometry'

/** A point in the scroll viewport's frame, in points. */
export interface ScrollbarPoint {
  readonly x: number
  readonly y: number
}

/** The track's box in the viewport frame: where the bar's hit surface sits. */
export function scrollbarTrackBox(geometry: ScrollbarThumbGeometry): {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
} {
  return geometry.orientation === 'vertical'
    ? {
        x: geometry.crossStart,
        y: geometry.trackStart,
        width: geometry.thickness,
        height: geometry.trackLength,
      }
    : {
        x: geometry.trackStart,
        y: geometry.crossStart,
        width: geometry.trackLength,
        height: geometry.thickness,
      }
}

/** A track-local point in the viewport frame (the track box's origin added). */
export function scrollbarTrackLocalToViewport(
  geometry: ScrollbarThumbGeometry,
  x: number,
  y: number,
): ScrollbarPoint {
  const box = scrollbarTrackBox(geometry)
  return { x: box.x + x, y: box.y + y }
}

function inBox(geometry: ScrollbarThumbGeometry, x: number, y: number): boolean {
  return x >= 0 && x < geometry.trackLength && y >= 0 && y < geometry.thickness
}

/**
 * A viewport-frame point's distance along the track from the end the offset 0
 * sits at — unclamped: negative before it, past `trackLength` after it, as a
 * captured pointer may travel off the track (the drag target clamps instead).
 */
export function scrollbarTrackDistance(
  geometry: ScrollbarThumbGeometry,
  point: ScrollbarPoint,
): number {
  const box = scrollbarTrackBox(geometry)
  const main = geometry.orientation === 'vertical'
    ? point.y - box.y
    : point.x - box.x
  // A right-to-left horizontal track mirrors: its offset-0 end is the right one.
  return geometry.orientation === 'horizontal' && geometry.direction === 'rtl'
    ? geometry.trackLength - main
    : main
}

/**
 * A viewport-frame point's distance along the track when it is in the track's
 * box, else `null`. The box is half-open on both axes, like androidx's
 * `isPointInTrack`.
 */
export function scrollbarTrackPosition(
  geometry: ScrollbarThumbGeometry,
  point: ScrollbarPoint,
): number | null {
  const box = scrollbarTrackBox(geometry)
  const main = geometry.orientation === 'vertical'
    ? point.y - box.y
    : point.x - box.x
  const cross = geometry.orientation === 'vertical'
    ? point.x - box.x
    : point.y - box.y
  return inBox(geometry, main, cross)
    ? scrollbarTrackDistance(geometry, point)
    : null
}

/** [[scrollbarTrackDistance]] for a point in the track's own box. */
export function scrollbarTrackLocalDistance(
  geometry: ScrollbarThumbGeometry,
  x: number,
  y: number,
): number {
  const local = geometry.orientation === 'vertical'
    ? y
    : x
  return geometry.orientation === 'horizontal' && geometry.direction === 'rtl'
    ? geometry.trackLength - local
    : local
}

/** [[scrollbarTrackPosition]] for a point in the track's own box. */
export function scrollbarTrackLocalPosition(
  geometry: ScrollbarThumbGeometry,
  x: number,
  y: number,
): number | null {
  const main = geometry.orientation === 'vertical'
    ? y
    : x
  const cross = geometry.orientation === 'vertical'
    ? x
    : y
  return inBox(geometry, main, cross)
    ? scrollbarTrackLocalDistance(geometry, x, y)
    : null
}

/** The thumb's travel: how far its start can move along the track. */
export function scrollbarThumbTravel(geometry: ScrollbarThumbGeometry): number {
  return Math.max(0, geometry.trackLength - geometry.thumbLength)
}

/**
 * Where the thumb starts on the track (0 at the offset-0 end, at most its
 * travel), from the scroll fraction it is drawn at.
 */
export function scrollbarThumbStartOnTrack(geometry: ScrollbarThumbGeometry): number {
  return geometry.fraction * scrollbarThumbTravel(geometry)
}

/**
 * Whether an on-track position is on the thumb. The start edge counts and so
 * does the end edge (androidx's `isPointInThumb` is inclusive at both).
 */
export function scrollbarIsOnThumb(geometry: ScrollbarThumbGeometry, onTrack: number): boolean {
  const start = scrollbarThumbStartOnTrack(geometry)
  return onTrack >= start && onTrack <= start + geometry.thumbLength
}

/**
 * The grab offset to hold while dragging: how far the pointer sits from the
 * thumb's start edge when it grabs it, kept inside the thumb.
 */
export function scrollbarThumbGrabOffset(
  geometry: ScrollbarThumbGeometry,
  onTrack: number,
): number {
  return clamp(
    onTrack - scrollbarThumbStartOnTrack(geometry),
    0,
    geometry.thumbLength,
  )
}

/**
 * The scroll fraction (0..1) a thumb drag asks for: the thumb keeps its grab
 * offset under the pointer, inside its travel.
 */
export function scrollbarThumbDragFraction(
  geometry: ScrollbarThumbGeometry,
  onTrack: number,
  grabOffset: number,
): number {
  const travel = scrollbarThumbTravel(geometry)
  return travel > 0
    ? clamp(onTrack - grabOffset, 0, travel) / travel
    : 0
}

/**
 * The scroll fraction (0..1) a track press asks for: the thumb jumps so its
 * center lands on the pointer, clamped to the track's ends.
 */
export function scrollbarTrackJumpFraction(
  geometry: ScrollbarThumbGeometry,
  onTrack: number,
): number {
  const travel = scrollbarThumbTravel(geometry)
  return travel > 0
    ? clamp(onTrack - geometry.thumbLength / 2, 0, travel) / travel
    : 0
}

/** The scroll offset (points along the axis) a position fraction asks for. */
export function scrollbarOffsetForFraction(
  fraction: number,
  contentSize: number,
  viewportSize: number,
): number {
  return fraction * Math.max(0, contentSize - viewportSize)
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}
