/**
 * The Carousel's scroll-linked frame math: the continuous position, one item's visible frame, the
 * native centre translation that pins it to the lattice, and the selected index.
 *
 * References:
 * - .agents/skills/material-design/references/components/carousel/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/carousel/
 *   {Carousel,Keylines,KeylineList,Arrangement,CarouselParallaxScrollEffect}.kt
 */

import type { AnimatedNode, AnimatedValue } from 'nsh'
import type { CarouselGeometry } from './geometry-model'

import { clamp, lerp } from './keyline-arrangement'
import { carouselLatticeSlot } from './lattice'

/** How far the end shift has run at a scroll offset (0..1). */
export function carouselShiftProgress(
  geometry: CarouselGeometry,
  scrollOffset: number,
): number {
  if (geometry.shiftEnd <= 0)
    return 0
  return clamp((scrollOffset - geometry.shiftStart) / geometry.shiftEnd, 0, 1)
}

/** One lattice slot at a scroll offset: the lattice blended with the end lattice as the shift runs. */
function slotAt(
  geometry: CarouselGeometry,
  scrollOffset: number,
  slot: number,
): { size: number, center: number } {
  const progress = carouselShiftProgress(geometry, scrollOffset)
  if (progress <= 0)
    return carouselLatticeSlot(geometry.lattice, slot)
  if (progress >= 1)
    return carouselLatticeSlot(geometry.endLattice, slot)
  const start = carouselLatticeSlot(geometry.lattice, slot)
  const end = carouselLatticeSlot(geometry.endLattice, slot)
  return {
    size: lerp(start.size, end.size, progress),
    center: lerp(start.center, end.center, progress),
  }
}

/**
 * The continuous scroll position: the item index whose slot sits at the focal keyline (the end shift
 * advances it by the same share of a stride).
 */
export function carouselPosition(geometry: CarouselGeometry, scrollOffset: number): number {
  if (!geometry.morphing || geometry.lattice.stride <= 0)
    return 0
  const shift = geometry.shiftEnd * carouselShiftProgress(geometry, scrollOffset)
  return (scrollOffset + shift - geometry.initialOffset) / geometry.lattice.stride
    + geometry.focalIndex
}

/** The Scroll's viewport extent along the scroll axis: inner for clipped layouts, the container for free-scrolling. */
export function carouselViewportWidth(geometry: CarouselGeometry): number {
  return geometry.snapping ? geometry.innerWidth : geometry.mainAxisSize
}

/**
 * One item's visible frame at a scroll offset (the AndroidX keyline interpolation): its main-axis size and
 * centre ride the lattice, so it grows/shrinks between keylines. `left` is in CONTENT space along the scroll
 * axis in every layout — the viewport position is `left - scrollOffset`.
 */
export interface CarouselFrame {
  /** The item's leading edge in content space (left horizontal, top vertical). */
  left: number
  /** The item's visible main-axis size (width horizontal, height vertical). */
  width: number
  /** The item's center in viewport space along the scroll axis. */
  center: number
}

export function carouselFrameAt(
  geometry: CarouselGeometry,
  index: number,
  scrollOffset: number,
): CarouselFrame {
  const restWidth = geometry.itemWidths[index] ?? 0
  const slotStart = geometry.itemStarts[index] ?? 0
  if (!geometry.morphing) {
    return {
      left: slotStart,
      width: restWidth,
      center: slotStart + restWidth / 2 - scrollOffset,
    }
  }
  const slot = index - carouselPosition(geometry, scrollOffset)
  const whole = Math.floor(slot)
  const fraction = slot - whole
  const before = slotAt(geometry, scrollOffset, whole)
  const after = slotAt(geometry, scrollOffset, whole + 1)
  const width = lerp(before.size, after.size, fraction)
  const center = lerp(before.center, after.center, fraction)
  return {
    left: center - width / 2 + scrollOffset,
    width,
    center,
  }
}

/**
 * The translateX that pins an item's centre to the lattice (0 for a non-morphing layout). The layout slot
 * is uniform, so this is the whole visible motion, piecewise linear in the scroll — which is what lets
 * it bind natively.
 */
export function carouselCenterOffset(
  geometry: CarouselGeometry,
  index: number,
  scrollOffset: number,
): number {
  if (!geometry.morphing)
    return 0
  const layoutCenter = (geometry.itemStarts[index] ?? 0) + geometry.slotWidth / 2
  return carouselFrameAt(geometry, index, scrollOffset).center + scrollOffset - layoutCenter
}

/**
 * `carouselCenterOffset` as a native interpolate node. The width is re-laid out per frame and centred
 * on this node, so a lagging frame only moves the item's edges, never its position.
 */
export function carouselCenterTranslate(
  geometry: CarouselGeometry,
  index: number,
  scrollOffset: AnimatedValue,
): AnimatedNode | undefined {
  if (!geometry.morphing || geometry.lattice.stride <= 0)
    return undefined
  if (index < 0 || index >= geometry.itemWidths.length)
    return undefined
  const stride = geometry.lattice.stride
  const first = Math.ceil(index - carouselPosition(geometry, 0)) + 1
  const last = Math.floor(index - carouselPosition(geometry, geometry.maxScrollOffset)) - 1
  const inputRange: number[] = []
  const outputRange: number[] = []
  for (let slot = first; slot >= last; slot--) {
    // The offset where the item's slot is `slot`: the plain crossing until the end shift, then the halved one.
    const plain = geometry.initialOffset + (index - slot - geometry.focalIndex) * stride
    const offset = plain <= geometry.shiftStart
      ? plain
      : Math.round((plain + geometry.shiftStart) / 2)
    if (inputRange[inputRange.length - 1] === offset)
      continue
    inputRange.push(offset)
    outputRange.push(carouselCenterOffset(geometry, index, offset))
  }
  if (inputRange.length < 2)
    return undefined
  return scrollOffset.interpolate({
    inputRange,
    outputRange,
    extrapolate: 'extend',
  })
}

/** The item at the focal keyline (the item nearest to it while scrolling). */
export function carouselSelectedIndex(geometry: CarouselGeometry, scrollOffset: number): number {
  const count = geometry.itemWidths.length
  if (count === 0)
    return 0
  if (geometry.morphing) {
    return clamp(
      Math.round(carouselPosition(geometry, scrollOffset)),
      0,
      count - 1,
    )
  }
  let bestIndex = 0
  let bestDistance = Number.POSITIVE_INFINITY
  const reference = scrollOffset + geometry.focalOffset
  for (let index = 0; index < geometry.itemCenters.length; index++) {
    const distance = Math.abs(geometry.itemCenters[index] - reference)
    if (distance < bestDistance) {
      bestDistance = distance
      bestIndex = index
    }
  }
  return bestIndex
}
