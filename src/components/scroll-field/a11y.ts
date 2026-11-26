/**
 * The scroll field's spoken value text: the row's label followed by its position in the range.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/ScrollField.kt
 */

import { normalizeScrollFieldIndex } from './geometry'

export function scrollFieldValueText(
  label: string,
  index: number,
  count: number,
): string {
  const n = Number.isFinite(count)
    ? Math.max(1, Math.floor(count))
    : 1
  const i = normalizeScrollFieldIndex(index, n)
  return `${label}, ${i + 1} of ${n}`
}
