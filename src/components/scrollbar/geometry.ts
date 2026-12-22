/**
 * The scrollbar's pure value math: the track and thumb extents along the scroll axis, and where
 * the thumb starts. Numbers in, numbers out — no props, tokens or signals. (Placement lives in
 * ./layout.)
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/Scrollbar.kt
 * - .agents/skills/material-design/references/foundations/writing/text-resizing.md
 */

import type { ScrollbarDirection, ScrollbarOrientation } from './types'

// NOTE: standalone geometry needs fallback values outside the theme scope.
const DEFAULTS = {
  thickness: 4,
  thumbMinLength: 24,
  thumbMaxLengthFraction: 0.9,
  mainAxisInset: 2,
  crossAxisInset: 0,
}

export interface ScrollbarGeometryInput {
  offset: number
  contentSize: number
  /** Viewport extent along the scroll axis, in points. */
  viewportSize: number
  /** Viewport extent perpendicular to the scroll axis, in points. */
  crossAxisSize: number
  orientation?: ScrollbarOrientation
  /** Layout direction (default `ltr`). */
  direction?: ScrollbarDirection
  thickness?: number
  thumbMinLength?: number
  thumbMaxLengthFraction?: number
  mainAxisInset?: number
  crossAxisInset?: number
}

export interface ScrollbarThumbGeometry {
  orientation: ScrollbarOrientation
  /** The layout direction the thumb travels in (mirrors a horizontal RTL track). */
  direction: ScrollbarDirection
  thickness: number
  trackStart: number
  trackLength: number
  thumbStart: number
  thumbLength: number
  /** Cross-axis start coordinate in points (x if vertical, y if horizontal). */
  crossStart: number
  /** Fraction of the scrollable distance traversed, from 0 to 1. */
  fraction: number
}

function finite(n: number, fallback: number): number {
  return Number.isFinite(n)
    ? n
    : fallback
}

/** Returns the thumb geometry, or `null` if content fits or the track is too short. */
export function scrollbarThumbGeometry(input: ScrollbarGeometryInput): ScrollbarThumbGeometry | null {
  const orientation = input.orientation ?? 'vertical'
  const direction = input.direction ?? 'ltr'
  const content = finite(input.contentSize, 0)
  const viewport = finite(input.viewportSize, 0)
  const crossAxisSize = finite(input.crossAxisSize, 0)
  const thickness = Math.max(0, finite(input.thickness ?? DEFAULTS.thickness, DEFAULTS.thickness))
  const mainInset = Math.max(0, finite(input.mainAxisInset ?? DEFAULTS.mainAxisInset, DEFAULTS.mainAxisInset))
  const crossInset = Math.max(0, finite(input.crossAxisInset ?? DEFAULTS.crossAxisInset, DEFAULTS.crossAxisInset))
  const minLength = Math.max(0, finite(input.thumbMinLength ?? DEFAULTS.thumbMinLength, DEFAULTS.thumbMinLength))
  const requestedMaxFraction = input.thumbMaxLengthFraction
  if (requestedMaxFraction !== undefined
    && !(Number.isFinite(requestedMaxFraction)
      && requestedMaxFraction >= 0
      && requestedMaxFraction <= 1)) {
    throw new RangeError('thumbMaxLengthFraction must be between 0f and 1f')
  }
  const maxFraction = requestedMaxFraction ?? DEFAULTS.thumbMaxLengthFraction

  if (content <= viewport || viewport <= 0 || content <= 0)
    return null

  const trackLength = viewport - 2 * mainInset
  if (trackLength <= 0 || trackLength < minLength)
    return null

  // The maximum never undercuts the minimum: on a track shorter than
  // `minLength / maxFraction` the two bounds would cross (a 25pt track at
  // the 24pt minimum and 0.9 → 22.5 < 24), and `coerceIn(lo, hi)` with lo > hi
  // throws in androidx (`Scrollbar.kt` lifts the max to the min first).
  const clampedMax = Math.max(minLength, trackLength * maxFraction)
  const thumbLength = Math.min(clampedMax, Math.max(minLength, (trackLength * viewport) / content))
  const maxOffset = content - viewport
  const rawFraction = maxOffset > 0
    ? finite(input.offset, 0) / maxOffset
    : 0
  const fraction = Math.min(1, Math.max(0, rawFraction))
  const thumbStart = direction === 'rtl' && orientation === 'horizontal'
    ? mainInset + (trackLength - thumbLength) - fraction * (trackLength - thumbLength)
    : mainInset + fraction * (trackLength - thumbLength)
  // NOTE: crossStart stays a physical left/top coordinate. Using right in RTL would flip the edge twice.
  const crossStart = direction === 'rtl' && orientation === 'vertical'
    ? crossInset
    : crossAxisSize - crossInset - thickness

  return {
    orientation,
    direction,
    thickness,
    trackStart: mainInset,
    trackLength,
    thumbStart,
    thumbLength,
    crossStart,
    fraction,
  }
}
