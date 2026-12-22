/**
 * The Carousel's uncontained layout: `Keylines.kt`'s `uncontainedKeylineList` (as many large items as
 * fit, then the cut-off medium that keeps enough motion as items scroll off-screen).
 *
 * Ported from AndroidX Material3 `Keylines.kt` (Apache-2.0; Copyright The
 * Android Open Source Project). See `THIRD_PARTY_NOTICES.md`.
 *
 * References:
 * - .agents/skills/material-design/references/components/carousel/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/carousel/
 *   {Carousel,Keylines,KeylineList,Arrangement,CarouselParallaxScrollEffect}.kt
 */

import type { CarouselArrangement } from './keyline-arrangement'
import type { CarouselKeyline } from './keyline-list'

import { createLeftAlignedKeylineList } from './keyline-aligned'
import { CAROUSEL_DEFAULTS } from './keyline-arrangement'

/** Keylines.kt `calculateMediumChildSize`. */
function calculateMediumChildSize(
  minimumMediumSize: number,
  largeItemSize: number,
  remainingSpace: number,
): number {
  let mediumItemSize = Math.max(remainingSpace * 1.5, minimumMediumSize)
  // A medium too similar to the large one creates no motion: cap it, keeping at most a 20% cut-off.
  const largeItemThreshold
    = largeItemSize * CAROUSEL_DEFAULTS.mediumLargeItemDiffThreshold
  if (mediumItemSize > largeItemThreshold) {
    const sizeWithFifthCutOff = remainingSpace * 1.2
    mediumItemSize = Math.min(
      Math.max(largeItemThreshold, sizeWithFifthCutOff),
      largeItemSize,
    )
  }
  return mediumItemSize
}

export interface UncontainedKeylineOptions {
  carouselMainAxisSize: number
  itemSize: number
  itemSpacing: number
}

/**
 * Keylines.kt `uncontainedKeylineList`: as many large items as fit, then the cut-off medium that keeps
 * enough motion as items scroll off-screen.
 */
export function uncontainedKeylineList(
  options: UncontainedKeylineOptions,
): CarouselKeyline[] {
  const size = options.carouselMainAxisSize
  if (size === 0 || options.itemSize === 0)
    return []
  const anchorSize = CAROUSEL_DEFAULTS.anchorSize
  const largeItemSize = Math.min(options.itemSize + options.itemSpacing, size)
  const largeCount = Math.max(1, Math.floor(size / largeItemSize))
  const remainingSpace = size - largeCount * largeItemSize
  const mediumCount = remainingSpace > 0
    ? 1
    : 0
  const mediumItemSize = calculateMediumChildSize(anchorSize, largeItemSize, remainingSpace)
  const arrangement: CarouselArrangement = {
    priority: 0,
    smallSize: 0,
    smallCount: 0,
    mediumSize: mediumItemSize,
    mediumCount,
    largeSize: largeItemSize,
    largeCount,
  }
  const xSmallSize = Math.min(anchorSize, options.itemSize)
  const leftAnchorSize = Math.max(xSmallSize, mediumItemSize * 0.5)
  return createLeftAlignedKeylineList({
    carouselMainAxisSize: size,
    itemSpacing: options.itemSpacing,
    leftAnchorSize,
    rightAnchorSize: anchorSize,
    arrangement,
  })
}
