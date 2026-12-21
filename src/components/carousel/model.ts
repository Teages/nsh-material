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
import type { CarouselProps } from './types'

import { computed, createAnimatedValue, effect, reduceMotion, signal } from 'nsh'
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
  /** The item at the focal keyline. */
  const selectedIndex = signal(0)
  /** The native scroll offset, bound to the Scroll and read by the scroll-linked effects. */
  const scrollOffset = createAnimatedValue(0)
  /** The engine-side offset the morphing widths follow every frame (only the width re-lays out). */
  const scrollPosition = signal(0)
  /** The Scroll's host: written by the render layer's `ref` and read by every scroll call below. */
  const scrollHost: { node: ScrollRef | undefined } = { node: undefined }
  // The family owns Left/Right inside the item row (Tab also walks the items); Up/Down leave the carousel.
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

  /** The item's visible width now: the interpolated keyline size when morphing, its fixed width otherwise. */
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
    reportIndex(selectedIndex())
  })

  const moveTo = (index: number, animated: boolean) => {
    const next = geometry()
    // `itemSnapOffsets` exists for every layout (free-scrolling rows use their centre crossing).
    const target = next.itemSnapOffsets[index]
    if (target === undefined)
      return
    scrollHost.node?.scrollTo({ x: target, animated })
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

  bindCarouselKeys({ focusInside, moveFocus })

  // A layout/geometry change starts the new arrangement on its focal item (a centred hero lands its
  // large item in the middle, not on whatever was selected before).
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
    setSelectedIndex(next.focalIndex)
    scrollPosition.set(next.initialOffset)
    scrollHost.node?.scrollTo({ x: next.initialOffset, animated: false })
  })

  const measure = ({ bounds }: { bounds: Bounds }) => {
    const width = Math.round(bounds.size.width)
    if (width === measuredWidth())
      return
    const firstMeasurement = measuredWidth() === 0
    measuredWidth.set(width)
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
    scrollHost.node?.scrollTo({ x: target, animated: false })
  }

  const settle = (event: { offset: Point }) => {
    const current = geometry()
    if (!current.snapping)
      return
    const pin = keyboardPin
    if (pin !== undefined) {
      const target = current.itemSnapOffsets[pin.index]
      if (target !== undefined && Math.abs(target - event.offset.x) > 0.5) {
        scrollHost.node?.scrollTo({ x: target, animated: false })
        return
      }
    }
    const next = carouselSelectedIndex(current, event.offset.x)
    if (next !== selectedIndex())
      setSelectedIndex(next)
    // TODO(nsh-web): no native `snapToOffsets` there, so a release between slots snaps here instead.
    const target = current.itemSnapOffsets[next]
    if (target !== undefined && Math.abs(target - event.offset.x) > 0.5)
      scrollHost.node?.scrollTo({ x: target, animated: true })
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
    const next = carouselSelectedIndex(current, offset)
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

  /**
   * The viewport's vertical room for the item shadow's penumbra: the largest top/bottom bleed across the
   * item's rest and interaction elevations, rounded up to the 4dp grid. Reactive to token overrides.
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

  return {
    measuredWidth,
    selectedIndex,
    scrollOffset,
    scrollHost,
    focusInside,
    focusedIndex,
    itemNodes,
    itemHeight,
    reduced,
    geometry,
    clippedAtPadding,
    translates,
    parallaxes,
    frameWidth,
    alphaAt,
    colors,
    verticalPadding,
    measure,
    settle,
    trackScroll,
    pressItem,
  }
}
