/**
 * The Carousel's resolved-geometry shape — the options it is resolved from and the geometry every
 * layout answers — plus the empty geometry.
 *
 * References:
 * - .agents/skills/material-design/references/components/carousel/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/carousel/
 *   {Carousel,Keylines,KeylineList,Arrangement,CarouselParallaxScrollEffect}.kt
 */

import type { CarouselKeyline } from './keyline-list'
import type { CarouselLattice } from './lattice'
import type { CarouselAlignment, CarouselLayout } from './types'

import { EMPTY_LATTICE } from './lattice'
import { SNAP_LAYOUTS } from './types'

export interface CarouselGeometryOptions {
  layout: CarouselLayout
  alignment?: CarouselAlignment
  /** The measured container width in points (0 before the first layout). */
  containerWidth: number
  itemCount: number
  /** The item/cross-axis height (needed for multi-aspect widths). */
  itemHeight?: number
  itemSpacing?: number
  preferredItemWidth?: number
  itemWidth?: number
  minSmallItemWidth?: number
  maxSmallItemWidth?: number
  /** Per-item aspect ratios for the multi-aspect layout (16:9 max, 9:16 min). */
  aspectRatios?: readonly number[]
  /**
   * Reduced motion (accessibility.md): the parallax goes away and every item becomes the focal size.
   */
  reducedMotion?: boolean
}

export interface CarouselGeometry {
  layout: CarouselLayout
  alignment: CarouselAlignment
  containerWidth: number
  /** `containerWidth` minus the leading/trailing content padding. */
  innerWidth: number
  leadingPadding: number
  trailingPadding: number
  itemSpacing: number
  /** The item's main-axis width at the layout's rest arrangement. */
  itemWidths: number[]
  /** The item's slot start in content space (uniform for morphing layouts). */
  itemStarts: number[]
  /** The item's slot center in content space. */
  itemCenters: number[]
  /** The snap offset (scroll x) that puts item i at the focal keyline. */
  itemSnapOffsets: number[]
  /** The unique, ascending offsets handed to the native Scroll. */
  snapOffsets: number[]
  /**
   * The focal keyline's x in the Scroll's viewport: the inner area's origin for the clipped layouts,
   * the container's for the free-scrolling ones.
   */
  focalOffset: number
  /** The index of the first focal item of the provider's arrangement. */
  focalIndex: number
  /** The large/focal item size of the arrangement. */
  focalSize: number
  /** The raw (unmodified) provider keylines, for inspection and tests. */
  keylines: CarouselKeyline[]
  contentWidth: number
  maxScrollOffset: number
  /** The layout uses snap scrolling (guidelines.md). */
  snapping: boolean
  /** The item widths follow the keyline lattice as the scroll moves. */
  morphing: boolean
  /** The width of one layout slot (the focal size for morphing layouts). */
  slotWidth: number
  /** The scroll offset the initial focal item is pinned at (mount offset). */
  initialOffset: number
  /** The keyline lattice (empty for the non-morphing layouts). */
  lattice: CarouselLattice
  /** The lattice at the list's end: the provider's end-shift step (`getEndKeylineSteps`). */
  endLattice: CarouselLattice
  /** The scroll offset where the end shift starts (0 when there is none). */
  shiftStart: number
  /** How far the focal keyline moves by the end (0 when there is none). */
  shiftEnd: number
}

export function EMPTY_GEOMETRY(layout: CarouselLayout, alignment: CarouselAlignment, containerWidth: number, innerWidth: number, leadingPadding: number, trailingPadding: number, itemSpacing: number): CarouselGeometry {
  return {
    layout,
    alignment,
    containerWidth,
    innerWidth,
    leadingPadding,
    trailingPadding,
    itemSpacing,
    itemWidths: [],
    itemStarts: [],
    itemCenters: [],
    itemSnapOffsets: [],
    snapOffsets: [],
    focalOffset: leadingPadding + innerWidth / 2,
    focalIndex: 0,
    focalSize: 0,
    keylines: [],
    contentWidth: 0,
    maxScrollOffset: 0,
    snapping: SNAP_LAYOUTS.has(layout),
    morphing: false,
    slotWidth: 0,
    initialOffset: 0,
    lattice: EMPTY_LATTICE,
    endLattice: EMPTY_LATTICE,
    shiftStart: 0,
    shiftEnd: 0,
  }
}
