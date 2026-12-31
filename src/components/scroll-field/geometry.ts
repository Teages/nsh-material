/**
 * The scroll field's pure value math: index wrapping and clamping, the row delta a drag maps to, the
 * row a released drag lands on, the offsets the wheel keeps mounted and the fallback lengths the
 * standalone helpers need.
 *
 * References:
 * - .agents/skills/material-design/references/components/scroll-fields/
 *   {overview,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/ScrollField.kt
 */

// NOTE: standalone geometry helpers need fallback lengths outside the theme scope.
/** `md.comp.scroll-field.container.height`. */
export const DEFAULT_HEIGHT = 200
/** `md.comp.scroll-field.container.min-height`. */
export const DEFAULT_MIN_HEIGHT = 120
/** `md.comp.scroll-field.item.height` (androidx `ScrollFieldDefaults.ItemHeight`). */
export const DEFAULT_ITEM_HEIGHT = 52

export function normalizeScrollFieldIndex(value: number | undefined, count: number): number {
  const n = Number.isFinite(count)
    ? Math.floor(count)
    : 0
  if (n <= 0)
    return 0
  const v = value === undefined || !Number.isFinite(value)
    ? 0
    : Math.floor(value)
  return ((v % n) + n) % n
}

/** The option nearest `value` that the list holds: its first or last when `value` runs past them. */
export function clampScrollFieldIndex(value: number | undefined, count: number): number {
  const n = Number.isFinite(count)
    ? Math.floor(count)
    : 0
  if (n <= 0)
    return 0
  const v = value === undefined || !Number.isFinite(value)
    ? 0
    : Math.floor(value)
  return Math.min(Math.max(0, v), n - 1)
}

/**
 * The option a request names: wrapped into the list while it loops (the last option follows the
 * first), clamped to its ends when it is finite.
 */
export function scrollFieldIndexOf(
  value: number | undefined,
  count: number,
  looping: boolean,
): number {
  return looping
    ? normalizeScrollFieldIndex(value, count)
    : clampScrollFieldIndex(value, count)
}

/**
 * The row nearest `from` that shows `option`: a looping list moves to the equivalent wrapped row
 * instead of spinning through every entry; a finite list has no wrap and keeps `option`.
 */
export function scrollFieldNearestStop(
  option: number,
  from: number,
  count: number,
  looping: boolean,
): number {
  if (!looping)
    return option
  const n = Number.isFinite(count)
    ? Math.max(1, Math.floor(count))
    : 1
  return option + Math.round((from - option) / n) * n
}

/** A travelling position (fractional rows) held inside a finite list. */
export function clampScrollFieldPosition(position: number, count: number): number {
  const n = Number.isFinite(count)
    ? Math.floor(count)
    : 0
  const last = Math.max(0, n - 1)
  const p = Number.isFinite(position)
    ? position
    : 0
  return Math.min(Math.max(0, p), last)
}

/** Drag distance is in points. Positive values move the finger up and advance the wheel. */
export function scrollFieldIndexAfterDrag(
  startIndex: number,
  deltaY: number,
  itemHeight: number,
  count: number,
  looping: boolean = true,
): number {
  const h = Number.isFinite(itemHeight) && itemHeight > 0
    ? itemHeight
    : DEFAULT_ITEM_HEIGHT
  const rows = Number.isFinite(deltaY)
    ? Math.round(deltaY / h)
    : 0
  return scrollFieldIndexOf(startIndex + rows, count, looping)
}

/**
 * Seconds of its release velocity a fling projects onto the wheel. androidx's pager coasts through
 * a spline-based decay before it snaps (ScrollField.kt `rememberSplineBasedDecay`); a quarter
 * second of the release speed is where that decay lands for a flick, to well under a row.
 */
export const SCROLL_FIELD_FLING_PROJECTION = 0.25

/**
 * The row a released drag lands on: the one the finger lets go over, plus what a fling carries
 * past it — never further than `maxFlingItems` rows on either side of that row (androidx
 * `PagerSnapDistance.atMost(maxFlingItems)`). `velocity` is the release speed in rows per second,
 * positive when the finger moved up (advancing the wheel). Without a fling (`maxFlingItems` below
 * 1) or a speed the platform did not report, the release settles on the row it is over.
 */
export function scrollFieldReleaseTarget(
  position: number,
  velocity: number,
  maxFlingItems: number,
): number {
  const nearest = Math.round(Number.isFinite(position)
    ? position
    : 0)
  const limit = Number.isFinite(maxFlingItems)
    ? Math.trunc(maxFlingItems)
    : 0
  if (limit < 1 || !Number.isFinite(velocity))
    return nearest
  const projected = Math.round(position + velocity * SCROLL_FIELD_FLING_PROJECTION)
  return Math.min(Math.max(projected, nearest - limit), nearest + limit)
}

/**
 * The minimum width of the size a field's digits put it in (guidelines §Sizing): four digits are
 * the large size, three the medium one, and one or two the small one.
 */
export function scrollFieldMinWidth(
  minWidth: { readonly twoDigits: number, readonly threeDigits: number, readonly fourDigits: number },
  digits: number,
): number {
  return digits >= 4
    ? minWidth.fourDigits
    : digits >= 3
      ? minWidth.threeDigits
      : minWidth.twoDigits
}

/**
 * The width a field takes: its size's minimum width when the caller gives none (or `auto`, the
 * same hug), else the caller's own — a fixed width wins over the size.
 */
export function scrollFieldFieldWidth(
  width: number | `${number}%` | 'auto' | undefined,
  minWidth: number,
): number | `${number}%` {
  return width === undefined || width === 'auto'
    ? minWidth
    : width
}

export function scrollFieldVisibleOffsets(height: number, itemHeight: number): number[] {
  const h = Number.isFinite(itemHeight) && itemHeight > 0
    ? itemHeight
    : DEFAULT_ITEM_HEIGHT
  const box = Number.isFinite(height) && height > 0
    ? height
    : DEFAULT_HEIGHT
  const half = Math.max(1, Math.ceil(box / h / 2) + 1)
  const out: number[] = []
  for (let offset = -half; offset <= half; offset++) out.push(offset)
  return out
}

/**
 * One page of a field, for PageUp/PageDown: the rows the box shows whole, less the selected one
 * (the next page of options), and at least one row.
 */
export function scrollFieldPageSize(height: number, itemHeight: number): number {
  const h = Number.isFinite(itemHeight) && itemHeight > 0
    ? itemHeight
    : DEFAULT_ITEM_HEIGHT
  const box = Number.isFinite(height) && height > 0
    ? height
    : DEFAULT_HEIGHT
  return Math.max(1, Math.floor(box / h) - 1)
}

/**
 * How far a row sits toward the selected style while the wheel travels: 1 in the selection slot,
 * falling linearly to 0 one row away (androidx `ScrollFieldDefaults.Item` lerps its colour and
 * type on the selection fraction). `offset` is the row's distance from the displayed position,
 * in rows, fractional while it moves.
 */
export function scrollFieldSelection(offset: number): number {
  const d = Number.isFinite(offset)
    ? Math.abs(offset)
    : 1
  return Math.min(1, Math.max(0, 1 - d))
}
