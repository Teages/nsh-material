/**
 * The scroll field's pure placement math: a row's top offset inside the box and the row window the
 * wheel mounts around its displayed position.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/ScrollField.kt
 */

import {
  DEFAULT_HEIGHT,
  DEFAULT_ITEM_HEIGHT,
  normalizeScrollFieldIndex,
  scrollFieldVisibleOffsets,
} from './geometry'

export function scrollFieldRowTop(offset: number, itemHeight: number, height: number): number {
  const h = Number.isFinite(itemHeight) && itemHeight > 0
    ? itemHeight
    : DEFAULT_ITEM_HEIGHT
  const box = Number.isFinite(height) && height > 0
    ? height
    : DEFAULT_HEIGHT
  return box / 2 - h / 2 + offset * h
}

/** One mounted slot: where it sits, which option it shows and whether a nearer slot owns that option. */
export interface ScrollFieldRow {
  /** The slot's distance from the displayed position, in rows (fractional while travelling). */
  offset: number
  /** The option the slot shows (wrapped into the count while the list loops). */
  index: number
  /** A nearer slot already shows the same option, so this one carries no `testID`. */
  duplicate: boolean
}

/**
 * The slots around `position`: the visible window, each slot mapped to its option. A looping list
 * wraps every slot into the count (the end options repeat past the ends); a finite one mounts only
 * the slots the list holds, so nothing wraps in above its first option or below its last.
 */
export function scrollFieldRowWindow(
  position: number,
  count: number,
  height: number,
  itemHeight: number,
  looping: boolean = true,
): ScrollFieldRow[] {
  const n = Number.isFinite(count)
    ? Math.max(1, Math.floor(count))
    : 1
  const half = Math.max(
    1,
    ...scrollFieldVisibleOffsets(height, itemHeight).map(offset => Math.abs(offset)),
  ) + 1
  const base = Math.floor(position)
  if (!looping) {
    const slots: ScrollFieldRow[] = []
    for (let slot = base - half; slot <= base + half; slot++) {
      if (slot < 0 || slot > n - 1)
        continue
      slots.push({ offset: slot - position, index: slot, duplicate: false })
    }
    return slots
  }
  const slots: number[] = []
  for (let slot = base - half; slot <= base + half; slot++) slots.push(slot)
  const nearest = new Map<number, number>()
  for (const slot of slots.slice().sort((a, b) =>
    Math.abs(a - position) - Math.abs(b - position),
  )) {
    const rowIndex = normalizeScrollFieldIndex(slot, count)
    if (!nearest.has(rowIndex))
      nearest.set(rowIndex, slot)
  }
  return slots.map((slot) => {
    const rowIndex = normalizeScrollFieldIndex(slot, count)
    return {
      offset: slot - position,
      index: rowIndex,
      duplicate: nearest.get(rowIndex) !== slot,
    }
  })
}
