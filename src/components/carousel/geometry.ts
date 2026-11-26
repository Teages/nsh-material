/**
 * The Carousel's geometry resolvers: the contained layouts' item widths, slots and snap offsets, plus
 * the width oracle and the item aspect-ratio read.
 *
 * References:
 * - .agents/skills/material-design/references/components/carousel/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/carousel/
 *   {Carousel,Keylines,KeylineList,Arrangement,CarouselParallaxScrollEffect}.kt
 */

import type { CarouselGeometry, CarouselGeometryOptions } from './geometry-model'
import type { CarouselKeyline } from './keyline-list'

import { resolveArrangementGeometry } from './geometry-arrangement'
import { EMPTY_GEOMETRY } from './geometry-model'
import { CAROUSEL_DEFAULTS, clamp } from './keyline-arrangement'
import { fullScreenKeylineList } from './keyline-full-screen'
import { uncontainedKeylineList } from './keyline-uncontained'
import { EMPTY_LATTICE } from './lattice'
import { MORPH_LAYOUTS, SNAP_LAYOUTS } from './types'

/**
 * The geometry for one measured container: paddings, the provider's arrangement, the rest item widths,
 * the layout slots, the lattice, the snap offsets and the content width.
 */
export function resolveCarouselGeometry(
  options: CarouselGeometryOptions,
): CarouselGeometry {
  const layout = options.layout
  const alignment = options.alignment ?? 'start'
  const containerWidth = Math.max(0, options.containerWidth)
  const itemCount = Math.max(0, Math.trunc(options.itemCount))
  const leadingPadding
    = layout === 'full-screen'
      ? 0
      : CAROUSEL_DEFAULTS.leadingPadding
  const trailingPadding
    = layout === 'full-screen' || layout === 'uncontained' || layout === 'multi-aspect'
      ? 0
      : CAROUSEL_DEFAULTS.trailingPadding
  const itemSpacing
    = options.itemSpacing
      ?? (layout === 'full-screen'
        ? CAROUSEL_DEFAULTS.fullScreenItemSpacing
        : CAROUSEL_DEFAULTS.itemSpacing)
  const innerWidth = Math.max(0, containerWidth - leadingPadding - trailingPadding)
  const empty = EMPTY_GEOMETRY(
    layout,
    alignment,
    containerWidth,
    innerWidth,
    leadingPadding,
    trailingPadding,
    itemSpacing,
  )
  if (containerWidth <= 0 || itemCount <= 0 || innerWidth <= 0)
    return empty

  const itemHeight = Math.max(1, options.itemHeight ?? CAROUSEL_DEFAULTS.itemHeight)
  const minSmall = options.minSmallItemWidth ?? CAROUSEL_DEFAULTS.minSmallItemWidth
  const maxSmall = options.maxSmallItemWidth ?? CAROUSEL_DEFAULTS.maxSmallItemWidth

  if (MORPH_LAYOUTS.has(layout)) {
    return resolveArrangementGeometry({
      layout,
      alignment,
      containerWidth,
      innerWidth,
      leadingPadding,
      trailingPadding,
      itemSpacing,
      itemCount,
      preferredItemWidth: options.preferredItemWidth,
      minSmallItemWidth: minSmall,
      maxSmallItemWidth: maxSmall,
      reducedMotion: options.reducedMotion,
    })
  }

  let keylines: CarouselKeyline[] = []
  let widths: number[] = []
  let focalSize = 0

  if (layout === 'uncontained') {
    const itemSize = Math.max(
      1,
      Math.round(options.itemWidth ?? innerWidth * CAROUSEL_DEFAULTS.uncontainedItemRatio),
    )
    keylines = uncontainedKeylineList({
      carouselMainAxisSize: innerWidth,
      itemSize,
      itemSpacing,
    })
    widths = Array.from<number>({ length: itemCount }).fill(itemSize)
    focalSize = itemSize
  }
  else if (layout === 'multi-aspect') {
    // 9:16 … 16:9 band around the item height (specs.md / guidelines.md).
    const minWidth = Math.max(1, Math.round(itemHeight * CAROUSEL_DEFAULTS.minAspectRatio))
    const maxWidth = Math.max(1, Math.round(itemHeight * CAROUSEL_DEFAULTS.maxAspectRatio))
    widths = []
    for (let index = 0; index < itemCount; index++) {
      const aspectRatio = options.aspectRatios?.[index] ?? 1
      widths.push(clamp(Math.round(itemHeight * aspectRatio), minWidth, maxWidth))
    }
    focalSize = widths[0] ?? 0
  }
  else {
    // full-screen: one edge-to-edge page per item (specs.md).
    const itemSize = Math.max(1, Math.round(innerWidth))
    keylines = fullScreenKeylineList({ carouselMainAxisSize: innerWidth, itemSpacing })
    widths = Array.from<number>({ length: itemCount }).fill(itemSize)
    focalSize = itemSize
  }

  const itemWidths = widths.map(width => Math.max(1, Math.round(width)))
  const itemStarts: number[] = []
  const itemCenters: number[] = []
  let cursor = leadingPadding
  for (const width of itemWidths) {
    itemStarts.push(cursor)
    itemCenters.push(cursor + width / 2)
    cursor += width + itemSpacing
  }
  const contentWidth
    = itemCount > 0
      ? cursor - itemSpacing + trailingPadding
      : 0
  const maxScrollOffset = Math.max(0, contentWidth - containerWidth)
  const snapping = SNAP_LAYOUTS.has(layout)
  // Start-aligned snap layouts center the focal slot at the leading edge; centred and free-scrolling
  // layouts reference the middle of the carousel.
  const focalOffset = snapping
    ? leadingPadding
    + (alignment === 'center'
      ? innerWidth / 2
      : (focalSize || itemWidths[0] || 0) / 2)
    : leadingPadding + innerWidth / 2

  const itemSnapOffsets = itemCenters.map(center =>
    clamp(Math.round(center - focalOffset), 0, Math.round(maxScrollOffset)),
  )
  const snapOffsets: number[] = []
  if (snapping) {
    for (const offset of itemSnapOffsets.slice().sort((a, b) => a - b)) {
      if (snapOffsets[snapOffsets.length - 1] !== offset)
        snapOffsets.push(offset)
    }
  }

  return {
    layout,
    alignment,
    containerWidth,
    innerWidth,
    leadingPadding,
    trailingPadding,
    itemSpacing,
    itemWidths,
    itemStarts,
    itemCenters,
    itemSnapOffsets,
    snapOffsets,
    focalOffset,
    focalIndex: 0,
    focalSize,
    keylines,
    contentWidth,
    maxScrollOffset,
    snapping,
    morphing: false,
    slotWidth: focalSize,
    initialOffset: 0,
    lattice: EMPTY_LATTICE,
    endLattice: EMPTY_LATTICE,
    shiftStart: 0,
    shiftEnd: 0,
  }
}

/** The resolved item widths for a container (the pure width oracle). */
export function carouselItemWidths(options: CarouselGeometryOptions): number[] {
  return resolveCarouselGeometry(options).itemWidths
}

/** The item's intrinsic aspect ratio, when it declares one. */
export function carouselItemAspectRatio(item: unknown): number | undefined {
  if (typeof item === 'object' && item !== null && 'aspectRatio' in item) {
    const aspectRatio = (item as { aspectRatio?: unknown }).aspectRatio
    if (typeof aspectRatio === 'number' && Number.isFinite(aspectRatio) && aspectRatio > 0) {
      return aspectRatio
    }
  }
  return undefined
}
