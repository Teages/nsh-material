/**
 * The Carousel's scroll-linked effects: the ported parallax mask (`getMaskIntensity` /
 * `calculateItemInfo`) and the library's `fading` extension.
 *
 * Ported from AndroidX Material3 `CarouselParallaxScrollEffect.kt` (Apache-2.0;
 * Copyright The Android Open Source Project). See `THIRD_PARTY_NOTICES.md`.
 *
 * References:
 * - .agents/skills/material-design/references/components/carousel/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/carousel/
 *   {Carousel,Keylines,KeylineList,Arrangement,CarouselParallaxScrollEffect}.kt
 */

import type { AnimatedNode, AnimatedValue } from 'nsh'
import type { CarouselGeometry } from './geometry-model'

import { carouselFrameAt, carouselViewportWidth } from './frame'
import { clamp, lerp } from './keyline-arrangement'

/** `getMaskIntensity`: the share of an item's width it may translate as it enters/leaves, by aspect. */
export function carouselMaskIntensity(itemWidth: number, itemHeight: number): number {
  if (itemWidth <= 0 || itemHeight <= 0)
    return 0
  const aspectRatio = itemWidth / itemHeight
  const maxAspect = 16 / 9
  const minAspect = 9 / 16
  // Ported branch-for-branch, exact bounds included (exactly 16:9 falls through to 1/4 in AndroidX).
  if (aspectRatio > maxAspect)
    return 1 / 2
  if (aspectRatio < maxAspect && aspectRatio > 1) {
    return lerp(1 / 3, 1 / 2, (aspectRatio - 1) / (maxAspect - 1))
  }
  if (aspectRatio < 1 && aspectRatio > minAspect) {
    return lerp(1 / 4, 1 / 3, (aspectRatio - minAspect) / (1 - minAspect))
  }
  return 1 / 4
}

export interface CarouselParallaxInput {
  itemStart: number
  itemWidth: number
  itemHeight: number
  viewportWidth: number
  scrollOffset: number
}

export interface CarouselParallaxState {
  /** The distance (points) to translate the item's content, main axis. */
  parallax: number
  /** 0 when fully visible, 1 when it left the viewport by its own width. */
  maskProgress: number
  /** The masked spans of the item (the effect's clipping window). */
  maskStart: number
  maskEnd: number
}

/** `calculateItemInfo`: negative parallax entering, positive leaving, scaled by `carouselMaskIntensity`. */
export function carouselParallax(input: CarouselParallaxInput): CarouselParallaxState {
  const size = input.itemWidth
  const height = input.itemHeight
  if (size <= 0 || height <= 0 || input.viewportWidth <= 0) {
    return {
      parallax: 0,
      maskProgress: 0,
      maskStart: 0,
      maskEnd: Math.max(0, size),
    }
  }
  const intensity = carouselMaskIntensity(size, height)
  const distance = size * intensity
  const itemOffset = input.itemStart - input.scrollOffset // relative to the viewport start
  const viewportEnd = input.viewportWidth

  if (itemOffset < 0) {
    const progress = clamp(-itemOffset / size, 0, 1)
    return {
      parallax: lerp(0, distance, progress),
      maskProgress: progress,
      maskStart: lerp(0, size * (1 - intensity), progress),
      maskEnd: size,
    }
  }
  if (itemOffset > viewportEnd - size) {
    const progress = clamp((size - (viewportEnd - itemOffset)) / size, 0, 1)
    return {
      parallax: -lerp(0, distance, progress),
      maskProgress: progress,
      maskStart: 0,
      maskEnd: lerp(size, size * intensity, progress),
    }
  }
  return {
    parallax: 0,
    maskProgress: 0,
    maskStart: 0,
    maskEnd: size,
  }
}

/**
 * The library's `fading` extension: alpha 1 while the item is comfortably visible, falling to 0 as it
 * leaves (over its trailing half), so items dissolve instead of being cut by the viewport edge.
 */
export function carouselFadeAlpha(input: {
  itemStart: number
  itemWidth: number
  viewportWidth: number
  scrollOffset: number
}): number {
  const width = input.itemWidth
  if (width <= 0 || input.viewportWidth <= 0)
    return 1
  const start = input.itemStart - input.scrollOffset
  const visible = Math.max(
    0,
    Math.min(start + width, input.viewportWidth) - Math.max(start, 0),
  )
  return clamp(visible / (width / 2), 0, 1)
}

/**
 * The `fading` alpha at a scroll offset, read from the item's VISIBLE frame (the
 * morphing frame leaves later than its unmasked slot does).
 */
export function carouselItemAlpha(
  geometry: CarouselGeometry,
  index: number,
  scrollOffset: number,
): number | undefined {
  const viewport = carouselViewportWidth(geometry)
  if (viewport <= 0)
    return undefined
  const frame = carouselFrameAt(geometry, index, scrollOffset)
  if (frame.width <= 0)
    return undefined
  return carouselFadeAlpha({
    itemStart: frame.left,
    itemWidth: frame.width,
    viewportWidth: viewport,
    scrollOffset,
  })
}

/**
 * The per-item parallax node. Its home is the uncontained multi-aspect row; a morphing item scales the
 * translation from its rest (keyline) width, so the node stays stable.
 */
export function carouselParallaxNode(input: {
  geometry: CarouselGeometry
  index: number
  itemHeight: number
  viewportWidth: number
  scrollOffset: AnimatedValue
}): AnimatedNode | undefined {
  const width = input.geometry.itemWidths[input.index]
  const start = input.geometry.itemStarts[input.index]
  if (width === undefined || start === undefined)
    return undefined
  const viewport = input.viewportWidth
  const vertical = input.geometry.orientation === 'vertical'
  const visualWidth = vertical ? input.geometry.crossItemSize : width
  const visualHeight = vertical ? width : input.itemHeight
  const distance = width * carouselMaskIntensity(visualWidth, visualHeight)
  if (distance <= 0 || width >= viewport)
    return undefined
  const enter = start - (viewport - width)
  return input.scrollOffset.interpolate({
    inputRange: [
      enter - width,
      enter,
      start,
      start + width,
    ],
    outputRange: [-distance, 0, 0, distance],
  })
}
