/**
 * The scrollbar family's reactive read model: the bar's prop/token reads over the pure geometry,
 * and the scroll area's metrics, its visibility rule and the writes its layout and scroll events
 * make. Every member is a closure over the SAME props object — the component body runs once, so a
 * style expression is where a read becomes a dependency. Placement math stays out: the render
 * layers call `./layout` with these reads.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/Scrollbar.kt
 * - .agents/skills/material-design/references/foundations/writing/text-resizing.md
 */

import type { Bounds, ScrollEvent } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { ScrollbarThumbGeometry } from './geometry'
import type { ScrollbarTokenContract } from './tokens'
import type { ScrollAreaMetrics, ScrollAreaProps, ScrollbarOrientation, ScrollbarProps } from './types'

import { createAnimatedValue, signal } from 'nsh'
import { withAlpha } from '../../foundation/style'
import { scrollbarThumbGeometry } from './geometry'

export function createScrollbarModel(
  props: ScrollbarProps,
  tokens: ComponentTokenTree<ScrollbarTokenContract>,
) {
  // nsh looks a context up once: the caller binds `tokens` in the component body, so the model
  // takes it as an argument rather than looking anything up itself.
  const geometry = (): ScrollbarThumbGeometry | null =>
    scrollbarThumbGeometry({
      offset: props.offset,
      contentSize: props.contentSize,
      viewportSize: props.viewportSize,
      crossAxisSize: props.crossAxisSize,
      orientation: props.orientation ?? 'vertical',
      // TODO(nsh): RTL needs an explicit direction — remove this requirement
      // when nsh exposes the resolved layout direction.
      direction: props.direction,
      thickness: props.thickness ?? tokens.thumb.thickness(),
      thumbMinLength: props.thumbMinLength ?? tokens.thumb.minLength(),
      thumbMaxLengthFraction:
        props.thumbMaxLengthFraction ?? tokens.thumb.maxLengthFraction(),
      mainAxisInset: props.mainAxisInset ?? tokens.thumb.mainAxisInset(),
      crossAxisInset: props.crossAxisInset ?? tokens.thumb.crossAxisInset(),
    })

  const thumbColor = () =>
    props.thumbColor ?? withAlpha(tokens.thumb.color(), tokens.thumb.opacity())

  return {
    props,
    geometry,
    thumbColor,
  }
}

export type ScrollbarModel = ReturnType<typeof createScrollbarModel>

export function createScrollAreaModel(
  props: ScrollAreaProps,
  tokens: ComponentTokenTree<ScrollbarTokenContract>,
) {
  const offset = signal(0)
  const contentSize = signal(0)
  const viewportSize = signal(0)
  const crossAxisSize = signal(0)
  /** The bar is held shown: a scroll just happened, or it never fades. */
  const active = signal(false)
  /** The overlay's opacity, tweened out by the idle timer. */
  const fade = createAnimatedValue(0)

  const orientation = (): ScrollbarOrientation => (props.horizontal === true
    ? 'horizontal'
    : 'vertical')
  const useFade = () => props.fade !== false
  const barShown = () => props.showScrollbar !== false
  const fadeDelay = () => props.fadeDelay ?? tokens.fade.delayMillis()
  const fadeDuration = () => props.fadeDuration ?? tokens.fade.durationMillis()
  const overflow = () => {
    const c = contentSize()
    const v = viewportSize()
    return c > v && v > 0 && c > 0
  }
  const visible = () =>
    barShown() && overflow() && (useFade()
      ? active()
      : true)
  const metrics = (): ScrollAreaMetrics => ({
    offset: offset(),
    contentSize: contentSize(),
    viewportSize: viewportSize(),
  })

  /** Takes the viewport's box: the extent along the axis and the one across it. */
  const measureViewport = (bounds: Bounds) => {
    const vertical = orientation() === 'vertical'
    const v = vertical ? bounds.size.height : bounds.size.width
    const cross = vertical ? bounds.size.width : bounds.size.height
    if (v > 0)
      viewportSize.set(v)
    if (cross > 0)
      crossAxisSize.set(cross)
  }

  /** Takes the content's box: only its extent along the axis counts. */
  const measureContent = (bounds: Bounds) => {
    const c = orientation() === 'vertical'
      ? bounds.size.height
      : bounds.size.width
    if (c > 0)
      contentSize.set(c)
  }

  /** Writes the metrics a scroll event reports; the caller reveals the bar afterwards. */
  const applyScroll = (e: ScrollEvent) => {
    const horizontalAxis = props.horizontal === true
    offset.set(horizontalAxis
      ? e.offset.x
      : e.offset.y)
    if (e.contentSize !== undefined) {
      const c = horizontalAxis ? e.contentSize.width : e.contentSize.height
      if (c > 0)
        contentSize.set(c)
    }
    if (e.size !== undefined) {
      const v = horizontalAxis ? e.size.width : e.size.height
      const cross = horizontalAxis ? e.size.height : e.size.width
      if (v > 0)
        viewportSize.set(v)
      if (cross > 0)
        crossAxisSize.set(cross)
    }
  }

  return {
    props,
    offset,
    contentSize,
    viewportSize,
    crossAxisSize,
    active,
    fade,
    orientation,
    useFade,
    barShown,
    fadeDelay,
    fadeDuration,
    overflow,
    visible,
    metrics,
    measureViewport,
    measureContent,
    applyScroll,
  }
}

export type ScrollAreaModel = ReturnType<typeof createScrollAreaModel>
