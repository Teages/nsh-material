/**
 * The Carousel's keyline list: one keyline's shape, the off-screen filler inputs and
 * `KeylineList.kt`'s `keylineListOf` pivot math.
 *
 * Ported from AndroidX Material3 `KeylineList.kt` (Apache-2.0; Copyright The
 * Android Open Source Project). See `THIRD_PARTY_NOTICES.md`.
 *
 * References:
 * - .agents/skills/material-design/references/components/carousel/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/carousel/
 *   {Carousel,Keylines,KeylineList,Arrangement,CarouselParallaxScrollEffect}.kt
 */

/**
 * One keyline: a fixed position along the scroll axis, and the state an item has when its centre sits
 * there (KeylineList.kt's `Keyline`).
 */
export interface CarouselKeyline {
  /** The item's size in the main axis at this keyline. */
  size: number
  /** Where the item's center is when it is at this keyline. */
  offset: number
  /** The keyline's position in the end-to-end layout model. */
  unadjustedOffset: number
  /** The item here is focal / fully unmasked. */
  isFocal: boolean
  /** The keyline cannot be shifted (the off-screen fillers). */
  isAnchor: boolean
  /** The keyline all offsets were calculated from. */
  isPivot: boolean
  /** How much the item bleeds past the container (0 when fully in or out). */
  cutoff: number
}

export interface KeylineInput {
  size: number
  isAnchor: boolean
}

/** Returns whether an item straddles the leading edge of the container. */
function isCutoffLeft(size: number, offset: number): boolean {
  return offset - size / 2 < 0 && offset + size / 2 > 0
}

/** Returns whether an item straddles the trailing edge of the container. */
function isCutoffRight(size: number, offset: number, mainAxisSize: number): boolean {
  return offset - size / 2 < mainAxisSize && offset + size / 2 > mainAxisSize
}

/**
 * KeylineList.kt `keylineListOf`: sizes to offsets/cutoffs around a pivot keyline placed for the
 * requested alignment.
 */
export function keylineListOf(
  inputs: readonly KeylineInput[],
  carouselMainAxisSize: number,
  itemSpacing: number,
  alignment: 'start' | 'center' | 'end',
): CarouselKeyline[] {
  let firstFocalIndex = -1
  let focalItemSize = 0
  inputs.forEach((input, index) => {
    if (!input.isAnchor && input.size > focalItemSize) {
      firstFocalIndex = index
      focalItemSize = input.size
    }
  })
  if (firstFocalIndex < 0 || focalItemSize <= 0)
    return []

  let lastFocalIndex = firstFocalIndex
  while (
    lastFocalIndex < inputs.length - 1
    && inputs[lastFocalIndex + 1].size === focalItemSize
  ) {
    lastFocalIndex++
  }
  const focalItemCount = lastFocalIndex - firstFocalIndex

  let pivotOffset: number
  if (alignment === 'center') {
    const itemSpacingSplit
      = itemSpacing === 0 || focalItemCount % 2 === 0
        ? 0
        : itemSpacing / 2
    const itemSpaceCounts = Math.trunc(focalItemCount / 2) * itemSpacing
    pivotOffset
      = carouselMainAxisSize / 2
        - (focalItemSize / 2) * focalItemCount
        - itemSpacingSplit
        - itemSpaceCounts
  }
  else if (alignment === 'end') {
    pivotOffset = carouselMainAxisSize - focalItemSize / 2
  }
  else {
    pivotOffset = focalItemSize / 2
  }

  const isFocal = (index: number) => index >= firstFocalIndex && index <= lastFocalIndex
  const pivot = inputs[firstFocalIndex]
  const keylines: CarouselKeyline[] = []

  const pivotCutoff = isCutoffLeft(pivot.size, pivotOffset)
    ? pivotOffset - pivot.size / 2
    : isCutoffRight(pivot.size, pivotOffset, carouselMainAxisSize)
      ? pivotOffset + pivot.size / 2 - carouselMainAxisSize
      : 0
  keylines.push({
    size: pivot.size,
    offset: pivotOffset,
    unadjustedOffset: pivotOffset,
    isFocal: true,
    isAnchor: pivot.isAnchor,
    isPivot: true,
    cutoff: pivotCutoff,
  })

  // Keylines before the pivot, prepended in their original order.
  let offset = pivotOffset - focalItemSize / 2 - itemSpacing
  let unadjustedOffset = offset
  for (let index = firstFocalIndex - 1; index >= 0; index--) {
    const input = inputs[index]
    const itemOffset = offset - input.size / 2
    const itemUnadjustedOffset = unadjustedOffset - focalItemSize / 2
    const cutoff = isCutoffLeft(input.size, itemOffset)
      ? Math.abs(itemOffset - input.size / 2)
      : 0
    keylines.unshift({
      size: input.size,
      offset: itemOffset,
      unadjustedOffset: itemUnadjustedOffset,
      isFocal: isFocal(index),
      isAnchor: input.isAnchor,
      isPivot: false,
      cutoff,
    })
    offset -= input.size + itemSpacing
    unadjustedOffset -= focalItemSize + itemSpacing
  }

  // Keylines after the pivot, appended in their original order.
  offset = pivotOffset + focalItemSize / 2 + itemSpacing
  unadjustedOffset = offset
  for (let index = firstFocalIndex + 1; index < inputs.length; index++) {
    const input = inputs[index]
    const itemOffset = offset + input.size / 2
    const itemUnadjustedOffset = unadjustedOffset + focalItemSize / 2
    const cutoff = isCutoffRight(input.size, itemOffset, carouselMainAxisSize)
      ? itemOffset + input.size / 2 - carouselMainAxisSize
      : 0
    keylines.push({
      size: input.size,
      offset: itemOffset,
      unadjustedOffset: itemUnadjustedOffset,
      isFocal: isFocal(index),
      isAnchor: input.isAnchor,
      isPivot: false,
      cutoff,
    })
    offset += input.size + itemSpacing
    unadjustedOffset += focalItemSize + itemSpacing
  }

  return keylines
}
