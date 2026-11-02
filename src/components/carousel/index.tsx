/**
 * MD3 Carousel for nsh — the public API plus a faithful port of the
 * AndroidX Material3 keyline geometry (L1 ./token-data.ts + sys.json
 * → L2 ../../foundation/theme.ts → this renderer; ../button/index.tsx is the reference
 * implementation this follows).
 *
 * ── Sources ───────────────────────────────────────────────────────────
 * Requirements: the hub's components/carousel/{overview,specs,guidelines,
 * accessibility}.md snapshot (2026-05-18) — the six layouts, the measurement
 * tables (16dp leading/trailing, 8dp between items, 28dp item corner, small
 * items 40–56dp, dynamic large/medium widths, uncontained bleeds to the
 * container edges, multi-aspect only leading padding, snap vs default
 * scrolling, and the Show all requirement on vertically-scrolling pages).
 * Implementation: androidx-material3 carousel/ at the pinned commit
 * fee45fa42fcd938da8c54fc9252e6a5af6709746 — `Keylines.kt`
 * (multiBrowseKeylineList, uncontainedKeylineList, heroKeylineList,
 * createLeftAligned/CenterAlignedKeylineList, calculateMediumChildSize),
 * `KeylineList.kt` (the pivot math that turns keyline sizes into offsets /
 * unadjusted offsets / cutoffs), `Arrangement.kt` (the
 * findLowestCostArrangement heuristic) and `CarouselParallaxScrollEffect.kt`
 * (getMaskIntensity + calculateItemInfo). Every numeric constant lives in
 * ./token-data.ts with its row cited; the port lives below.
 *
 * ── What is geometry-real and what is approximated ────────────────────
 * REAL: the keyline providers and the arrangement search are ported
 * line-for-line (pure exports, pinned by ./carousel.test.tsx with
 * hand-computed arrangements); the resolved per-item widths, starts, snap
 * offsets and the content width are the official measurements for the
 * measured container width (the component measures itself through
 * `onLayout`, so rotation / adaptive surfaces re-resolve); items are real
 * pressable Views at corner 28 on the surface container, with the native
 * ripple / state layers; the horizontal scroll is a real native Scroll with
 * `snapToOffsets` on the keyline-derived offsets (the official snap
 * layouts), `disableIntervalMomentum` for hero (one item per fling,
 * CarouselDefaults.singleAdvanceFlingBehavior); the Scroll's offset is bound
 * to an AnimatedValue that feeds the official multi-aspect parallax
 * (`ctx.parallax`, a native translateX) and the fade-out alpha of the
 * library's `fading` extension.
 *
 * APPROXIMATED / NOT VERIFIABLE HEADLESSLY (recorded, not hidden):
 * 1. SIZE MORPHING. AndroidX lays every Pager page out at the focal size and
 *    masks/clips it to an interpolated keyline every frame, so an item grows
 *    and shrinks as it travels. nsh's native Scroll offers no per-item mask
 *    rect and no per-frame width binding (only opacity/color/transform are
 *    animatable — `.nsh/types/nsh/types.d.ts`, animation.md "What can be
 *    bound"), so this component keeps the official keyline WIDTHS and
 *    reassigns them around the selected item when a scroll settles: at every
 *    rest position the arrangement is an official one (focal item large, the
 *    provider's trailing sequence beside it), but the growth happens on the
 *    snap instead of continuously. The pure `resolveCarouselGeometry`
 *    exposes the exact widths so tests pin the geometry independently of the
 *    animation.
 * 2. PARALLAX PIXELS. The value and its binding are official and native, but
 *    a headless test reads text only — the rendered translation is visual
 *    evidence; the pure
 *    `carouselParallax` math is pinned instead.
 * 3. SNAP. `snapToOffsets` is passed natively on the real platforms; the
 *    headless engine's scroll view does not apply it (probed: a drag that
 *    ends between offsets stays there), so tests assert the offsets and the
 *    selection derived from the settled offset, not the engine's glide.
 * 4. `fading` is NOT a hub layout (the hub has six layouts and none fades) —
 *    it is a labelled library extension: the official multi-browse keylines
 *    plus a scroll-linked opacity as items leave the viewport.
 * 5. REDUCED MOTION is implemented (accessibility.md): `reduceMotion()` flattens
 *    every keyline-sized item to the focal size, so nothing expands while
 *    scrolling, and removes the parallax/fading bindings. Pinned by the pure
 *    resolver and the reduced-motion fixture test.
 *
 * ── Reactivity ────────────────────────────────────────────────────────
 * Component bodies run once. The measured width, the selected index and the
 * scroll offset are signals/animated values created here; every component-token
 * read lives in a JSX expression or in `carouselColors(tokens)`, which the JSX
 * calls with the tree bound in the body.
 */

import type { AnimatedNode, Bounds, JSX, ViewStyle, YNode } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/component-tokens'

import type { ElevationRow } from '../../foundation/material-theme'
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
import { useCompTokens } from '../../foundation/component-tokens'
import { createRipple } from '../../foundation/ripple'
import { blend, cornerRadius, withAlpha } from '../../foundation/theme'
import { Button } from '../button'

// Design-data view + the ported keyline geometry live in ./keyline (pure,
// pinned against the AndroidX fixtures); re-exported for one public surface.
import {
  CAROUSEL_DEFAULTS,
  clamp,
  fullScreenKeylineList,
  heroKeylineList,
  lerp,
  modulo,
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

export interface CarouselGeometryOptions {
  layout: CarouselLayout
  alignment?: CarouselAlignment
  /** The measured container width in points (0 before the first layout). */
  containerWidth: number
  itemCount: number
  /** The item/cross-axis height (needed for multi-aspect widths). */
  itemHeight?: number
  /** The item currently at the focal keyline (drives the width rotation). */
  selectedIndex?: number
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

export interface CarouselGeometry {
  layout: CarouselLayout
  alignment: CarouselAlignment
  containerWidth: number
  /** `containerWidth` minus the leading/trailing content padding. */
  innerWidth: number
  leadingPadding: number
  trailingPadding: number
  itemSpacing: number
  itemWidths: number[]
  itemStarts: number[]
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
  /** The raw (unrotated) provider keylines, for inspection and tests. */
  keylines: CarouselKeyline[]
  contentWidth: number
  maxScrollOffset: number
  /** The layout uses snap scrolling (guidelines.md). */
  snapping: boolean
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
  }
}

/**
 * Resolves the official geometry for one measured container: paddings, the
 * provider's keyline arrangement, the per-item widths (the focal sequence
 * rotated around the selected item — see the header's size-morph note), the
 * item starts, the snap offsets and the content width.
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
  const requestedSelected = options.selectedIndex

  let keylines: CarouselKeyline[] = []
  let widths: number[] = []
  let focalIndex = 0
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
  else if (layout === 'full-screen') {
    const itemSize = Math.max(1, Math.round(innerWidth))
    keylines = fullScreenKeylineList({ carouselMainAxisSize: innerWidth, itemSpacing })
    widths = Array.from<number>({ length: itemCount }).fill(itemSize)
    focalSize = itemSize
  }
  else {
    keylines
      = layout === 'hero'
        ? heroKeylineList({
            carouselMainAxisSize: innerWidth,
            preferredItemSize: options.preferredItemWidth,
            itemSpacing,
            itemCount,
            isCentered: alignment === 'center',
            minSmallItemSize: minSmall,
            maxSmallItemSize: maxSmall,
          })
        : multiBrowseKeylineList({
            carouselMainAxisSize: innerWidth,
            preferredItemSize:
              options.preferredItemWidth
              ?? Math.round(innerWidth * CAROUSEL_DEFAULTS.preferredLargeRatio),
            itemSpacing,
            itemCount,
            minSmallItemSize: minSmall,
            maxSmallItemSize: maxSmall,
          })
    const nonAnchor = keylines.filter(keyline => !keyline.isAnchor)
    if (nonAnchor.length === 0)
      return empty
    const firstFocal = nonAnchor.findIndex(keyline => keyline.isFocal)
    focalIndex = firstFocal < 0
      ? 0
      : firstFocal
    // With no explicit selection, default to the provider's first focal item
    // (a centered hero therefore starts with its large item at the focal
    // keyline rather than item 0).
    const selectedIndex = clamp(
      Math.trunc(requestedSelected ?? focalIndex),
      0,
      itemCount - 1,
    )
    // The provider's trailing sequence after the focal item (the focal item
    // first): the focal is large, its neighbours follow the arrangement.
    const sequence = [
      nonAnchor[focalIndex].size,
      ...nonAnchor.slice(focalIndex + 1).map(keyline => keyline.size),
    ].map(size => Math.max(1, Math.round(size)))
    focalSize = sequence[0]
    if (options.reducedMotion === true) {
      // accessibility.md reduced motion: "carousel items should no longer
      // expand as they come into view. All items are the same size." The
      // uniform row keeps the focal (large) size and starts at item 0.
      widths = Array.from<number>({ length: itemCount }).fill(focalSize)
      focalIndex = 0
    }
    else if (itemCount < sequence.length) {
      widths = sequence.slice(0, itemCount)
    }
    else {
      widths = Array.from<number>({ length: itemCount }).fill(0)
      for (let index = 0; index < itemCount; index++) {
        widths[index] = sequence[modulo(index - selectedIndex, sequence.length)]
      }
    }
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
    focalIndex,
    focalSize,
    keylines,
    contentWidth,
    maxScrollOffset,
    snapping,
  }
}

/** The resolved item widths for a container (the pure width oracle tests pin). */
export function carouselItemWidths(options: CarouselGeometryOptions): number[] {
  return resolveCarouselGeometry(options).itemWidths
}

/** The item whose center is nearest the focal reference at `scrollOffset`. */
export function carouselSelectedIndex(geometry: CarouselGeometry, scrollOffset: number): number {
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
 * than the one painted. Exported for probe-based tests (the headless API reads
 * text spans only).
 */
export function carouselColors(tokens: ComponentTokenTree<CarouselTokenContract>): CarouselColors {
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
    corner: cornerRadius(tokens.container.shape(), 0),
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
  /** The item's resolved main-axis size (the official keyline width). */
  width: number
  height: number
  /** This item is the one at the focal keyline. */
  selected: boolean
  /** The keyline size the item occupies in the arrangement. */
  keylineSize: number
  /**
   * The official per-item parallax translation (translateX, points),
   * normally applied to media that is allowed to move inside the item.
   */
  parallax?: AnimatedNode
  /** Scroll-linked opacity for the `fading` layout (1 → 0 as it leaves). */
  alpha?: AnimatedNode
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
  /** The item at the focal keyline changed (scroll settle or press). */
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
  height: number
  selected: () => number
  colors: CarouselColors
  /** The with-outline variant is on for this item. */
  outlined: boolean
  /** The disabled state is on for this item. */
  disabled: boolean
  parallax?: AnimatedNode
  alpha?: AnimatedNode
  renderItem: (item: unknown, ctx: CarouselItemContext) => JSX.Element
  onPress: () => void
  testID?: string
}) {
  const ripple = createRipple()
  const isSelected = () => props.selected() === props.index
  const opacity = () => (props.alpha === undefined
    ? undefined
    : props.alpha)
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
      onHoverMove={ripple.touchProps.onHoverMove}
      onHoverOut={ripple.touchProps.onHoverOut}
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
        opacity: opacity(),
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
 * MD3 Carousel: a native horizontal Scroll over pressable item frames whose
 * widths, padding, spacing and snap offsets are the official keyline
 * geometry for the measured container (see the header for the ported
 * providers and the recorded approximations).
 */
export function Carousel<T = unknown>(props: CarouselProps<T>) {
  /**
   * The Carousel's own component tokens (md.comp.carouselItem.*), bound to
   * the nearest theme in the body (a context lookup happens once).
   */
  const tokens = useCompTokens<CarouselTokenContract>(CAROUSEL_TOKEN_NAME, CAROUSEL_TOKENS)
  /** The measured container width (0 before the first layout). */
  const measuredWidth = signal(0)
  /** The item at the focal keyline. */
  const selectedIndex = signal(0)
  /**
   * The native scroll offset, bound to the Scroll and read by the
   * scroll-linked effects.
   */
  const scrollOffset = createAnimatedValue(0)
  let scroller: YNode | undefined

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
      selectedIndex: selectedIndex(),
      itemSpacing: props.itemSpacing,
      preferredItemWidth: props.preferredItemWidth,
      itemWidth: props.itemWidth,
      minSmallItemWidth: props.minSmallItemWidth,
      maxSmallItemWidth: props.maxSmallItemWidth,
      aspectRatios: props.items.map(item => carouselItemAspectRatio(item) ?? 1),
      reducedMotion: reduced(),
    }),
  )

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
    const focal = geometry().focalIndex
    selectedIndex.set(focal)
    moveTo(focal, false)
  })

  const measure = (bounds: Bounds) => {
    const width = Math.round(bounds.size.width)
    const firstMeasurement = measuredWidth() === 0
    if (width === measuredWidth())
      return
    measuredWidth.set(width)
    // Only the FIRST measurement picks the initial focal item (a centered
    // hero starts with its large item at the focal keyline, not item 0).
    // Resizes keep the user's selection and just re-resolve the widths.
    if (!firstMeasurement)
      return
    const initial = geometry().focalIndex
    if (initial !== selectedIndex())
      selectedIndex.set(initial)
    moveTo(initial, false)
  }

  const settle = (event: { x: number }) => {
    const current = geometry()
    const next = carouselSelectedIndex(current, event.x)
    if (next === selectedIndex())
      return
    selectedIndex.set(next)
    // The width rotation moves the arrangement: put the Scroll back on the
    // new focal item's keyline offset (the real platforms also snap there).
    const updated = geometry()
    const target = updated.itemSnapOffsets[next]
    if (updated.snapping && target !== undefined && Math.abs(target - event.x) > 0.5) {
      scroller?.scrollTo({ x: target, animated: true })
    }
  }

  const trackFreeScroll = (offset: number) => {
    const current = geometry()
    if (current.snapping)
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
    if (index !== selectedIndex()) {
      selectedIndex.set(index)
      moveTo(index, true)
    }
    props.onItemPress?.(item, index)
  }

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

  const alphaNode = (current: CarouselGeometry, index: number): AnimatedNode | undefined => {
    if (!fading() || reduced())
      return undefined
    const width = current.itemWidths[index]
    const start = current.itemStarts[index]
    if (width === undefined || start === undefined || width <= 0 || current.containerWidth <= 0) {
      return undefined
    }
    const half = width / 2
    return scrollOffset.interpolate({
      inputRange: [
        start - current.containerWidth,
        start + half - current.containerWidth,
        start + width - half,
        start + width,
      ],
      outputRange: [0, 1, 1, 0],
    })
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
            onScroll={event => trackFreeScroll(event.offset.x)}
            onScrollEnd={settle}
            ref={(node: YNode) => {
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
                const width = current.itemWidths[index] ?? 0
                const colors = carouselColors(tokens)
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
                    height={itemHeight()}
                    selected={() => selectedIndex()}
                    colors={colors}
                    outlined={outlined}
                    disabled={disabled}
                    parallax={parallaxNode(current, index)}
                    alpha={alphaNode(current, index)}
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
