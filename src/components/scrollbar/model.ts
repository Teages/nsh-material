/**
 * The scrollbar family's reactive read model: the bar's token reads over the pure geometry, and
 * the scroll area's metrics, its visibility rule and the writes its layout and scroll events
 * make. Every member is a closure over live reads — the component body runs once, so a style
 * expression is where a read becomes a dependency. Placement math stays out: the render layers
 * call `./layout` with these reads.
 *
 * A bar takes its scroll metrics as ACCESSORS (`ScrollbarMetrics`): the visual-only `Scrollbar`
 * reads its props through `propsMetrics`, and `ScrollArea` hands its own model's signals to the
 * interactive bar, so the thumb follows a scroll without a re-render.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/Scrollbar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/InteractiveScrollbar.kt
 * - .agents/skills/material-design/references/foundations/writing/text-resizing.md
 */

import type { Bounds, ScrollEvent } from 'nsh'
import type { AnimatedColor, ComponentTokenTree, StaticColor } from '../../foundation/token/component-tokens'
import type { TokenNode } from '../../foundation/token/material-theme'
import type { ScrollbarThumbGeometry } from './geometry'
import type { ScrollbarTokenContract } from './tokens'
import type { ScrollAreaMetrics, ScrollAreaProps, ScrollbarMetricsProps, ScrollbarOrientation } from './types'

import { computed, createAnimatedValue, signal } from 'nsh'
import { withAlpha } from '../../foundation/style'
import { scrollbarThumbGeometry } from './geometry'

/** Which bar a model draws: the visual-only one or the interactive one (thicker rows). */
export type ScrollbarVariant = 'visual' | 'interactive'

/** The scroll metrics a bar is drawn from, as live reads. */
export interface ScrollbarMetrics {
  offset: () => number
  contentSize: () => number
  viewportSize: () => number
  crossAxisSize: () => number
  orientation: () => ScrollbarOrientation
}

/** The geometry knobs a bar and the scroll area share (each falls back to a token row). */
export type ScrollbarKnobs = Pick<
  ScrollbarMetricsProps,
  | 'direction'
  | 'thickness'
  | 'thumbMinLength'
  | 'thumbMaxLengthFraction'
  | 'mainAxisInset'
  | 'crossAxisInset'
>

/** [[ScrollbarMetrics]] over a bar's props (nsh updates a props object in place). */
export function propsMetrics(props: ScrollbarMetricsProps): ScrollbarMetrics {
  return {
    offset: () => props.offset,
    contentSize: () => props.contentSize,
    viewportSize: () => props.viewportSize,
    crossAxisSize: () => props.crossAxisSize,
    orientation: () => props.orientation ?? 'vertical',
  }
}

export function createScrollbarModel(
  knobs: ScrollbarKnobs,
  tokens: ComponentTokenTree<ScrollbarTokenContract>,
  metrics: ScrollbarMetrics,
  variant: ScrollbarVariant = 'visual',
) {
  // nsh looks a context up once: the caller binds `tokens` in the component body, so the model
  // takes it as an argument rather than looking anything up itself.
  /** The thumb rows of the variant: geometry the knobs fall back to, and the colour rows. */
  const thumb = variant === 'interactive'
    ? tokens.interactive.thumb
    : tokens.thumb

  const geometry = (): ScrollbarThumbGeometry | null =>
    scrollbarThumbGeometry({
      offset: metrics.offset(),
      contentSize: metrics.contentSize(),
      viewportSize: metrics.viewportSize(),
      crossAxisSize: metrics.crossAxisSize(),
      orientation: metrics.orientation(),
      // TODO(nsh): RTL needs an explicit direction — remove this requirement
      // when nsh exposes the resolved layout direction.
      direction: knobs.direction,
      thickness: knobs.thickness ?? thumb.thickness(),
      thumbMinLength: knobs.thumbMinLength ?? thumb.minLength(),
      thumbMaxLengthFraction: knobs.thumbMaxLengthFraction ?? thumb.maxLengthFraction(),
      mainAxisInset: knobs.mainAxisInset ?? thumb.mainAxisInset(),
      crossAxisInset: knobs.crossAxisInset ?? thumb.crossAxisInset(),
    })

  return {
    variant,
    tokens,
    thumb,
    geometry,
  }
}

export type ScrollbarModel = ReturnType<typeof createScrollbarModel>

/** One colour-and-opacity row of a thumb (the resting row or an interaction row). */
export interface ScrollbarThumbColorRow {
  readonly color: TokenNode<StaticColor>
  readonly opacity: TokenNode<number>
}

/** A thumb row's colour at its opacity, unless the caller passed a colour of its own. */
export function scrollbarThumbColor(
  row: ScrollbarThumbColorRow,
  override: AnimatedColor | undefined,
): AnimatedColor {
  return override ?? withAlpha(row.color(), row.opacity())
}

export function createScrollAreaModel(
  props: ScrollAreaProps,
  tokens: ComponentTokenTree<ScrollbarTokenContract>,
  /** Whether the interactive bar is held shown by a hover or a press. */
  held: () => boolean = () => false,
) {
  const offset = signal(0)
  const contentSize = signal(0)
  const viewportSize = signal(0)
  const crossAxisSize = signal(0)
  /** Bumped when a scroll reveals the bar (an event handler, never an effect). */
  const revealEpoch = signal(0)
  /** Bumped when the idle timer fades the bar out. */
  const fadeOutEpoch = signal(0)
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
  const markRevealed = () => revealEpoch.update(n => n + 1)
  const markFadedOut = () => fadeOutEpoch.update(n => n + 1)
  /**
   * The bar is held shown: a scroll or hover latch, a press, or a bar that never
   * fades while it overflows. Derived from the request/fade-out epochs and the
   * gesture so no signal is written from an effect.
   */
  const activeState = computed<{ reveal: number, fadeOut: number, active: boolean }>((prev) => {
    const reveal = revealEpoch()
    const fadeOut = fadeOutEpoch()
    const heldNow = barShown() && (held() || (!useFade() && overflow()))
    if (prev === undefined || fadeOut !== prev.fadeOut)
      return { reveal, fadeOut, active: heldNow }
    if (reveal !== prev.reveal || heldNow)
      return { reveal, fadeOut, active: true }
    return { reveal, fadeOut, active: prev.active }
  })
  const active = computed(() => activeState().active)
  const visible = () =>
    barShown() && overflow() && (useFade()
      ? active()
      : true)
  /**
   * The interactive bar takes a press: it is drawn, the content overflows, the area scrolls
   * (a bar over content the host cannot scroll would move the thumb nowhere), and it is shown
   * (a faded-out bar lets the touch go on to the content, as androidx ignores a touch at alpha 0).
   */
  const pressable = () =>
    barShown() && overflow() && props.scrollable !== false && (!useFade() || active())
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
    markRevealed,
    markFadedOut,
    orientation,
    useFade,
    barShown,
    fadeDelay,
    fadeDuration,
    overflow,
    visible,
    pressable,
    metrics,
    measureViewport,
    measureContent,
    applyScroll,
  }
}

export type ScrollAreaModel = ReturnType<typeof createScrollAreaModel>
