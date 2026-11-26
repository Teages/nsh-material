/**
 * The scroll field's pure value math: index wrapping, the row delta a drag maps to, the offsets the
 * wheel keeps mounted and the fallback lengths the standalone helpers need.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/ScrollField.kt
 */

// NOTE: standalone geometry helpers need fallback lengths outside the theme scope.
export const DEFAULT_HEIGHT = 120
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

/** Drag distance is in points. Positive values move the finger up and advance the wheel. */
export function scrollFieldIndexAfterDrag(
  startIndex: number,
  deltaY: number,
  itemHeight: number,
  count: number,
): number {
  const h = Number.isFinite(itemHeight) && itemHeight > 0
    ? itemHeight
    : DEFAULT_ITEM_HEIGHT
  const rows = Number.isFinite(deltaY)
    ? Math.round(deltaY / h)
    : 0
  return normalizeScrollFieldIndex(startIndex + rows, count)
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
