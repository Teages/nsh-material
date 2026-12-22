/**
 * The Carousel's aligned keyline lists: `Keylines.kt`'s `createLeftAlignedKeylineList` /
 * `createCenterAlignedKeylineList` and the arrangement's item count.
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
import type { CarouselKeyline, KeylineInput } from './keyline-list'

import { keylineListOf } from './keyline-list'

/** Keylines.kt `createLeftAlignedKeylineList`. */
export function createLeftAlignedKeylineList(options: {
  carouselMainAxisSize: number
  itemSpacing: number
  leftAnchorSize: number
  rightAnchorSize: number
  arrangement: CarouselArrangement
}): CarouselKeyline[] {
  const inputs: KeylineInput[] = [
    { size: options.leftAnchorSize, isAnchor: true },
  ]
  for (let i = 0; i < options.arrangement.largeCount; i++) {
    inputs.push({ size: options.arrangement.largeSize, isAnchor: false })
  }
  for (let i = 0; i < options.arrangement.mediumCount; i++) {
    inputs.push({ size: options.arrangement.mediumSize, isAnchor: false })
  }
  for (let i = 0; i < options.arrangement.smallCount; i++) {
    inputs.push({ size: options.arrangement.smallSize, isAnchor: false })
  }
  inputs.push({ size: options.rightAnchorSize, isAnchor: true })
  return keylineListOf(inputs, options.carouselMainAxisSize, options.itemSpacing, 'start')
}

/** Keylines.kt `createCenterAlignedKeylineList`. */
export function createCenterAlignedKeylineList(options: {
  carouselMainAxisSize: number
  itemSpacing: number
  leftAnchorSize: number
  rightAnchorSize: number
  arrangement: CarouselArrangement
}): CarouselKeyline[] {
  const { arrangement } = options
  const inputs: KeylineInput[] = [
    { size: options.leftAnchorSize, isAnchor: true },
  ]
  for (let i = 0; i < Math.trunc(arrangement.smallCount / 2); i++) {
    inputs.push({ size: arrangement.smallSize, isAnchor: false })
  }
  for (let i = 0; i < Math.trunc(arrangement.mediumCount / 2); i++) {
    inputs.push({ size: arrangement.mediumSize, isAnchor: false })
  }
  for (let i = 0; i < arrangement.largeCount; i++) {
    inputs.push({ size: arrangement.largeSize, isAnchor: false })
  }
  for (let i = 0; i < Math.trunc(arrangement.mediumCount / 2); i++) {
    inputs.push({ size: arrangement.mediumSize, isAnchor: false })
  }
  for (let i = 0; i < Math.trunc(arrangement.smallCount / 2); i++) {
    inputs.push({ size: arrangement.smallSize, isAnchor: false })
  }
  inputs.push({ size: options.rightAnchorSize, isAnchor: true })
  return keylineListOf(inputs, options.carouselMainAxisSize, options.itemSpacing, 'center')
}

export function arrangementItemCount(arrangement: CarouselArrangement): number {
  return arrangement.largeCount + arrangement.mediumCount + arrangement.smallCount
}
