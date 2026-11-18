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
 * // UNIMPLEMENTED(role, platform limitation): the CAROUSEL role itself —
 * // AndroidX marks the container `Role.Carousel` (Carousel.kt:368/413) and
 * // the hub says "The carousel container has the **container** role"; nsh's
 * // AccessibilityRole union has neither carousel nor container
 * // (.nsh/types/nsh/types.d.ts:644). The container stays a named `group`
 * // (see the note at the Scroll): a container role keeps the item children
 * // reachable on iOS, while a labelled non-container role would swallow
 * // them. A new role is framework work, not a component fix.
 *
 * The items are laid out in uniform focal-size slots (the AndroidX pager page
 * size) and each item is re-laid out every scroll frame at the width of the
 * keyline it currently occupies: the provider's mask is reproduced by sizing
 * the item frame to the interpolated keyline width (so the 28dp corners stay
 * true at every width) and translating its CENTER onto the keyline lattice —
 * the frame's center is bound natively, so the motion itself never lags the
 * scroll. Every rendered slot is floored at the page's 40dp minimum small
 * width (specs.md / guidelines.md), so no visible frame ever renders below it;
 * the contained layouts also clip at the content padding (specs.md: only the
 * uncontained layout bleeds over it), so the off-arrangement filler never
 * shows at rest and guidelines.md's "items must be fully visible on-screen"
 * holds for every resting arrangement. The provider's END SHIFT
 * (`Strategy.getEndKeylineSteps`) is a second lattice blended in over the
 * last `shiftEnd` points — the arrangement's trailing keylines move before
 * the focal and the pivot slides to the trailing edge — so the last items
 * reach the focal keyline with the arrangement intact instead of stopping
 * short. nsh
 * limits: the item's content reflows into the visible width instead of being
 * centre-cropped (AndroidX lays it out at the full focal width and clips), the
 * headless engine does not apply `snapToOffsets`, and the parallax translation
 * and the fading alpha stay visual evidence.
 */

import type { AnimatedNode, AnimatedValue, Bounds, JSX, Point, ScrollRef, ViewRef, ViewStyle } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'

import type { BaseTheme, ElevationRow } from '../../foundation/token/material-theme'
import type { CarouselKeyline } from './keyline'
import type { CarouselTokenContract } from './tokens'
import {
  cleanup,
  computed,
  createAnimatedValue,
  effect,
  keymap,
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
import { Button, IconButton } from '../button'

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
  /**
   * The x of the focal keyline in the Scroll's viewport (the selection
   * reference): the inner area's origin for the clipped layouts, the
   * container's for the free-scrolling ones.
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
  /**
   * The lattice at the end of the list: the provider's end-shift step
   * (Strategy.kt `getEndKeylineSteps`) — the arrangement's trailing keylines
   * move before the focal and the pivot sits at the trailing edge, so the
   * last items can reach the focal keyline with the arrangement intact.
   */
  endLattice: CarouselLattice
  /** The scroll offset where the end shift starts (0 when there is none). */
  shiftStart: number
  /** How far the focal keyline moves by the end (0 when there is none). */
  shiftEnd: number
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
    endLattice: EMPTY_LATTICE,
    shiftStart: 0,
    shiftEnd: 0,
  }
}

/**
 * Builds the keyline lattice: the slot sizes and viewport centers around the
 * pivot keyline. Slots before/after the provider list continue at the filler
 * size (AndroidX keeps the off-arrangement items pinned near the container
 * edge, which is what the lattice extrapolation reproduces).
 *
 * Every rendered slot is floored at `minSize`, the minimum small item width:
 * the provider's end anchors are AndroidX's internal `AnchorSize` fillers
 * (10dp), but the item they hold is the partially shown preview at the
 * container edge (accessibility.md: "the small carousel item is only partially
 * shown on screen"), and the page's small items are 40–56dp (specs.md,
 * guidelines.md) with only three dynamic widths — so a visible sub-40 frame
 * would break the minimum (and mid-scroll it would even fit fully inside the
 * trailing padding). The visible peek is unchanged either way: the filler's
 * leading edge is the previous keyline's trailing edge + the item spacing.
 */
function buildLattice(
  sizes: number[],
  pivot: number,
  focalOffset: number,
  spacing: number,
  anchorSize: number,
): CarouselLattice {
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

function resolveLattice(
  keylines: CarouselKeyline[],
  focalOffset: number,
  spacing: number,
  minSize: number,
): CarouselLattice {
  const floor = Math.max(1, Math.round(minSize))
  const anchorSize = Math.max(floor, Math.round(CAROUSEL_DEFAULTS.anchorSize))
  const sizes = keylines.map(keyline => Math.max(floor, Math.round(keyline.size)))
  const pivot = Math.max(0, keylines.findIndex(keyline => keyline.isFocal))
  return buildLattice(sizes, pivot, focalOffset, spacing, anchorSize)
}

/**
 * The lattice at the end of the list (Strategy.kt `getEndKeylineSteps`): the
 * arrangement's trailing keylines move before the focal keyline, so the last
 * items can sit at the focal keyline with the arrangement intact and the
 * focal pinned to the trailing edge (AndroidX
 * `isLastFocalItemAtEndOfContainer`). The slots after the focal take the
 * filler size.
 */
function resolveEndLattice(
  keylines: CarouselKeyline[],
  focalOffset: number,
  spacing: number,
  minSize: number,
): CarouselLattice {
  const floor = Math.max(1, Math.round(minSize))
  const anchorSize = Math.max(floor, Math.round(CAROUSEL_DEFAULTS.anchorSize))
  const pivot = Math.max(0, keylines.findIndex(keyline => keyline.isFocal))
  const sizes = Array.from<number>({ length: keylines.length }).fill(anchorSize)
  sizes[pivot] = Math.max(floor, Math.round(keylines[pivot].size))
  const after = keylines
    .slice(pivot + 1)
    .filter(keyline => !keyline.isAnchor)
    .map(keyline => Math.max(floor, Math.round(keyline.size)))
  const lead = keylines
    .slice(0, pivot)
    .map(keyline => Math.max(floor, Math.round(keyline.size)))
  const endLeft = [
    ...after,
    ...lead,
  ]
  for (let slot = 1; slot <= pivot; slot++)
    sizes[pivot - slot] = endLeft[slot - 1] ?? anchorSize
  return buildLattice(sizes, pivot, focalOffset, spacing, anchorSize)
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
    endLattice: EMPTY_LATTICE,
    shiftStart: 0,
    shiftEnd: 0,
  }
}

/**
 * The provider arrangement layouts (multi-browse, hero and the fading
 * extension): every item is laid out in a focal-size slot (the AndroidX pager
 * page size, so the content geometry never shifts under the finger) and the
 * visible width/position come from the keyline lattice per scroll frame. The
 * slots live inside the Scroll's viewport — the content padding is a clip
 * inset the renderer applies around the Scroll, not content.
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
  // The Scroll's viewport is the inner area (the content padding is a clip
  // inset, not content), so the focal keyline and the slots are measured from
  // its leading edge.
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
  // The provider's END SHIFT (Strategy.kt `getEndKeylineSteps`): near the end
  // of the list the focal keyline moves to the trailing edge so the last
  // items can pin themselves there with the arrangement intact (AndroidX
  // `isLastFocalItemAtEndOfContainer`). Without it the last items' snap
  // offsets sit past the content end and the settle bounces back to the
  // previous item. Reduced motion keeps one size, so it only gets the extra
  // content the last snap needs.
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
  // The pager content: one focal-size page per item plus spacing, laid out
  // inside the viewport (the padding is not part of the content), plus the
  // end-shift room that lets the last item reach the trailing focal keyline.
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
    // An item's rest offset is the scroll that pins it to the focal keyline:
    // `index*stride` until the end shift starts, then the shifted (halved)
    // crossing of `offset + shift(offset) = index*stride`.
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
    endLattice,
    shiftStart,
    shiftEnd,
  }
}

/** The resolved item widths for a container (the pure width oracle tests pin). */
export function carouselItemWidths(options: CarouselGeometryOptions): number[] {
  return resolveCarouselGeometry(options).itemWidths
}

/**
 * How far the end shift has run at a scroll offset (0..1): the provider's end
 * steps blend in over the last `shiftEnd` points of the scroll, moving the
 * focal keyline from the layout's focal position to the trailing edge.
 */
export function carouselShiftProgress(
  geometry: CarouselGeometry,
  scrollOffset: number,
): number {
  if (geometry.shiftEnd <= 0)
    return 0
  return clamp((scrollOffset - geometry.shiftStart) / geometry.shiftEnd, 0, 1)
}

/**
 * One lattice slot at a scroll offset: the layout's lattice blended with the
 * end lattice as the end shift runs (the trailing keylines move before the
 * focal, the pivot moves to the trailing edge).
 */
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
 * The continuous scroll position: the (real) item index whose slot sits at
 * the focal keyline. Item i is at the focal keyline when it equals i. The end
 * shift moves the lattice right, which advances the position by the same
 * share of a stride.
 */
export function carouselPosition(geometry: CarouselGeometry, scrollOffset: number): number {
  if (!geometry.morphing || geometry.lattice.stride <= 0)
    return 0
  const shift = geometry.shiftEnd * carouselShiftProgress(geometry, scrollOffset)
  return (scrollOffset + shift - geometry.initialOffset) / geometry.lattice.stride
    + geometry.focalIndex
}

/**
 * The Scroll's viewport width: the inner width for the clipped (contained)
 * layouts, the container for the free-scrolling ones (whose padding is
 * content).
 */
export function carouselViewportWidth(geometry: CarouselGeometry): number {
  return geometry.snapping ? geometry.innerWidth : geometry.containerWidth
}

/**
 * The visible frame of one item at a scroll offset (the AndroidX keyline
 * interpolation): its visible width and its center ride the lattice, so an
 * item shrinks/grows while it moves between keylines (guidelines.md: "items
 * automatically change size and snap into place"). `left` is in CONTENT
 * space (what the Scroll's own coordinates see) in every layout — the
 * viewport position is `left - scrollOffset`.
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
  const stride = geometry.lattice.stride
  const first = Math.ceil(index - carouselPosition(geometry, 0)) + 1
  const last = Math.floor(index - carouselPosition(geometry, geometry.maxScrollOffset)) - 1
  const inputRange: number[] = []
  const outputRange: number[] = []
  for (let slot = first; slot >= last; slot--) {
    // The offset where the item's slot is `slot`: the plain crossing until
    // the end shift starts, then the shifted (halved) one.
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

/**
 * The `fading` extension's alpha for one item at a scroll offset: read from
 * the item's VISIBLE frame in the Scroll's viewport (the morphing frame
 * leaves later than its unmasked slot does). 1 while the item is comfortably
 * visible, falling to 0 as it leaves.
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
  /** `hover.stateLayer.opacity` — the overlay painted above item content. */
  hoverOpacity: number
  /** `container.color` blended with focus.stateLayer.{color,opacity}. */
  focusLayer: string
  /** `focus.stateLayer.opacity` — the overlay painted above item content. */
  focusOpacity: number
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
   * The native focus-indicator ring (`focus.indicator.*`). Thickness and
   * offset fall back to the hub's 3dp / 2dp while the sys rows are null.
   */
  focusRing: ViewStyle
}

/**
 * specs.md Focus indicator, used while `md.sys.state.focusIndicator` publishes
 * no thickness or outer offset. A theme that assigns the component rows wins.
 */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = 2

/**
 * The hub's `focus.indicator.*` ring as an nsh OUTLINE (the native channel
 * for a line outside the border — the Switch/SegmentedButton precedent). The
 * pinned snapshots publish no numeric thickness/offset, so a null sys read
 * falls back to the hub's resolved 3dp thickness and 2dp outer offset; a
 * theme that assigns the rows gets that ring instead.
 */
export function carouselFocusIndicator(
  tokens: ComponentTokenTree<CarouselTokenContract>,
): ViewStyle {
  return {
    outlineWidth: tokens.focus.indicator.thickness() ?? FOCUS_RING_THICKNESS,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: tokens.focus.indicator.outline.offset() ?? FOCUS_RING_OFFSET,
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
    hoverOpacity: tokens.hover.stateLayer.opacity(),
    focusLayer: blend(item, focusContent, tokens.focus.stateLayer.opacity()),
    focusOpacity: tokens.focus.stateLayer.opacity(),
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
  /**
   * Reports the item that holds the keyboard focus (`undefined` when focus
   * leaves the item row). Useful to coordinate surrounding controls; the
   * selected/focal item stays separately reported by `onIndexChange`.
   */
  onItemFocus?: (index: number | undefined) => void
  /**
   * Optional header content (a title row). With `showAll`, the show-all
   * action renders as a trailing arrow IconButton in this row; without a
   * header, the existing text button below the carousel is kept. When both
   * are supplied, the header arrow wins and the text button is omitted
   * (accessibility.md §Requirements on scrolling pages).
   */
  header?: JSX.Element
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
  nodeRef?: (node: ViewRef) => void
  onFocus?: () => void
  onBlur?: () => void
  testID?: string
}) {
  const ripple = createRipple()
  const isSelected = () => props.selected() === props.index
  // Hover and keyboard focus paint their state layer ABOVE the item content.
  // The container blend sits under an opaque media fill, so it never reads.
  const hovered = signal(false)
  const focused = signal(false)
  return (
    <View
      ref={node => props.nodeRef?.(node)}
      testID={props.testID}
      role="button"
      focusable={!props.disabled}
      accessibilityLabel={props.label}
      onMouseEnter={() => hovered.set(true)}
      onMouseLeave={() => hovered.set(false)}
      onFocus={() => {
        focused.set(true)
        props.onFocus?.()
      }}
      onBlur={() => {
        focused.set(false)
        props.onBlur?.()
      }}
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
        // The ring is an outline on this view. Clipping lives on the inner
        // frame so a 2dp outer offset is not cut off by the item's own mask.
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
        boxShadow: props.colors.hoverShadow,
        ...(props.outlined
          ? { outlineColor: props.colors.outlineHover }
          : {}),
      }}
      focusStyle={{
        boxShadow: props.colors.focusShadow,
        ...(props.outlined
          ? { outlineColor: props.colors.outlineFocus }
          : {}),
      }}
      // The focus INDICATOR is the accessibility ring (3dp secondary, 2dp
      // outside) — the KEYBOARD cue, so it wins the shared outline channel on
      // `focus-visible:` only.
      focusVisibleStyle={props.colors.focusRing}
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
      <View
        style={{
          width: '100%',
          height: '100%',
          borderRadius: props.colors.corner,
          overflow: 'hidden',
          backgroundColor: props.disabled
            ? props.colors.disabledContainer
            : props.colors.item,
        }}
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
        {/* specs.md state layer, above the media so an opaque fill cannot
            hide it. Focus wins over hover. */}
        <If when={!props.disabled && (focused() || hovered())}>
          <View
            style={{
              pointerEvents: 'none',
              position: 'absolute',
              left: 0,
              top: 0,
              width: '100%',
              height: '100%',
              backgroundColor: withAlpha(
                focused()
                  ? props.colors.focusContent
                  : props.colors.hoverContent,
                focused()
                  ? props.colors.focusOpacity
                  : props.colors.hoverOpacity,
              ),
            }}
          />
        </If>
        {/* The ink sits above the content (a carousel item is a visual, so its
            ripple reads across the whole item — accessibility.md). */}
        {IS_ANDROID
          ? null
          : ripple.ink(props.colors.pressedBase)}
      </View>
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
  // Keyboard focus inside the item row: the family owns the Left/Right
  // movement (the page says Tab also walks the items, so the carousel is
  // never one Tab stop). Up/Down stay unbound — they leave the carousel.
  const focusInside = signal(false)
  /**
   * The snap offset an arrow key must land on. Focusing the next item asks
   * the host to scroll that item into view; on the web, mandatory snap then
   * pulls a neighbor that is already mostly visible back to offset 0, so the
   * selection changes and the large card does not. The pin wins until that
   * focus scroll has had a chance to settle.
   */
  let keyboardPin: { index: number } | undefined
  let keyboardPinTimer: ReturnType<typeof setTimeout> | undefined
  const focusedIndex = signal<number | undefined>(undefined)
  const itemNodes: Array<ViewRef | undefined> = []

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
   * The contained layouts clip at the content padding: specs.md says only the
   * uncontained layout's items bleed over it while scrolling, and
   * guidelines.md requires every item to be fully visible on-screen (so the
   * off-arrangement filler must not peek out of the trailing padding at rest).
   */
  const clippedAtPadding = () => geometry().snapping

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
    const viewport = carouselViewportWidth(current)
    const distance = width * carouselMaskIntensity(width, itemHeight())
    if (distance <= 0 || width >= viewport)
      return undefined
    const enter = start - (viewport - width)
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
    return carouselItemAlpha(current, index, scrollPosition())
  }

  // Follow the selection for callers that display it (e.g. a caption).
  effect(() => {
    const index = selectedIndex()
    props.onIndexChange?.(index)
  })

  const moveTo = (index: number, animated: boolean) => {
    const next = geometry()
    // `itemSnapOffsets` is resolved for every layout (the free-scrolling
    // rows use their center crossing); pressing or arrowing to an item also
    // brings it into view there.
    const target = next.itemSnapOffsets[index]
    if (target === undefined)
      return
    scroller?.scrollTo({ x: target, animated })
  }

  const armKeyboardPin = (index: number) => {
    keyboardPin = { index }
    if (keyboardPinTimer !== undefined)
      clearTimeout(keyboardPinTimer)
    keyboardPinTimer = setTimeout(() => {
      if (keyboardPin?.index === index)
        keyboardPin = undefined
      keyboardPinTimer = undefined
    }, 200)
  }

  const itemDisabled = (index: number) =>
    props.disabledItems?.(props.items[index]!, index) === true

  const moveFocus = (delta: -1 | 1) => {
    const base = focusedIndex() ?? selectedIndex()
    let next = base + delta
    while (next >= 0 && next < props.items.length && itemDisabled(next))
      next += delta
    if (next < 0 || next >= props.items.length)
      return
    focusedIndex.set(next)
    selectedIndex.set(next)
    armKeyboardPin(next)
    // Instant, not eased: a smooth scroll is cancelled by the focus()
    // scroll-into-view below before scrollLeft ever leaves 0.
    moveTo(next, false)
    // The selected state re-renders the row; focus the node after that flush
    // so the frame that receives focus is the one still mounted, then re-pin
    // in case that focus scrolled the row off the snap.
    setTimeout(() => {
      itemNodes[next]?.focus()
      moveTo(next, false)
    }, 0)
  }

  // Only while an item owns the keyboard focus: arrows must not steal the key
  // from the rest of the page. Up/Down are deliberately absent (the page:
  // "Use the up and down arrow keys to leave the carousel").
  effect(() => {
    if (!focusInside())
      return
    const unbind = keymap.bind({
      left: () => moveFocus(-1),
      right: () => moveFocus(1),
    }, { repeat: true })
    cleanup(unbind)
  })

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
    const pin = keyboardPin
    if (pin !== undefined) {
      const target = current.itemSnapOffsets[pin.index]
      if (target !== undefined && Math.abs(target - event.offset.x) > 0.5) {
        scroller?.scrollTo({ x: target, animated: false })
        return
      }
    }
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
    const pin = keyboardPin
    if (pin !== undefined) {
      const target = current.itemSnapOffsets[pin.index]
      // The focus scroll's detour. Keep the morph on the snap until the pin
      // puts the offset back; don't let the detour change the focal item.
      if (target !== undefined && Math.abs(offset - target) > 0.5)
        return
    }
    // The morphing widths and the fading alpha read the offset per frame.
    if (current.morphing || fading())
      scrollPosition.set(offset)
    if (pin !== undefined)
      return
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
    keyboardPin = undefined
    if (keyboardPinTimer !== undefined) {
      clearTimeout(keyboardPinTimer)
      keyboardPinTimer = undefined
    }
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
      {props.header != null
        ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                columnGap: 8,
                paddingLeft: geometry().leadingPadding,
                paddingRight: geometry().trailingPadding,
              }}
            >
              <View style={{ flex: 1 }}>{props.header}</View>
              {props.showAll != null
                ? (
                    <IconButton
                      variant="standard"
                      icon="arrow-forward"
                      accessibilityLabel={props.showAll.label}
                      onPress={() => {
                        scroller?.scrollTo({
                          x: geometry().maxScrollOffset,
                          animated: !reduced(),
                        })
                        props.showAll?.onPress()
                      }}
                      testID={props.testID != null
                        ? `${props.testID}-show-all-arrow`
                        : undefined}
                    />
                  )
                : null}
            </View>
          )
        : null}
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
          {/* The contained layouts clip at the content padding (specs.md:
              only the uncontained layout "bleed[s] over the padding on each
              side when scrolling"), so the off-arrangement filler never
              shows at rest and no item renders inside the 16dp inset —
              guidelines.md: "Carousel items must be fully visible on-screen
              (except for the uncontained layout)". */}
          <View
            style={{
              width: '100%',
              height: '100%',
              paddingLeft: clippedAtPadding()
                ? geometry().leadingPadding
                : 0,
              paddingRight: clippedAtPadding()
                ? geometry().trailingPadding
                : 0,
            }}
          >
            <Scroll
              testID={props.testID != null
                ? `${props.testID}-scroll`
                : undefined}
              // accessibility.md §Labeling elements: "The carousel container
              // has the **container** role" and its label reads the item
              // count. nsh has no carousel/container role (the
              // AccessibilityRole union in props.rs, and AndroidX's
              // `Role.Carousel` has no counterpart), and `group` is the
              // container role that both NAMES the carousel and keeps its
              // items reachable — a labelled non-container role is ONE
              // accessibility element on iOS (`native_view.rs`
              // `a11y_element`/`is_container`), which would swallow every
              // item. The items stay the Tab stops the page asks for ("Tab to
              // place initial focus on the first carousel item").
              role="group"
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
                  // The row is as wide as the pager content (slot stride x
                  // items) plus the end-shift room, so the last item can be
                  // pinned to the trailing focal keyline.
                  width: geometry().contentWidth,
                  paddingLeft: clippedAtPadding()
                    ? 0
                    : geometry().leadingPadding,
                  paddingRight: clippedAtPadding()
                    ? 0
                    : geometry().trailingPadding,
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
                      nodeRef={(node) => {
                        itemNodes[index] = node
                      }}
                      onFocus={() => {
                        focusInside.set(true)
                        focusedIndex.set(index)
                        props.onItemFocus?.(index)
                      }}
                      onBlur={() => {
                        focusInside.set(false)
                        props.onItemFocus?.(undefined)
                      }}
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
          </View>
        </If>
      </View>
      <If when={props.showAll != null && props.header == null}>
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
