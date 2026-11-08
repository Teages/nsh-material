/**
 * MD3 Carousel: the hub's six layouts (multi-browse, uncontained, uncontained
 * multi-aspect, hero, center-aligned hero, full-screen) plus a labelled
 * `fading` extension, resolved from a line-for-line port of the AndroidX
 * keyline providers and arrangement search (./keyline).
 *
 * References:
 * - .agents/skills/material-design/references/components/carousel/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/carousel/
 *   {Carousel,Keylines,KeylineList,Arrangement,CarouselParallaxScrollEffect}.kt
 *
 * The items are laid out in uniform focal-size slots (the AndroidX pager page
 * size) and each item is re-laid out every scroll frame at the width of the
 * keyline it currently occupies: the provider's mask is reproduced by sizing
 * the item frame to the interpolated keyline width (so the 28dp corners stay
 * true at every width) and translating its CENTER onto the keyline lattice —
 * the frame's center is bound natively, so the motion itself never lags the
 * scroll. nsh limits: the item's content reflows into the visible width
 * instead of being centre-cropped (AndroidX lays it out at the full focal
 * width and clips), the headless engine does not apply `snapToOffsets`, and
 * the parallax translation and the fading alpha stay visual evidence.
 */

import type { AnimatedNode, AnimatedValue, Bounds, JSX, Point, ScrollRef, ViewStyle } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'

import type { BaseTheme, ElevationRow } from '../../foundation/token/material-theme'
import type { CarouselKeyline } from './keyline'
import type { CarouselTokenContract } from './tokens'
import {
  computed,
  createAnimatedValue,
  effect,
  platform,
  reduceMotion,
  Scroll,
  signal,
  View,
} from 'nsh'
import { createRipple } from '../../foundation/ripple'
import { blend, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { Button } from '../button'

// Design-data view + the ported keyline geometry live in ./keyline (pure,
// pinned against the AndroidX fixtures); re-exported for one public surface.
import {
  CAROUSEL_DEFAULTS,
  clamp,
  fullScreenKeylineList,
  heroKeylineList,
  lerp,
  multiBrowseKeylineList,
  uncontainedKeylineList,
} from './keyline'
import {
  CAROUSEL_TOKEN_NAME,
  CAROUSEL_TOKENS,

} from './tokens'

// Public surface of the split-out module (data views stay internal).
export { CAROUSEL_DEFAULTS, createCenterAlignedKeylineList, createLeftAlignedKeylineList, findLowestCostArrangement, fullScreenKeylineList, heroKeylineList, multiBrowseKeylineList, uncontainedKeylineList } from './keyline'

export type { CarouselArrangement, CarouselArrangementSearch, CarouselKeyline, HeroKeylineOptions, MultiBrowseKeylineOptions, UncontainedKeylineOptions } from './keyline'
export * from './tokens'

// ---------------------------------------------------------------------------
// Resolved layout for a measured container
// ---------------------------------------------------------------------------

export type CarouselLayout
  = | 'multi-browse'
    | 'uncontained'
    | 'hero'
    | 'multi-aspect'
    | 'fading'
    | 'full-screen'
export type CarouselAlignment = 'start' | 'center'

const SNAP_LAYOUTS: ReadonlySet<CarouselLayout> = new Set<CarouselLayout>([
  'multi-browse',
  'hero',
  'fading',
  'full-screen',
])

/**
 * The layouts whose item widths follow the keyline lattice as the scroll
 * moves (the provider arrangement layouts). Full-screen keeps one page size
 * per item, and the uncontained layouts never change an item's size
 * (guidelines.md: "since items don't change size").
 */
const MORPH_LAYOUTS: ReadonlySet<CarouselLayout> = new Set<CarouselLayout>([
  'multi-browse',
  'hero',
  'fading',
])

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
   * The user asked for less motion (accessibility.md: the parallax is
   * removed and the items stop changing size — all become the focal size).
   */
  reducedMotion?: boolean
}

/**
 * The keyline lattice: one slot per provider keyline (the first and last are
 * the anchor-sized fillers), indexed by the provider keyline index. The pivot
 * slot is the first focal keyline, pinned to `focalOffset` in the viewport.
 */
export interface CarouselLattice {
  /** The provider keyline index of the pivot (focal) slot. */
  pivotIndex: number
  /** Each slot's item size in the main axis (whole points). */
  sizes: number[]
  /** Each slot's item CENTER in the viewport (points). */
  centers: number[]
  /** The filler size outside the arrangement (AndroidX `AnchorSize`). */
  anchorSize: number
  /** The distance between adjacent slot starts (focal size + spacing). */
  stride: number
  /** The space between adjacent items. */
  spacing: number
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
  /** The content-space x of the focal keyline (selection reference). */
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
}

const EMPTY_LATTICE: CarouselLattice = {
  pivotIndex: 0,
  sizes: [],
  centers: [],
  anchorSize: 0,
  stride: 0,
  spacing: 0,
}

function EMPTY_GEOMETRY(layout: CarouselLayout, alignment: CarouselAlignment, containerWidth: number, innerWidth: number, leadingPadding: number, trailingPadding: number, itemSpacing: number): CarouselGeometry {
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
  }
}

/**
 * Builds the keyline lattice: the slot sizes and viewport centers around the
 * pivot keyline. Slots before/after the provider list continue at the anchor
 * size (AndroidX keeps the off-arrangement items pinned near the container
 * edge, which is what the lattice extrapolation reproduces).
 */
function resolveLattice(
  keylines: CarouselKeyline[],
  focalOffset: number,
  spacing: number,
): CarouselLattice {
  const anchorSize = Math.max(1, Math.round(CAROUSEL_DEFAULTS.anchorSize))
  const sizes = keylines.map(keyline => Math.max(1, Math.round(keyline.size)))
  const pivot = Math.max(0, keylines.findIndex(keyline => keyline.isFocal))
  const centers = Array.from<number>({ length: sizes.length }).fill(0)
  centers[pivot] = focalOffset
  for (let index = pivot + 1; index < sizes.length; index++) {
    centers[index]
      = centers[index - 1] + sizes[index - 1] / 2 + spacing + sizes[index] / 2
  }
  for (let index = pivot - 1; index >= 0; index--) {
    centers[index]
      = centers[index + 1] - (sizes[index] / 2 + spacing + sizes[index + 1] / 2)
  }
  return {
    pivotIndex: pivot,
    sizes,
    centers,
    anchorSize,
    stride: sizes[pivot] + spacing,
    spacing,
  }
}

/**
 * One lattice slot at a (possibly fractional) offset from the pivot: the
 * interpolated item size and its viewport center. Slots outside the provider
 * list keep the anchor size and continue at the keyline spacing.
 */
export function carouselLatticeSlot(
  lattice: CarouselLattice,
  offset: number,
): { size: number, center: number } {
  const last = lattice.sizes.length - 1
  const index = offset + lattice.pivotIndex
  if (last < 0)
    return { size: lattice.anchorSize, center: 0 }
  if (index < 0) {
    const step = lattice.anchorSize / 2 + lattice.spacing + lattice.sizes[0] / 2
    return {
      size: lattice.anchorSize,
      center:
        lattice.centers[0] - step + (index + 1) * lattice.stride,
    }
  }
  if (index > last) {
    const step
      = lattice.sizes[last] / 2 + lattice.spacing + lattice.anchorSize / 2
    return {
      size: lattice.anchorSize,
      center:
        lattice.centers[last] + step + (index - last - 1) * lattice.stride,
    }
  }
  const whole = Math.floor(index)
  const fraction = index - whole
  const next = Math.min(whole + 1, last)
  return {
    size: lerp(lattice.sizes[whole], lattice.sizes[next], fraction),
    center: lerp(lattice.centers[whole], lattice.centers[next], fraction),
  }
}

/**
 * Resolves the official geometry for one measured container: the paddings, the
 * provider's keyline arrangement, the item widths at the rest arrangement,
 * the uniform layout slots, the keyline lattice, the snap offsets and the
 * content width. The arrangement layouts morph — their rendered widths follow
 * the lattice per scroll frame (`carouselFrameAt`); the uncontained layouts
 * keep one item size.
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

  // The layouts that keep one item size (uncontained / multi-aspect /
  // full-screen): a plain cumulative row, no lattice.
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
  // Start-aligned snap layouts center the focal slot at the leading edge;
  // centered layouts and the free-scrolling layouts reference the middle of
  // the carousel (an item crossing the middle is the current one).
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
  }
}

/**
 * The provider arrangement layouts (multi-browse, hero and the fading
 * extension): every item is laid out in a focal-size slot (the AndroidX pager
 * page size, so the content geometry never shifts under the finger) and the
 * visible width/position come from the keyline lattice per scroll frame.
 */
function resolveArrangementGeometry(options: {
  layout: CarouselLayout
  alignment: CarouselAlignment
  containerWidth: number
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
    containerWidth,
    innerWidth,
    leadingPadding,
    trailingPadding,
    itemSpacing,
    itemCount,
  } = options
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
    )
  }
  const firstFocal = nonAnchor.findIndex(keyline => keyline.isFocal)
  const arrangementFocal = firstFocal < 0
    ? 0
    : firstFocal
  const focalSize = Math.max(1, Math.round(nonAnchor[arrangementFocal].size))
  // accessibility.md reduced motion: "carousel items should no longer expand
  // as they come into view. All items are the same size." The row flattens to
  // the focal size, starts on item 0 and stops following the lattice.
  const reduced = options.reducedMotion === true
  const focalIndex = reduced
    ? 0
    : arrangementFocal
  const morphing = !reduced
  const focalOffset
    = leadingPadding
      + (alignment === 'center'
        ? innerWidth / 2
        : focalSize / 2)
  const stride = focalSize + itemSpacing
  const lattice = resolveLattice(keylines, focalOffset, itemSpacing)
  // The AndroidX pager content: one focal-size page per item plus spacing.
  const contentWidth = leadingPadding + itemCount * stride - itemSpacing + trailingPadding
  const maxScrollOffset = Math.max(0, contentWidth - containerWidth)
  const reachable = Math.round(maxScrollOffset)
  // The last item that can actually pin itself to the focal keyline; without
  // the provider's end-shift steps the rest of the list shares its offset.
  const lastSnap = Math.min(
    Math.round(Math.min(itemCount - 1, Math.floor(reachable / stride)) * stride),
    reachable,
  )
  const initialOffset = Math.min(Math.round(focalIndex * stride), lastSnap)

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
    itemStarts.push(leadingPadding + index * stride)
    itemCenters.push(leadingPadding + index * stride + focalSize / 2)
    itemSnapOffsets.push(Math.min(Math.round(index * stride), lastSnap))
  }
  const snapOffsets: number[] = []
  for (const offset of itemSnapOffsets.slice().sort((a, b) => a - b)) {
    if (snapOffsets[snapOffsets.length - 1] !== offset)
      snapOffsets.push(offset)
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
  }
}

/** The resolved item widths for a container (the pure width oracle tests pin). */
export function carouselItemWidths(options: CarouselGeometryOptions): number[] {
  return resolveCarouselGeometry(options).itemWidths
}

/**
 * The continuous scroll position: the (real) item index whose slot sits at
 * the focal keyline. Item i is at the focal keyline when it equals i.
 */
export function carouselPosition(geometry: CarouselGeometry, scrollOffset: number): number {
  if (!geometry.morphing || geometry.lattice.stride <= 0)
    return 0
  return (scrollOffset - geometry.initialOffset) / geometry.lattice.stride
    + geometry.focalIndex
}

/**
 * The visible frame of one item at a scroll offset (the AndroidX keyline
 * interpolation): its visible width and its center ride the lattice, so an
 * item shrinks/grows while it moves between keylines (guidelines.md: "items
 * automatically change size and snap into place"). `left` is in CONTENT
 * space (what the Scroll's own coordinates see).
 */
export interface CarouselFrame {
  /** The item's left edge in content space. */
  left: number
  /** The item's visible main-axis width. */
  width: number
  /** The item's center in viewport space. */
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
      left: slotStart - scrollOffset,
      width: restWidth,
      center: slotStart + restWidth / 2 - scrollOffset,
    }
  }
  const slot = index - carouselPosition(geometry, scrollOffset)
  const whole = Math.floor(slot)
  const fraction = slot - whole
  const before = carouselLatticeSlot(geometry.lattice, whole)
  const after = carouselLatticeSlot(geometry.lattice, whole + 1)
  const width = lerp(before.size, after.size, fraction)
  const center = lerp(before.center, after.center, fraction)
  return {
    left: center - width / 2 + scrollOffset,
    width,
    center,
  }
}

/**
 * The translateX that pins an item's CENTER to the keyline lattice (0 for a
 * non-morphing layout, whose frame already sits at its layout position). The
 * item's layout slot is uniform — the content geometry never changes — so
 * this is the whole visible motion; it is piecewise linear in the scroll
 * offset (one stop per keyline the item passes), which is what lets the
 * component bind it natively and run it on the UI thread.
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
 * The native translateX that pins an item's CENTER to the keyline lattice
 * (`carouselCenterOffset` as an interpolate node). The width itself is
 * re-laid out per frame and is centred on this translated center, so a frame
 * of width lag only moves the item's edges — never the item's position.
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
  const lattice = geometry.lattice
  const first = Math.ceil(index - carouselPosition(geometry, 0)) + 1
  const last = Math.floor(index - carouselPosition(geometry, geometry.maxScrollOffset)) - 1
  const inputRange: number[] = []
  const outputRange: number[] = []
  for (let slot = first; slot >= last; slot--) {
    const offset
      = geometry.initialOffset + (index - slot - geometry.focalIndex) * lattice.stride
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

// ---------------------------------------------------------------------------
// Scroll-linked effects (the official multi-aspect parallax + the fading
// extension)
// ---------------------------------------------------------------------------

/**
 * CarouselParallaxScrollEffect.kt `getMaskIntensity`: the share of an item's
 * width it may translate as it enters/leaves, by aspect ratio.
 */
export function carouselMaskIntensity(itemWidth: number, itemHeight: number): number {
  if (itemWidth <= 0 || itemHeight <= 0)
    return 0
  const aspectRatio = itemWidth / itemHeight
  const maxAspect = 16 / 9
  const minAspect = 9 / 16
  // Ported branch-for-branch (the exact bounds included: exactly 16:9 falls
  // through to 1/4 in the AndroidX source).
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

/**
 * CarouselParallaxScrollEffect.kt `calculateItemInfo`: the item enters with
 * negative parallax and leaves with positive parallax, scaled by
 * [[carouselMaskIntensity]].
 */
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
 * The library's `fading` extension: alpha 1 while the item is comfortably
 * visible, falling linearly to 0 as it leaves (fading over its trailing
 * half), so items dissolve instead of being cut by the viewport edge.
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

// ---------------------------------------------------------------------------
// Colors (resolved through the theme; call inside JSX/computed)
// ---------------------------------------------------------------------------

export interface CarouselColors {
  /** The item's container (md.comp.carouselItem.container.color). */
  item: string
  /** The hover state layer's content color (hover.stateLayer.color). */
  hoverContent: string
  /** The focus state layer's content color (focus.stateLayer.color). */
  focusContent: string
  /** `container.color` blended with hover.stateLayer.{color,opacity}. */
  hoverLayer: string
  /** `container.color` blended with focus.stateLayer.{color,opacity}. */
  focusLayer: string
  /** The ripple/ink input color (pressed.stateLayer.color, non-Android). */
  pressedBase: string
  /** The Android native ripple color (pressed color @ the pressed opacity). */
  pressedRipple: string
  /** `container.elevation.boxShadow` (level0 today, i.e. no shadow). */
  boxShadow: string | undefined
  /** `hover.container.elevation.boxShadow` (level1 — the one lifting row). */
  hoverShadow: string
  /**
   * `focus.container.elevation.boxShadow` (level0 → "none": the focus row
   * must CANCEL the hover lift, the Card `focusShadow` rule).
   */
  focusShadow: string
  /**
   * `pressed.container.elevation.boxShadow` (level0 → "none": a pressed
   * item must not keep the hover lift either).
   */
  pressedShadow: string
  /** The item corner radius in points (`container.shape` = extra-large, 28dp). */
  corner: number
  /**
   * The optional with-outline variant's ENABLED rule
   * (`withOutline.outline.{color,width}`), painted on the native outline
   * channel for an item the `outlinedItems` prop selects.
   */
  outline: string
  outlineWidth: number
  /**
   * The variant's per-state outline colors: hover/pressed = `outline`,
   * focus = `on-surface` (`withOutline.<state>.outline.color`).
   */
  outlineHover: string
  outlineFocus: string
  outlinePressed: string
  /** `withOutline.disabled.outline.color` @ its 0.12 opacity. */
  outlineDisabled: string
  /** `disabled.container.color` @ its 0.38 opacity (the disabled fill). */
  disabledContainer: string
  /** `disabled.container.elevation.boxShadow` (`undefined` at level0). */
  disabledShadow: string | undefined
  /**
   * The native focus-indicator ring (`focus.indicator.*`); `{}` when the sys
   * rows publish no thickness/offset.
   */
  focusRing: ViewStyle
}

/**
 * The hub's `focus.indicator.*` ring as an nsh OUTLINE (the native channel
 * for a line outside the border — the Switch/SegmentedButton precedent). The
 * pinned snapshots publish no numeric thickness/offset, so the sys rows read
 * null and no ring is drawn; a theme that assigns them gets a real ring here.
 */
export function carouselFocusIndicator(
  tokens: ComponentTokenTree<CarouselTokenContract>,
): ViewStyle {
  const thickness = tokens.focus.indicator.thickness()
  const offset = tokens.focus.indicator.outline.offset()
  if (thickness === null || offset === null)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

/**
 * The nsh shadow channel of one STATE elevation row. Level 0 (`boxShadow`
 * null) is emitted as `"none"` — not `undefined` — so a state style CLEARS a
 * shadow another (higher-priority) state left behind: a focused or pressed
 * item must not keep the hover lift. This is the Card `styles.ts` `shadow()`
 * rule (a state row owns its elevation; `undefined` only means "inherit").
 * Exported so the state → row wiring is directly assertable.
 */
export function carouselStateShadow(row: ElevationRow): string {
  return row.boxShadow ?? 'none'
}

/**
 * Resolves the carousel item's colors/geometry from the component token tree
 * (md.comp.carouselItem.*). `tokens` is REQUIRED — the component passes the
 * tree it bound in its body, so a caller can never observe a different value
 * than the one painted; `md` is the theme bound beside it (the corner reads
 * `md.sys.shape.corner`). Exported for probe-based tests (the headless API
 * reads text spans only).
 */
export function carouselColors(md: BaseTheme, tokens: ComponentTokenTree<CarouselTokenContract>): CarouselColors {
  const item = tokens.container.color()
  const hoverContent = tokens.hover.stateLayer.color()
  const focusContent = tokens.focus.stateLayer.color()
  const pressedContent = tokens.pressed.stateLayer.color()
  return {
    item,
    hoverContent,
    focusContent,
    hoverLayer: blend(item, hoverContent, tokens.hover.stateLayer.opacity()),
    focusLayer: blend(item, focusContent, tokens.focus.stateLayer.opacity()),
    pressedBase: pressedContent,
    pressedRipple: withAlpha(pressedContent, tokens.pressed.stateLayer.opacity()),
    boxShadow: tokens.container.elevation().boxShadow ?? undefined,
    hoverShadow: carouselStateShadow(tokens.hover.container.elevation()),
    focusShadow: carouselStateShadow(tokens.focus.container.elevation()),
    pressedShadow: carouselStateShadow(tokens.pressed.container.elevation()),
    corner: cornerRadiusFrom(md, tokens.container.shape(), 0),
    outline: tokens.withOutline.outline.color(),
    outlineWidth: tokens.withOutline.outline.width(),
    outlineHover: tokens.withOutline.hover.outline.color(),
    outlineFocus: tokens.withOutline.focus.outline.color(),
    outlinePressed: tokens.withOutline.pressed.outline.color(),
    outlineDisabled: withAlpha(
      tokens.withOutline.disabled.outline.color(),
      tokens.withOutline.disabled.outline.opacity(),
    ),
    disabledContainer: withAlpha(
      tokens.disabled.container.color(),
      tokens.disabled.container.opacity(),
    ),
    disabledShadow: tokens.disabled.container.elevation().boxShadow ?? undefined,
    focusRing: carouselFocusIndicator(tokens),
  }
}

// ---------------------------------------------------------------------------
// The component
// ---------------------------------------------------------------------------

/** What `renderItem` is given besides the item. */
export interface CarouselItemContext {
  index: number
  count: number
  /**
   * The item's visible main-axis width at the current scroll frame: the
   * interpolated keyline width, which changes continuously while the
   * carousel scrolls (the design hides text on the small items).
   */
  width: number
  height: number
  /** This item is the one at the focal keyline. */
  selected: boolean
  /** The keyline size the item occupies (its visible width). */
  keylineSize: number
  /**
   * The official per-item parallax translation (translateX, points),
   * normally applied to media that is allowed to move inside the item.
   */
  parallax?: AnimatedNode
  /** Scroll-linked opacity for the `fading` layout (1 → 0 as it leaves). */
  alpha?: AnimatedNode | number
}

/** The Show all affordance (accessibility.md): 4dp padding, opens a page. */
export interface CarouselShowAll {
  label: string
  onPress: () => void
}

export interface CarouselProps<T = unknown> {
  /** The items, in display order. */
  items: readonly T[]
  /** One of the hub's layouts (plus the library's `fading` extension). */
  layout: CarouselLayout
  /** Start-aligned (the default) or centered (center-aligned hero). */
  alignment?: CarouselAlignment
  /** Renders one item's content inside the pressable, clipped item frame. */
  renderItem: (item: T, ctx: CarouselItemContext) => JSX.Element
  /** A press on an item: it is also moved to the focal keyline first. */
  onItemPress?: (item: T, index: number) => void
  /**
   * Draws the hub's optional with-outline item VARIANT
   * (`md.comp.carousel-item.with-outline.*`: a 1dp `outline`, outlined on
   * hover/pressed, `on-surface` on focus, `outline` @0.12 when disabled).
   * `true` outlines every item, a predicate outlines the matching items.
   * Default `false` — the hub's default item set paints no outline, so the
   * existing calls render exactly as before.
   */
  outlinedItems?: boolean | ((item: T, index: number) => boolean)
  /**
   * Marks individual items DISABLED: they take the hub's per-item disabled
   * rows (`disabled.container.color` @0.38, its level0 elevation, and the
   * dimmed outline when `outlinedItems` is on) and ignore presses, while the
   * rest of the carousel keeps scrolling. Default: no item is disabled
   * (androidx's CarouselState has no disabled item either).
   */
  disabledItems?: (item: T, index: number) => boolean
  /**
   * The item at the focal keyline changed: while scrolling it flips at the
   * half stride (the nearest item to the focal keyline, like AndroidX's
   * `CarouselState.currentItem`), and a press selects the pressed item.
   */
  onIndexChange?: (index: number) => void
  showAll?: CarouselShowAll
  /**
   * The item height in points (the carousel adds the 8dp top/bottom
   * padding); default 180. Multi-aspect widths derive from it.
   */
  itemHeight?: number
  /**
   * The large item's desired width (multi-browse/hero); defaults to 60% of
   * the inner width for multi-browse and the whole viewport for hero.
   */
  preferredItemWidth?: number
  /** The uncontained layout's item width; defaults to 75% of the inner width. */
  itemWidth?: number
  /** Overrides the 8dp between-items spacing (8dp is the spec value). */
  itemSpacing?: number
  minSmallItemWidth?: number
  maxSmallItemWidth?: number
  /**
   * Scroll-linked alpha as items leave (the `fading` extension). Implied by
   * `layout: "fading"`.
   */
  fading?: boolean
  /** The accessibility label of the carousel container. */
  accessibilityLabel?: string
  /** The item label used in its accessibility label ("…, 2 of 8"). */
  itemLabel?: (item: T, index: number) => string
  /** Layout-only classes for the caller. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}

const IS_ANDROID = platform.os === 'android'

/**
 * One pressable carousel item: the surface frame (radius 28, clipped), the
 * caller's content, the single press-feedback strategy and its accessibility
 * label. A component of its own so only the selection-dependent JSX
 * re-evaluates when the focal item changes.
 */
function CarouselItemFrame(props: {
  index: number
  count: number
  item: unknown
  label: string
  width: number
  /** The layout slot the frame is centred in (morphing layouts only). */
  slotWidth: number
  /** The native translateX that pins the frame's center to the lattice. */
  translate?: AnimatedNode
  height: number
  selected: () => number
  colors: CarouselColors
  /** The with-outline variant is on for this item. */
  outlined: boolean
  /** The disabled state is on for this item. */
  disabled: boolean
  parallax?: AnimatedNode
  alpha?: AnimatedNode | number
  renderItem: (item: unknown, ctx: CarouselItemContext) => JSX.Element
  onPress: () => void
  testID?: string
}) {
  const ripple = createRipple()
  const isSelected = () => props.selected() === props.index
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.label}
      accessibilityState={{
        selected: isSelected(),
        disabled: props.disabled,
      }}
      disabled={props.disabled}
      onPress={props.onPress}
      onTouchStart={ripple.touchProps.onTouchStart}
      onPressDown={ripple.touchProps.onPressDown}
      onPressUp={ripple.touchProps.onPressUp}
      onLayout={ripple.touchProps.onLayout}
      android={
        IS_ANDROID
          ? {
              ripple: { color: props.colors.pressedRipple, foreground: true },
            }
          : undefined
      }
      style={{
        width: props.width,
        height: props.height,
        // A morphing layout lays every item out in a focal-size slot: the
        // visible frame is centred in the slot and translated onto the
        // keyline lattice, so the row's content geometry never changes under
        // the scroll (the frame's CENTER is the native-bound translate, its
        // width is re-laid out per frame).
        marginHorizontal: Math.max(0, (props.slotWidth - props.width) / 2),
        transform: props.translate
          ? [
              { translateX: props.translate },
            ]
          : undefined,
        borderRadius: props.colors.corner,
        overflow: 'hidden',
        backgroundColor: props.disabled
          ? props.colors.disabledContainer
          : props.colors.item,
        boxShadow: props.disabled
          ? props.colors.disabledShadow
          : props.colors.boxShadow,
        // The default item set draws no outline; the optional with-outline
        // VARIANT paints its rows on the native outline channel.
        ...(props.outlined
          ? {
              outlineWidth: props.colors.outlineWidth,
              outlineColor: props.disabled
                ? props.colors.outlineDisabled
                : props.colors.outline,
              outlineStyle: 'solid' as const,
            }
          : {}),
        flexShrink: 0,
        opacity: props.alpha,
      }}
      hoverStyle={{
        backgroundColor: props.colors.hoverLayer,
        boxShadow: props.colors.hoverShadow,
        ...(props.outlined
          ? { outlineColor: props.colors.outlineHover }
          : {}),
      }}
      focusStyle={{
        backgroundColor: props.colors.focusLayer,
        boxShadow: props.colors.focusShadow,
        ...(props.outlined
          ? { outlineColor: props.colors.outlineFocus }
          : {}),
        // The focus INDICATOR is the accessibility ring; when the sys rows
        // publish a thickness/offset it wins the shared outline channel.
        ...props.colors.focusRing,
      }}
      activeStyle={{
        boxShadow: props.colors.pressedShadow,
        ...(props.outlined
          ? { outlineColor: props.colors.outlinePressed }
          : {}),
      }}
      disabledStyle={
        props.outlined
          ? { outlineColor: props.colors.outlineDisabled }
          : undefined
      }
    >
      {props.renderItem(props.item, {
        index: props.index,
        count: props.count,
        width: props.width,
        height: props.height,
        selected: isSelected(),
        keylineSize: props.width,
        parallax: props.parallax,
        alpha: props.alpha,
      })}
      {/* The ink sits above the content (a carousel item is a visual, so its
          ripple reads across the whole item — accessibility.md). */}
      {IS_ANDROID
        ? null
        : ripple.ink(props.colors.pressedBase)}
    </View>
  )
}

/**
 * MD3 Carousel: a native horizontal Scroll over pressable item frames. Every
 * item occupies a focal-size layout slot (the AndroidX pager page size), and
 * each frame's visible width and center follow the keyline lattice as the
 * scroll moves — items shrink and grow between keylines instead of jumping
 * when the scroll settles (guidelines.md: "items automatically change size and
 * snap into place to maintain the same layout").
 */
export function Carousel<T = unknown>(props: CarouselProps<T>) {
  /**
   * The Carousel's own component tokens (md.comp.carouselItem.*), bound to
   * the nearest theme in the body (a context lookup happens once).
   */
  const tokens = useCompTokens<CarouselTokenContract>(CAROUSEL_TOKEN_NAME, CAROUSEL_TOKENS)
  const md = useMaterialTheme()
  /** The measured container width (0 before the first layout). */
  const measuredWidth = signal(0)
  /** The item at the focal keyline. */
  const selectedIndex = signal(0)
  /**
   * The native scroll offset, bound to the Scroll and read by the
   * scroll-linked effects.
   */
  const scrollOffset = createAnimatedValue(0)
  /**
   * The engine-side scroll offset: the morphing item widths follow it every
   * scroll frame (the frame's CENTER is bound natively, so only the width
   * re-lays out).
   */
  const scrollPosition = signal(0)
  let scroller: ScrollRef | undefined

  const itemHeight = () => props.itemHeight ?? CAROUSEL_DEFAULTS.itemHeight
  const layout = () => props.layout
  const fading = () => props.fading === true || props.layout === 'fading'
  const reduced = () => reduceMotion()

  const geometry = computed<CarouselGeometry>(() =>
    resolveCarouselGeometry({
      layout: layout(),
      alignment: props.alignment,
      containerWidth: measuredWidth(),
      itemCount: props.items.length,
      itemHeight: itemHeight(),
      itemSpacing: props.itemSpacing,
      preferredItemWidth: props.preferredItemWidth,
      itemWidth: props.itemWidth,
      minSmallItemWidth: props.minSmallItemWidth,
      maxSmallItemWidth: props.maxSmallItemWidth,
      aspectRatios: props.items.map(item => carouselItemAspectRatio(item) ?? 1),
      reducedMotion: reduced(),
    }),
  )

  /**
   * The official per-item parallax translation (the AndroidX
   * `CarouselParallaxScrollEffect` input). The effect's home is the
   * uncontained multi-aspect row, where an item keeps its own width; for the
   * morphing layouts the item's rest (keyline) width is the nominal size the
   * translation is scaled from, so it stays a stable native node.
   */
  const parallaxNode = (current: CarouselGeometry, index: number): AnimatedNode | undefined => {
    if (reduced())
      return undefined
    const width = current.itemWidths[index]
    const start = current.itemStarts[index]
    if (width === undefined || start === undefined)
      return undefined
    const distance = width * carouselMaskIntensity(width, itemHeight())
    if (distance <= 0 || width >= current.containerWidth)
      return undefined
    const enter = start - (current.containerWidth - width)
    return scrollOffset.interpolate({
      inputRange: [
        enter - width,
        enter,
        start,
        start + width,
      ],
      outputRange: [-distance, 0, 0, distance],
    })
  }

  // The native center translations and parallax nodes, one per item: rebuilt
  // when the geometry changes (a resize, a layout prop), never per scroll
  // frame.
  const translates = computed<Array<AnimatedNode | undefined>>(() =>
    props.items.map((_, index) => carouselCenterTranslate(geometry(), index, scrollOffset)),
  )
  const parallaxes = computed<Array<AnimatedNode | undefined>>(() =>
    props.items.map((_, index) => parallaxNode(geometry(), index)),
  )

  /**
   * The item's visible width at the current scroll frame: the interpolated
   * keyline size for a morphing layout, the fixed item width otherwise.
   */
  const frameWidth = (current: CarouselGeometry, index: number): number => {
    if (!current.morphing)
      return current.itemWidths[index] ?? 0
    return Math.max(
      1,
      Math.round(carouselFrameAt(current, index, scrollPosition()).width),
    )
  }

  /**
   * The `fading` extension's alpha at the current scroll frame, read from the
   * item's VISIBLE frame (the morphing frame leaves the viewport later than
   * its unmasked slot does).
   */
  const alphaAt = (current: CarouselGeometry, index: number): number | undefined => {
    if (!fading() || reduced())
      return undefined
    if (current.containerWidth <= 0)
      return undefined
    const offset = scrollPosition()
    const frame = carouselFrameAt(current, index, offset)
    if (frame.width <= 0)
      return undefined
    return carouselFadeAlpha({
      itemStart: frame.left + offset,
      itemWidth: frame.width,
      viewportWidth: current.containerWidth,
      scrollOffset: offset,
    })
  }

  // Follow the selection for callers that display it (e.g. a caption).
  effect(() => {
    const index = selectedIndex()
    props.onIndexChange?.(index)
  })

  const moveTo = (index: number, animated: boolean) => {
    const next = geometry()
    if (!next.snapping)
      return
    const target = next.itemSnapOffsets[index]
    if (target !== undefined)
      scroller?.scrollTo({ x: target, animated })
  }

  // A layout/geometry prop change starts the new arrangement on its focal
  // item (a switch to a centered hero lands the large item in the middle,
  // not at whatever item was selected before).
  let lastConfig = ''
  effect(() => {
    const config = `${layout()}:${props.alignment ?? 'start'}:${itemHeight()}:${
      props.itemWidth ?? ''
    }:${props.preferredItemWidth ?? ''}`
    if (config === lastConfig)
      return
    lastConfig = config
    if (measuredWidth() === 0)
      return
    const next = geometry()
    selectedIndex.set(next.focalIndex)
    scrollPosition.set(next.initialOffset)
    scroller?.scrollTo({ x: next.initialOffset, animated: false })
  })

  const measure = ({ bounds }: { bounds: Bounds }) => {
    const width = Math.round(bounds.size.width)
    if (width === measuredWidth())
      return
    const firstMeasurement = measuredWidth() === 0
    measuredWidth.set(width)
    const next = geometry()
    if (firstMeasurement) {
      // Only the FIRST measurement picks the initial focal item (a centered
      // hero starts with its large item at the focal keyline, not item 0).
      selectedIndex.set(next.focalIndex)
      scrollPosition.set(next.initialOffset)
      return
    }
    // A resize keeps the user's selection: the snapping layouts re-pin it to
    // its new slot (their stride follows the container width), while the free
    // scrolling layouts keep their offset and just re-resolve their sizes.
    if (!next.snapping)
      return
    const target = next.itemSnapOffsets[selectedIndex()] ?? next.initialOffset
    scrollPosition.set(target)
    scroller?.scrollTo({ x: target, animated: false })
  }

  const settle = (event: { offset: Point }) => {
    const current = geometry()
    if (!current.snapping)
      return
    const next = carouselSelectedIndex(current, event.offset.x)
    if (next !== selectedIndex())
      selectedIndex.set(next)
    // A release between two slots snaps to the nearest rest arrangement (the
    // real platforms snap natively through `snapToOffsets`; the headless and
    // web hosts have no native snap).
    const target = current.itemSnapOffsets[next]
    if (target !== undefined && Math.abs(target - event.offset.x) > 0.5)
      scroller?.scrollTo({ x: target, animated: true })
  }

  const trackScroll = (offset: number) => {
    const current = geometry()
    // The morphing widths and the fading alpha read the offset per frame.
    if (current.morphing || fading())
      scrollPosition.set(offset)
    const next = carouselSelectedIndex(current, offset)
    if (next !== selectedIndex())
      selectedIndex.set(next)
  }

  const pressItem = (item: T, index: number) => {
    // A disabled item never becomes the focal one through a press (the View's
    // own `disabled` already blocks the event; this also covers programmatic
    // callers).
    if (props.disabledItems?.(item, index) === true)
      return
    if (index !== selectedIndex()) {
      selectedIndex.set(index)
      moveTo(index, true)
    }
    props.onItemPress?.(item, index)
  }

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        { width: '100%', flexDirection: 'column' },
        props.style,
      ]}
    >
      <View
        testID={props.testID != null
          ? `${props.testID}-viewport`
          : undefined}
        onLayout={measure}
        style={{
          width: '100%',
          height: itemHeight() + 2 * CAROUSEL_DEFAULTS.verticalPadding,
        }}
      >
        <If when={measuredWidth() > 0 && geometry().itemWidths.length > 0}>
          <Scroll
            testID={props.testID != null
              ? `${props.testID}-scroll`
              : undefined}
            role="list"
            accessibilityLabel={
              props.accessibilityLabel
              ?? `Carousel, ${props.items.length} items`
            }
            horizontal
            scrollbar={false}
            bounces={false}
            disableIntervalMomentum={
              props.layout === 'hero' || props.layout === 'full-screen'
            }
            snapToOffsets={
              geometry().snapping && geometry().snapOffsets.length > 1
                ? geometry().snapOffsets
                : undefined
            }
            scrollValue={scrollOffset}
            contentOffset={{ x: geometry().initialOffset }}
            onScroll={event => trackScroll(event.offset.x)}
            onScrollEnd={settle}
            ref={(node: ScrollRef) => {
              scroller = node
            }}
            style={{ width: '100%', height: '100%' }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                height: '100%',
                paddingLeft: geometry().leadingPadding,
                paddingRight: geometry().trailingPadding,
                paddingTop: CAROUSEL_DEFAULTS.verticalPadding,
                paddingBottom: CAROUSEL_DEFAULTS.verticalPadding,
                gap: geometry().itemSpacing,
              }}
            >
              {props.items.map((item, index) => {
                const current = geometry()
                const width = frameWidth(current, index)
                const colors = carouselColors(md, tokens)
                const label = props.itemLabel
                  ? props.itemLabel(item, index)
                  : `Item ${index + 1}`
                const outlined
                  = props.outlinedItems === true
                    || (typeof props.outlinedItems === 'function'
                      && props.outlinedItems(item, index))
                const disabled
                  = props.disabledItems?.(item, index) === true
                return (
                  <CarouselItemFrame
                    index={index}
                    count={props.items.length}
                    item={item}
                    label={`${label}, ${index + 1} of ${props.items.length}`}
                    width={width}
                    slotWidth={current.morphing
                      ? current.slotWidth
                      : width}
                    translate={translates()[index]}
                    height={itemHeight()}
                    selected={() => selectedIndex()}
                    colors={colors}
                    outlined={outlined}
                    disabled={disabled}
                    parallax={parallaxes()[index]}
                    alpha={alphaAt(current, index)}
                    renderItem={
                      props.renderItem as (
                        item: unknown,
                        ctx: CarouselItemContext,
                      ) => JSX.Element
                    }
                    onPress={() => pressItem(item, index)}
                    testID={
                      props.testID != null
                        ? `${props.testID}-item-${index}`
                        : undefined
                    }
                  />
                )
              })}
            </View>
          </Scroll>
        </If>
      </View>
      <If when={props.showAll != null}>
        <View style={{ padding: CAROUSEL_DEFAULTS.showAllPadding }}>
          <Button
            variant="text"
            size="sm"
            label={props.showAll?.label ?? ''}
            onPress={() => props.showAll?.onPress()}
            testID={
              props.testID != null
                ? `${props.testID}-show-all`
                : undefined
            }
          />
        </View>
      </If>
    </View>
  )
}
