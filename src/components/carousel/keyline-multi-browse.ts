/**
 * The Carousel's multi-browse layout: `Keylines.kt`'s `multiBrowseKeylineList` (the lowest-cost
 * large/medium/small arrangement that fits, trimmed to the item count).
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

import type { CarouselKeyline } from './keyline-list'

import { arrangementItemCount, createLeftAlignedKeylineList } from './keyline-aligned'
import { CAROUSEL_DEFAULTS, clamp, findLowestCostArrangement } from './keyline-arrangement'

export interface MultiBrowseKeylineOptions {
  carouselMainAxisSize: number
  preferredItemSize: number
  itemSpacing: number
  itemCount: number
  minSmallItemSize?: number
  maxSmallItemSize?: number
}

/**
 * Keylines.kt `multiBrowseKeylineList`: the lowest-cost large/medium/small arrangement that fits,
 * trimmed to the item count, as a start-aligned keyline list.
 */
export function multiBrowseKeylineList(
  options: MultiBrowseKeylineOptions,
): CarouselKeyline[] {
  const size = options.carouselMainAxisSize
  const preferred = options.preferredItemSize
  if (size === 0 || preferred === 0)
    return []
  const minSmall = options.minSmallItemSize ?? CAROUSEL_DEFAULTS.minSmallItemWidth
  const maxSmall = options.maxSmallItemSize ?? CAROUSEL_DEFAULTS.maxSmallItemWidth
  const itemSpacing = options.itemSpacing
  const anchorSize = CAROUSEL_DEFAULTS.anchorSize

  let smallCounts: number[] = [1]
  const mediumCounts = [1, 0]

  const targetLargeSize = Math.min(preferred, size)
  // A small item aims at 1/3 the large size, clamped into 40–56dp.
  const targetSmallSize = clamp(targetLargeSize / 3, minSmall, maxSmall)
  const targetMediumSize = (targetLargeSize + targetSmallSize) / 2

  if (size < minSmall * 2)
    smallCounts = [0]

  const minAvailableLargeSpace
    = size - targetMediumSize * Math.max(...mediumCounts) - maxSmall * Math.max(...smallCounts)
  const minLargeCount = Math.max(1, Math.floor(minAvailableLargeSpace / targetLargeSize))
  const maxLargeCount = Math.ceil(size / targetLargeSize)
  const largeCounts: number[] = []
  for (let count = maxLargeCount; count >= minLargeCount; count--) largeCounts.push(count)
  if (largeCounts.length === 0)
    largeCounts.push(1)

  const search = (small: readonly number[], medium: readonly number[]) =>
    findLowestCostArrangement({
      availableSpace: size,
      itemSpacing,
      targetSmallSize,
      minSmallSize: minSmall,
      maxSmallSize: maxSmall,
      smallCounts: small,
      targetMediumSize,
      mediumCounts: medium,
      targetLargeSize,
      largeCounts,
    })

  let arrangement = search(smallCounts, mediumCounts)

  // More keylines than items: drop smalls first, then mediums (keeping at least one), and re-find.
  if (arrangement !== null && arrangementItemCount(arrangement) > options.itemCount) {
    let surplus = arrangementItemCount(arrangement) - options.itemCount
    let smallCount = arrangement.smallCount
    let mediumCount = arrangement.mediumCount
    while (surplus > 0) {
      if (smallCount > 0)
        smallCount -= 1
      else if (mediumCount > 1)
        mediumCount -= 1
      surplus -= 1
    }
    arrangement = search([smallCount], [mediumCount])
  }

  if (arrangement === null)
    return []
  return createLeftAlignedKeylineList({
    carouselMainAxisSize: size,
    itemSpacing,
    leftAnchorSize: anchorSize,
    rightAnchorSize: anchorSize,
    arrangement,
  })
}
