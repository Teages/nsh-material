/**
 * The Carousel's hero layout: `Keylines.kt`'s `heroKeylineList` (one large item plus, usually, a small
 * preview; a centred arrangement adds the second small and centres the focal range).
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

import {
  arrangementItemCount,
  createCenterAlignedKeylineList,
  createLeftAlignedKeylineList,
} from './keyline-aligned'
import { CAROUSEL_DEFAULTS, clamp, findLowestCostArrangement } from './keyline-arrangement'

export interface HeroKeylineOptions {
  carouselMainAxisSize: number
  /** The large size to aim for; undefined targets the whole viewport. */
  preferredItemSize?: number
  itemSpacing: number
  itemCount: number
  isCentered?: boolean
  minSmallItemSize?: number
  maxSmallItemSize?: number
}

/**
 * Keylines.kt `heroKeylineList`: one large item plus (usually) a small preview; centred arrangements add
 * the second small and centre the focal range. Under three items cannot centre.
 */
export function heroKeylineList(options: HeroKeylineOptions): CarouselKeyline[] {
  const size = options.carouselMainAxisSize
  if (size === 0)
    return []
  const minSmall = options.minSmallItemSize ?? CAROUSEL_DEFAULTS.minSmallItemWidth
  const maxSmall = options.maxSmallItemSize ?? CAROUSEL_DEFAULTS.maxSmallItemWidth
  const anchorSize = CAROUSEL_DEFAULTS.anchorSize
  const shouldCenter = options.isCentered === true && options.itemCount >= 3

  let smallCounts
    = options.itemCount <= 1
      ? [0]
      : shouldCenter
        ? [2]
        : [1]

  const targetLargeSize = Math.min(options.preferredItemSize ?? size, size)
  const targetSmallSize = clamp(targetLargeSize / 3, minSmall, maxSmall)

  // Enough room for the small items plus a large item 25% bigger than them.
  const fullscreenThreshold = minSmall * Math.max(...smallCounts) + minSmall * 1.25
  if (size < fullscreenThreshold)
    smallCounts = [0]

  const minAvailableLargeSpace = size - minSmall * Math.max(...smallCounts)
  const minLargeCount = Math.max(
    1,
    Math.floor(minAvailableLargeSpace / targetLargeSize),
  )
  const maxLargeCount = Math.ceil(size / targetLargeSize)
  const largeCounts: number[] = []
  for (let count = maxLargeCount; count >= minLargeCount; count--) largeCounts.push(count)
  if (largeCounts.length === 0)
    largeCounts.push(1)

  const arrangement = findLowestCostArrangement({
    availableSpace: size,
    itemSpacing: options.itemSpacing,
    targetSmallSize,
    minSmallSize: minSmall,
    maxSmallSize: maxSmall,
    smallCounts,
    targetMediumSize: 0,
    mediumCounts: [0],
    targetLargeSize,
    largeCounts,
  })
  if (arrangement === null)
    return []

  if (shouldCenter && options.itemCount >= arrangementItemCount(arrangement)) {
    return createCenterAlignedKeylineList({
      carouselMainAxisSize: size,
      itemSpacing: options.itemSpacing,
      leftAnchorSize: anchorSize,
      rightAnchorSize: anchorSize,
      arrangement,
    })
  }
  return createLeftAlignedKeylineList({
    carouselMainAxisSize: size,
    itemSpacing: options.itemSpacing,
    leftAnchorSize: anchorSize,
    rightAnchorSize: anchorSize,
    arrangement,
  })
}
