/**
 * The Carousel's arrangement layouts: every item sits in a focal-size slot and its visible width and
 * position come from the keyline lattice per scroll frame.
 *
 * References:
 * - .agents/skills/material-design/references/components/carousel/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/carousel/
 *   {Carousel,Keylines,KeylineList,Arrangement,CarouselParallaxScrollEffect}.kt
 */

import type { CarouselGeometry } from './geometry-model'
import type { CarouselAlignment, CarouselLayout, CarouselOrientation } from './types'

import { EMPTY_GEOMETRY } from './geometry-model'
import { CAROUSEL_DEFAULTS } from './keyline-arrangement'
import { heroKeylineList } from './keyline-hero'
import { multiBrowseKeylineList } from './keyline-multi-browse'
import { carouselLatticeSlot, resolveEndLattice, resolveLattice } from './lattice'

/**
 * The provider arrangement layouts: every item sits in a focal-size slot (the AndroidX pager page size)
 * and its visible width/position come from the keyline lattice per scroll frame. The slots live inside
 * the Scroll's viewport — the content padding is a clip inset around it, not content.
 */
export function resolveArrangementGeometry(options: {
  layout: CarouselLayout
  alignment: CarouselAlignment
  orientation: CarouselOrientation
  containerWidth: number
  containerHeight: number
  crossPadding?: number
  itemHeight?: number
  innerWidth: number
  leadingPadding: number
  trailingPadding: number
  itemSpacing: number
  itemCount: number
  preferredItemWidth?: number
  minSmallItemWidth: number
  maxSmallItemWidth: number
  reducedMotion?: boolean
}): CarouselGeometry {
  const {
    layout,
    alignment,
    orientation,
    containerWidth,
    containerHeight,
    innerWidth,
    leadingPadding,
    trailingPadding,
    itemSpacing,
    itemCount,
  } = options
  const vertical = orientation === 'vertical'
  const crossItemSize = vertical
    ? Math.max(1, Math.round(containerWidth - 2 * Math.max(0, options.crossPadding ?? 0)))
    : Math.max(1, Math.round(options.itemHeight ?? 180))
  const keylines
    = layout === 'hero'
      ? heroKeylineList({
          carouselMainAxisSize: innerWidth,
          preferredItemSize: options.preferredItemWidth,
          itemSpacing,
          itemCount,
          isCentered: alignment === 'center',
          minSmallItemSize: options.minSmallItemWidth,
          maxSmallItemSize: options.maxSmallItemWidth,
        })
      : multiBrowseKeylineList({
          carouselMainAxisSize: innerWidth,
          preferredItemSize:
            options.preferredItemWidth
            ?? Math.round(innerWidth * CAROUSEL_DEFAULTS.preferredLargeRatio),
          itemSpacing,
          itemCount,
          minSmallItemSize: options.minSmallItemWidth,
          maxSmallItemSize: options.maxSmallItemWidth,
        })
  const nonAnchor = keylines.filter(keyline => !keyline.isAnchor)
  if (nonAnchor.length === 0) {
    return EMPTY_GEOMETRY(
      layout,
      alignment,
      containerWidth,
      innerWidth,
      leadingPadding,
      trailingPadding,
      itemSpacing,
      orientation,
      containerHeight,
      crossItemSize,
    )
  }
  const firstFocal = nonAnchor.findIndex(keyline => keyline.isFocal)
  const arrangementFocal = firstFocal < 0
    ? 0
    : firstFocal
  const focalSize = Math.max(1, Math.round(nonAnchor[arrangementFocal].size))
  // accessibility.md reduced motion: every item is the focal size and the lattice is not followed.
  const reduced = options.reducedMotion === true
  const focalIndex = reduced
    ? 0
    : arrangementFocal
  const morphing = !reduced
  // The focal keyline and the slots are measured from the Scroll viewport's leading edge.
  const focalOffset
    = alignment === 'center'
      ? innerWidth / 2
      : focalSize / 2
  const stride = focalSize + itemSpacing
  const lattice = resolveLattice(
    keylines,
    focalOffset,
    itemSpacing,
    options.minSmallItemWidth,
  )
  // The provider's END SHIFT (`getEndKeylineSteps`): near the list's end the focal keyline moves to the
  // trailing edge, or the last items' snap offsets would sit past the content end and the settle would
  // bounce back.
  const shiftEnd = reduced
    ? 0
    : Math.max(
        0,
        Math.min(
          Math.round(
            alignment === 'center'
              ? (innerWidth - focalSize) / 2
              : innerWidth - focalSize,
          ),
          (itemCount - 1) * stride,
        ),
      )
  const focalOffsetEnd = focalOffset + shiftEnd
  const endLattice = shiftEnd > 0
    ? resolveEndLattice(
        keylines,
        focalOffsetEnd,
        itemSpacing,
        options.minSmallItemWidth,
      )
    : lattice
  // One focal-size page per item plus spacing, plus the end-shift room the last snap needs.
  const contentWidth = (itemCount - 1) * stride - shiftEnd + innerWidth
  const maxScrollOffset = Math.max(0, contentWidth - innerWidth)
  const shiftStart = Math.max(0, Math.round(maxScrollOffset) - shiftEnd)
  const initialOffset = Math.round(focalIndex * stride)

  const itemWidths: number[] = []
  const itemStarts: number[] = []
  const itemCenters: number[] = []
  const itemSnapOffsets: number[] = []
  for (let index = 0; index < itemCount; index++) {
    itemWidths.push(
      morphing
        ? Math.max(1, Math.round(carouselLatticeSlot(lattice, index - focalIndex).size))
        : focalSize,
    )
    itemStarts.push(index * stride)
    itemCenters.push(index * stride + focalSize / 2)
    // The scroll that pins the item to the focal keyline: `index*stride` until the end shift starts,
    // then the shifted crossing of `offset + shift(offset) = index*stride`.
    const plain = index * stride
    itemSnapOffsets.push(
      plain <= shiftStart
        ? plain
        : Math.round((plain + shiftStart) / 2),
    )
  }
  const snapOffsets: number[] = []
  for (const offset of itemSnapOffsets.slice().sort((a, b) => a - b)) {
    if (snapOffsets[snapOffsets.length - 1] !== offset)
      snapOffsets.push(offset)
  }

  return {
    layout,
    orientation,
    alignment,
    containerWidth,
    containerHeight,
    mainAxisSize: vertical ? containerHeight : containerWidth,
    innerWidth,
    leadingPadding,
    trailingPadding,
    itemSpacing,
    crossItemSize,
    itemWidths,
    itemStarts,
    itemCenters,
    itemSnapOffsets,
    snapOffsets,
    focalOffset,
    focalIndex,
    focalSize,
    keylines,
    contentWidth,
    maxScrollOffset,
    snapping: true,
    morphing,
    slotWidth: focalSize,
    initialOffset,
    lattice,
    endLattice,
    shiftStart,
    shiftEnd,
  }
}
