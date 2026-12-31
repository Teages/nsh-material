/**
 * The Carousel's reactive read model: the signals a scroll, a key or a press writes and the reads over
 * props and tokens they combine with. Every member is a closure over the SAME props object — the body runs
 * once, so a style expression is where a read becomes a dependency; placement stays in `./layout` and
 * `./frame`.
 *
 * References:
 * - .agents/skills/material-design/references/components/carousel/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/carousel/
 *   {Carousel,Keylines,KeylineList,Arrangement,CarouselParallaxScrollEffect}.kt
 */

import type { AnimatedNode, Bounds, Point, ScrollRef, ViewRef } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { CarouselColors } from './colors'
import type { CarouselGeometry } from './geometry-model'
import type { CarouselTokenContract } from './tokens'
import type { CarouselOrientation, CarouselProps } from './types'

import { announce, computed, createAnimatedValue, effect, linkedSignal, reduceMotion, signal, untracked } from 'nsh'
import { shadowBleed, shadowBleedGrid } from '../../foundation/style'
import { carouselColors } from './colors'
import { carouselItemAlpha, carouselParallaxNode } from './effects'
import {
  carouselCenterTranslate,
  carouselFrameAt,
  carouselSelectedIndex,
  carouselViewportWidth,
} from './frame'
import { carouselItemAspectRatio, resolveCarouselGeometry } from './geometry'
import { resolveCarouselOrientation } from './geometry-model'
import { CAROUSEL_DEFAULTS } from './keyline-arrangement'
import { bindCarouselKeys } from './keys'

export function createCarouselModel<T = unknown>(
  props: CarouselProps<T>,
  tokens: ComponentTokenTree<CarouselTokenContract>,
  md: BaseTheme,
) {
  // nsh looks a context up once: the caller binds `tokens`/`md` in the component body, so the model takes
  // them as arguments rather than looking anything up itself.
  /** The measured container width (0 before the first layout). */
  const measuredWidth = signal(0)
  /** The measured container height (vertical main axis; 0 before the first layout). */
  const measuredHeight = signal(0)
  /** The native scroll offset, bound to the Scroll and read by the scroll-linked effects. */
  const scrollOffset = createAnimatedValue(0)
  /** The Scroll's host: written by the render layer's `ref` and read by every scroll call below. */
  const scrollHost: { node: ScrollRef | undefined } = { node: undefined }
  // The family owns the scroll-axis arrows inside the item row (Tab also walks the items); the
  // perpendicular arrows leave the carousel.
  const focusInside = signal(false)
  /**
   * NOTE: on the web, mandatory snap pulls a mostly-visible neighbour back to offset 0 after a focus
   * scroll, which would change the selection. The pin holds until that scroll settles.
   */
  let keyboardPin: { index: number } | undefined
  let keyboardPinTimer: ReturnType<typeof setTimeout> | undefined
  const focusedIndex = signal<number | undefined>(undefined)
  const itemNodes: Array<ViewRef | undefined> = []

  const itemHeight = () => props.itemHeight ?? CAROUSEL_DEFAULTS.itemHeight
  const layout = () => props.layout
  const orientation = (): CarouselOrientation =>
    resolveCarouselOrientation(layout(), props.orientation)
  const vertical = () => orientation() === 'vertical'
  const fading = () => props.fading === true || props.layout === 'fading'
  const reduced = () => reduceMotion()

  /**
   * The viewport's cross-axis room for the item shadow's penumbra: the largest bleed across the item's
   * rest and interaction elevations, rounded up to the 4dp grid. Reactive to token overrides.
   */
  const verticalPadding = () => {
    const bleed = [
      tokens.container.elevation(),
      tokens.hover.container.elevation(),
      tokens.focus.container.elevation(),
      tokens.pressed.container.elevation(),
    ].reduce((max, row) => {
      const reach = shadowBleed(row.boxShadow)
      return Math.max(max, reach.top, reach.bottom)
    }, 0)
    return shadowBleedGrid(bleed)
  }
  /** The item row's cross-axis padding: shadow room horizontally, 0 for an edge-to-edge vertical full-screen. */
  const crossPadding = () => {
    if (!vertical())
      return verticalPadding()
    return layout() === 'full-screen'
      ? 0
      : verticalPadding()
  }

  const geometry = computed<CarouselGeometry>(() =>
    resolveCarouselGeometry({
      layout: layout(),
      orientation: orientation(),
      alignment: props.alignment,
      containerWidth: measuredWidth(),
      containerHeight: measuredHeight(),
      crossPadding: crossPadding(),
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
  /** The arrangement config a layout/alignment change re-anchors the selection on. */
  const configKey = computed(() =>
    `${layout()}:${orientation()}:${props.alignment ?? 'start'}:${itemHeight()}:${
      props.itemWidth ?? ''
    }:${props.preferredItemWidth ?? ''}`,
  )
  /** The item at the focal keyline; a config change re-anchors it on the new arrangement's focal item. */
  const selectedIndex = linkedSignal<number>(() => {
    configKey()
    return untracked(() => geometry().focalIndex)
  })
  /** The engine-side offset the morphing widths follow every frame (only the width re-lays out). */
  const scrollPosition = linkedSignal<number>(() => {
    configKey()
    return untracked(() => geometry().initialOffset)
  })

  /**
   * NOTE: the contained layouts clip at the content padding — only the uncontained layout's items bleed
   * over it (specs.md), so the off-arrangement filler never peeks out at rest (guidelines.md).
   */
  const clippedAtPadding = () => geometry().snapping

  const parallaxNode = (current: CarouselGeometry, index: number): AnimatedNode | undefined => {
    if (reduced())
      return undefined
    return carouselParallaxNode({
      geometry: current,
      index,
      itemHeight: itemHeight(),
      viewportWidth: carouselViewportWidth(current),
      scrollOffset,
    })
  }

  // One native centre translation and parallax node per item: rebuilt on a geometry change, not per frame.
  const translates = computed<Array<AnimatedNode | undefined>>(() =>
    props.items.map((_, index) => carouselCenterTranslate(geometry(), index, scrollOffset)),
  )
  const parallaxes = computed<Array<AnimatedNode | undefined>>(() =>
    props.items.map((_, index) => parallaxNode(geometry(), index)),
  )

  /** The item's visible main-axis size now: the interpolated keyline size when morphing, its fixed size otherwise. */
  const frameWidth = (current: CarouselGeometry, index: number): number => {
    if (!current.morphing)
      return current.itemWidths[index] ?? 0
    return Math.max(
      1,
      Math.round(carouselFrameAt(current, index, scrollPosition()).width),
    )
  }

  /** The `fading` alpha now, read from the item's VISIBLE frame (the morphing frame leaves later). */
  const alphaAt = (current: CarouselGeometry, index: number): number | undefined => {
    if (!fading() || reduced())
      return undefined
    return carouselItemAlpha(current, index, scrollPosition())
  }

  /** One item's accessible name, shared by its label and the vertical pager announcement. */
  const itemLabel = (index: number): string => {
    const item = props.items[index]
    const name = item === undefined
      ? `Item ${index + 1}`
      : (props.itemLabel?.(item, index) ?? `Item ${index + 1}`)
    return `${name}, ${index + 1} of ${props.items.length}`
  }

  // Follow the selection for callers that display it (e.g. a caption). Writing through
  // `setSelectedIndex` reports synchronously before any following callback (such as `onItemPress`)
  // even when nsh batches effects until an event handler returns; the effect handles initial mount.
  let lastReportedIndex: number | undefined
  const reportIndex = (index: number) => {
    if (index === lastReportedIndex)
      return
    lastReportedIndex = index
    props.onIndexChange?.(index)
  }
  const setSelectedIndex = (index: number) => {
    selectedIndex.set(index)
    reportIndex(index)
  }
  effect(() => {
    const index = selectedIndex()
    // The caller's callback may write its own signals; keep that imperative report out of the
    // effect's tracked write context.
    untracked(() => reportIndex(index))
  })

  // Vertical carousels (the full-screen feed) announce the item a scroll or an Up/Down key moves
  // to; the item buttons themselves carry the position label once focused.
  let lastAnnouncedIndex = selectedIndex()
  effect(() => {
    const index = selectedIndex()
    if (index === lastAnnouncedIndex)
      return
    lastAnnouncedIndex = index
    if (!vertical() || props.items[index] === undefined)
      return
    announce(itemLabel(index))
  })

  const scrollToOffset = (offset: number, animated: boolean) => {
    if (vertical())
      scrollHost.node?.scrollTo({ y: offset, animated })
    else
      scrollHost.node?.scrollTo({ x: offset, animated })
  }

  const moveTo = (index: number, animated: boolean) => {
    const next = geometry()
    // `itemSnapOffsets` exists for every layout (free-scrolling rows use their centre crossing).
    const target = next.itemSnapOffsets[index]
    if (target === undefined)
      return
    scrollToOffset(target, animated)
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

  /** The Scroll's snap points without the disabled items: native arrow stepping skips them. */
  const scrollSnapOffsets = () => {
    const current = geometry()
    if (!current.snapping)
      return []
    const offsets = current.itemSnapOffsets
      .filter((_, index) => !itemDisabled(index))
      .slice()
      .sort((a, b) => a - b)
    const unique: number[] = []
    for (const offset of offsets) {
      if (unique[unique.length - 1] !== offset)
        unique.push(offset)
    }
    return unique
  }

  /** Keeps a disabled item from becoming the selection (a native snap or resize may cross it). */
  const selectableIndex = (candidate: number): number => {
    if (!itemDisabled(candidate))
      return candidate
    const current = selectedIndex()
    if (!itemDisabled(current))
      return current
    for (let distance = 1; distance < props.items.length; distance++) {
      const after = candidate + distance
      if (after < props.items.length && !itemDisabled(after))
        return after
      const before = candidate - distance
      if (before >= 0 && !itemDisabled(before))
        return before
    }
    return candidate
  }

  const moveFocus = (delta: -1 | 1) => {
    const base = focusedIndex() ?? selectedIndex()
    let next = base + delta
    while (next >= 0 && next < props.items.length && itemDisabled(next))
      next += delta
    if (next < 0 || next >= props.items.length)
      return
    focusedIndex.set(next)
    setSelectedIndex(next)
    armKeyboardPin(next)
    // Instant, not eased: the focus() scroll-into-view below cancels a smooth scroll before it moves.
    moveTo(next, false)
    // Focus after the selection's re-render so the focused frame is the mounted one, then re-pin.
    setTimeout(() => {
      itemNodes[next]?.focus()
      moveTo(next, false)
    }, 0)
  }

  bindCarouselKeys({ focusInside, moveFocus, orientation })

  // A layout/geometry change starts the new arrangement on its focal item (a centred hero lands its
  // large item in the middle, not on whatever was selected before). The selection and scroll position
  // reset through the linked signals above; the effect only asks the native scroll host to follow.
  let lastConfig = ''
  effect(() => {
    const config = configKey()
    if (config === lastConfig)
      return
    lastConfig = config
    if ((vertical()
      ? measuredHeight()
      : measuredWidth()) === 0) {
      return
    }
    const next = geometry()
    scrollToOffset(next.initialOffset, false)
  })

  const measure = ({ bounds }: { bounds: Bounds }) => {
    const width = Math.round(bounds.size.width)
    const height = Math.round(bounds.size.height)
    if (width === measuredWidth() && height === measuredHeight())
      return
    const firstMeasurement = measuredWidth() === 0 && measuredHeight() === 0
    measuredWidth.set(width)
    measuredHeight.set(height)
    const next = geometry()
    if (firstMeasurement) {
      // Only the FIRST measurement picks the initial focal item (a centred hero starts on its large item).
      setSelectedIndex(next.focalIndex)
      scrollPosition.set(next.initialOffset)
      return
    }
    // A resize keeps the selection: snapping layouts re-pin it, free-scrolling ones keep their offset.
    if (!next.snapping)
      return
    const target = next.itemSnapOffsets[selectedIndex()] ?? next.initialOffset
    scrollPosition.set(target)
    scrollToOffset(target, false)
  }

  const settle = (event: { offset: Point }) => {
    const current = geometry()
    if (!current.snapping)
      return
    const offset = vertical()
      ? event.offset.y
      : event.offset.x
    const pin = keyboardPin
    if (pin !== undefined) {
      const target = current.itemSnapOffsets[pin.index]
      if (target !== undefined && Math.abs(target - offset) > 0.5) {
        scrollToOffset(target, false)
        return
      }
    }
    const next = selectableIndex(carouselSelectedIndex(current, offset))
    if (next !== selectedIndex())
      setSelectedIndex(next)
    // TODO(nsh-web): no native `snapToOffsets` there, so a release between slots snaps here instead.
    const target = current.itemSnapOffsets[next]
    if (target !== undefined && Math.abs(target - offset) > 0.5)
      scrollToOffset(target, true)
  }

  const trackScroll = (offset: number) => {
    const current = geometry()
    const pin = keyboardPin
    if (pin !== undefined) {
      const target = current.itemSnapOffsets[pin.index]
      // The focus scroll's detour: keep the morph on the snap and the focal item unchanged.
      if (target !== undefined && Math.abs(offset - target) > 0.5)
        return
    }
    // The morphing widths and the fading alpha read the offset per frame.
    if (current.morphing || fading())
      scrollPosition.set(offset)
    if (pin !== undefined)
      return
    const next = selectableIndex(carouselSelectedIndex(current, offset))
    if (next !== selectedIndex())
      setSelectedIndex(next)
  }

  const pressItem = (item: T, index: number) => {
    // A disabled item never becomes focal through a press (this also covers programmatic callers).
    if (props.disabledItems?.(item, index) === true)
      return
    keyboardPin = undefined
    if (keyboardPinTimer !== undefined) {
      clearTimeout(keyboardPinTimer)
      keyboardPinTimer = undefined
    }
    if (index !== selectedIndex()) {
      setSelectedIndex(index)
      moveTo(index, true)
    }
    props.onItemPress?.(item, index)
  }

  const colors = (): CarouselColors => carouselColors(md, tokens)

  return {
    measuredWidth,
    measuredHeight,
    selectedIndex,
    scrollOffset,
    scrollHost,
    focusInside,
    focusedIndex,
    itemNodes,
    itemHeight,
    orientation,
    vertical,
    crossPadding,
    reduced,
    geometry,
    clippedAtPadding,
    translates,
    parallaxes,
    frameWidth,
    alphaAt,
    itemLabel,
    colors,
    verticalPadding,
    scrollSnapOffsets,
    scrollToOffset,
    measure,
    settle,
    trackScroll,
    pressItem,
  }
}
