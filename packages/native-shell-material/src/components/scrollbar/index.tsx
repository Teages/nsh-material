/**
 * MD3 non-interactive scrollbar and scroll area.
 * References:
 * - .agents/skills/material-3/references/androidx-material3/Scrollbar.kt
 * - .agents/skills/material-design/references/foundations/writing/text-resizing.md
 * NOTE: m3.material.io has no scrollbar page.
 */

import type {
  AnimatedNode,
  Bounds,
  GestureResponderEvent,
  ScrollEvent,
  ScrollProps,
  ScrollRef,
} from 'nsh'
import type { AnimatedColor } from '../../foundation/token/component-tokens'

import type { ScrollbarTokenContract } from './tokens'
import { cleanup, createAnimatedValue, effect, Scroll, signal, View } from 'nsh'
import { withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { easingFrom } from '../../foundation/token/read'

import { SCROLLBAR_TOKEN_NAME, SCROLLBAR_TOKENS } from './tokens'

export * from './tokens'

// NOTE: standalone geometry needs fallback values outside the theme scope.
const DEFAULTS = {
  thickness: 4,
  thumbMinLength: 24,
  thumbMaxLengthFraction: 0.9,
  mainAxisInset: 2,
  crossAxisInset: 0,
}

export type ScrollbarOrientation = 'vertical' | 'horizontal'

export type ScrollbarDirection = 'ltr' | 'rtl'

export interface ScrollbarGeometryInput {
  offset: number
  contentSize: number
  /** Viewport extent along the scroll axis, in points. */
  viewportSize: number
  /** Viewport extent perpendicular to the scroll axis, in points. */
  crossAxisSize: number
  orientation?: ScrollbarOrientation
  /** Layout direction (default `ltr`). */
  direction?: ScrollbarDirection
  thickness?: number
  thumbMinLength?: number
  thumbMaxLengthFraction?: number
  mainAxisInset?: number
  crossAxisInset?: number
}

export interface ScrollbarThumbGeometry {
  orientation: ScrollbarOrientation
  thickness: number
  trackStart: number
  trackLength: number
  thumbStart: number
  thumbLength: number
  /** Cross-axis start coordinate in points (x if vertical, y if horizontal). */
  crossStart: number
  /** Fraction of the scrollable distance traversed, from 0 to 1. */
  fraction: number
}

function finite(n: number, fallback: number): number {
  return Number.isFinite(n)
    ? n
    : fallback
}

/** Returns the thumb geometry, or `null` if content fits or the track is too short. */
export function scrollbarThumbGeometry(input: ScrollbarGeometryInput): ScrollbarThumbGeometry | null {
  const orientation = input.orientation ?? 'vertical'
  const direction = input.direction ?? 'ltr'
  const content = finite(input.contentSize, 0)
  const viewport = finite(input.viewportSize, 0)
  const crossAxisSize = finite(input.crossAxisSize, 0)
  const thickness = Math.max(0, finite(input.thickness ?? DEFAULTS.thickness, DEFAULTS.thickness))
  const mainInset = Math.max(0, finite(input.mainAxisInset ?? DEFAULTS.mainAxisInset, DEFAULTS.mainAxisInset))
  const crossInset = Math.max(0, finite(input.crossAxisInset ?? DEFAULTS.crossAxisInset, DEFAULTS.crossAxisInset))
  const minLength = Math.max(0, finite(input.thumbMinLength ?? DEFAULTS.thumbMinLength, DEFAULTS.thumbMinLength))
  const requestedMaxFraction = input.thumbMaxLengthFraction
  if (requestedMaxFraction !== undefined
    && !(Number.isFinite(requestedMaxFraction)
      && requestedMaxFraction >= 0
      && requestedMaxFraction <= 1)) {
    throw new RangeError('thumbMaxLengthFraction must be between 0f and 1f')
  }
  const maxFraction = requestedMaxFraction ?? DEFAULTS.thumbMaxLengthFraction

  if (content <= viewport || viewport <= 0 || content <= 0)
    return null

  const trackLength = viewport - 2 * mainInset
  if (trackLength <= 0 || trackLength < minLength)
    return null

  const maxLength = trackLength * maxFraction
  const thumbLength = Math.min(maxLength, Math.max(minLength, (trackLength * viewport) / content))
  const maxOffset = content - viewport
  const rawFraction = maxOffset > 0
    ? finite(input.offset, 0) / maxOffset
    : 0
  const fraction = Math.min(1, Math.max(0, rawFraction))
  const thumbStart = direction === 'rtl' && orientation === 'horizontal'
    ? mainInset + (trackLength - thumbLength) - fraction * (trackLength - thumbLength)
    : mainInset + fraction * (trackLength - thumbLength)
  // NOTE: crossStart stays a physical left/top coordinate. Using right in RTL would flip the edge twice.
  const crossStart = direction === 'rtl' && orientation === 'vertical'
    ? crossInset
    : crossAxisSize - crossInset - thickness

  return {
    orientation,
    thickness,
    trackStart: mainInset,
    trackLength,
    thumbStart,
    thumbLength,
    crossStart,
    fraction,
  }
}

export interface ScrollbarProps {
  /** Current main-axis scroll offset in points. */
  offset: number
  /** The content's main-axis size in points. */
  contentSize: number
  /** The viewport's main-axis size in points. */
  viewportSize: number
  /** The viewport’s cross-axis size in points (width if vertical, height if horizontal). */
  crossAxisSize: number
  orientation?: ScrollbarOrientation
  /** Layout direction (default `ltr`). RTL moves the vertical bar left and mirrors horizontal travel. */
  direction?: ScrollbarDirection
  /** Thumb thickness (default 4dp). */
  thickness?: number
  /** Minimum thumb length (default 24dp). */
  thumbMinLength?: number
  /** Maximum thumb length as a fraction of the track (default 0.9). */
  thumbMaxLengthFraction?: number
  /** Main-axis track inset (default 2dp). */
  mainAxisInset?: number
  /** Cross-axis inset (default 0dp). */
  crossAxisInset?: number
  /** Thumb color (default theme outline at 0.7 opacity). */
  thumbColor?: AnimatedColor
  /** Track color (default transparent). */
  trackColor?: AnimatedColor
  /** Overlay opacity, from 0 to 1 (default 1). */
  opacity?: number | AnimatedNode
  /** Reports the laid-out thumb frame relative to the scroll viewport. */
  onThumbLayout?: (e: { bounds: Bounds }) => void
  /** Reports the laid-out track frame relative to the viewport when the track is visible. */
  onTrackLayout?: (e: { bounds: Bounds }) => void
  testID?: string
  class?: string
  style?: any
}

/** Renders a visual-only scrollbar from scroll metrics. */
export function Scrollbar(props: ScrollbarProps) {
  const tokens = useCompTokens<ScrollbarTokenContract>(
    SCROLLBAR_TOKEN_NAME,
    SCROLLBAR_TOKENS,
  )
  const geometry = () =>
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

  const isVertical = () => (props.orientation ?? 'vertical') === 'vertical'
  const thumbColor = () =>
    props.thumbColor ?? withAlpha(tokens.thumb.color(), tokens.thumb.opacity())

  return (
    <View
      // A visual-only bar has no scroll action to expose to assistive technology.
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID={geometry() === null
        ? undefined
        : props.testID}
      class={props.class}
      style={[
        {
          pointerEvents: 'none',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          opacity: props.opacity ?? 1,
        },
        props.style,
      ]}
    >
      {geometry() === null
        ? null
        : (
            <View
              style={{
                pointerEvents: 'none',
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
              }}
            >
              {props.trackColor !== undefined && props.trackColor !== 'transparent'
                ? (
                    <View
                      onLayout={props.onTrackLayout}
                      style={{
                        position: 'absolute',
                        ...(isVertical()
                          ? {
                              top: geometry()!.trackStart,
                              height: geometry()!.trackLength,
                              left: geometry()!.crossStart,
                              width: geometry()!.thickness,
                            }
                          : {
                              left: geometry()!.trackStart,
                              width: geometry()!.trackLength,
                              top: geometry()!.crossStart,
                              height: geometry()!.thickness,
                            }),
                        borderRadius: geometry()!.thickness / 2,
                        backgroundColor: props.trackColor,
                      }}
                    />
                  )
                : null}
              <View
                testID={props.testID !== undefined
                  ? `${props.testID}-thumb`
                  : undefined}
                onLayout={props.onThumbLayout}
                style={{
                  position: 'absolute',
                  ...(isVertical()
                    ? {
                        top: geometry()!.thumbStart,
                        height: geometry()!.thumbLength,
                        left: geometry()!.crossStart,
                        width: geometry()!.thickness,
                      }
                    : {
                        left: geometry()!.thumbStart,
                        width: geometry()!.thumbLength,
                        top: geometry()!.crossStart,
                        height: geometry()!.thickness,
                      }),
                  borderRadius: geometry()!.thickness / 2,
                  backgroundColor: thumbColor(),
                }}
              />
            </View>
          )}
    </View>
  )
}

export interface ScrollAreaProps extends ScrollProps {
  /** Draw the custom scrollbar at all (default true). */
  showScrollbar?: boolean
  /** Fades after scrolling by default. Pass false to keep the bar visible while content overflows. */
  fade?: boolean
  /** Idle time before fading, in milliseconds (default 400). */
  fadeDelay?: number
  /** Fade duration in milliseconds (default 250). */
  fadeDuration?: number
  thumbColor?: AnimatedColor
  trackColor?: AnimatedColor
  scrollbarTestID?: string
  thickness?: number
  thumbMinLength?: number
  thumbMaxLengthFraction?: number
  mainAxisInset?: number
  crossAxisInset?: number
  /** Layout direction passed to the scrollbar (default `ltr`). */
  direction?: ScrollbarDirection
  /** Reports the laid-out thumb frame relative to the viewport. */
  onThumbLayout?: (e: { bounds: Bounds }) => void
  /** Reports the laid-out track frame relative to the viewport when the track is visible. */
  onTrackLayout?: (e: { bounds: Bounds }) => void
  /** Reports changes to the scrollbar’s visibility state. */
  onScrollbarVisibilityChange?: (visible: boolean) => void
  /** Reports the scroll metrics from layout and from scroll events. */
  onMetricsChange?: (metrics: ScrollAreaMetrics) => void
}

export interface ScrollAreaMetrics {
  /** Main-axis scroll offset in points. */
  offset: number
  /** Content extent along the scroll axis, in points. */
  contentSize: number
  /** Viewport extent along the scroll axis, in points. */
  viewportSize: number
}

/** Renders a native scroll view with a non-interactive scrollbar overlay. */
export function ScrollArea(props: ScrollAreaProps) {
  const tokens = useCompTokens<ScrollbarTokenContract>(
    SCROLLBAR_TOKEN_NAME,
    SCROLLBAR_TOKENS,
  )
  const md = useMaterialTheme()
  const offset = signal(0)
  const contentSize = signal(0)
  const viewportSize = signal(0)
  const crossAxisSize = signal(0)
  const active = signal(false)
  const fade = createAnimatedValue(0)
  let idleTimer: ReturnType<typeof setTimeout> | undefined

  const orientation = (): ScrollbarOrientation => (props.horizontal === true
    ? 'horizontal'
    : 'vertical')
  const useFade = () => props.fade !== false
  const overflow = () => {
    const c = contentSize()
    const v = viewportSize()
    return c > v && v > 0 && c > 0
  }
  const visible = () =>
    props.showScrollbar !== false && overflow() && (useFade()
      ? active()
      : true)

  const reveal = () => {
    if (props.showScrollbar === false)
      return
    if (idleTimer !== undefined)
      clearTimeout(idleTimer)
    active.set(true)
    if (!useFade()) {
      fade.set(1)
      return
    }
    fade.set(1)
    idleTimer = setTimeout(() => {
      active.set(false)
      void fade.timing(0, {
        duration: props.fadeDuration ?? tokens.fade.durationMillis(),
        easing: easingFrom(md, 'standard'),
      })
    }, props.fadeDelay ?? tokens.fade.delayMillis())
  }

  const applyScroll = (e: ScrollEvent) => {
    const horizontal = props.horizontal === true
    offset.set(horizontal ? e.offset.x : e.offset.y)
    if (e.contentSize !== undefined) {
      const c = horizontal ? e.contentSize.width : e.contentSize.height
      if (c > 0)
        contentSize.set(c)
    }
    if (e.size !== undefined) {
      const v = horizontal ? e.size.width : e.size.height
      const cross = horizontal ? e.size.height : e.size.width
      if (v > 0)
        viewportSize.set(v)
      if (cross > 0)
        crossAxisSize.set(cross)
    }
    reveal()
  }

  let lastVisible: boolean | undefined
  effect(() => {
    const next = visible()
    if (next !== lastVisible) {
      lastVisible = next
      props.onScrollbarVisibilityChange?.(next)
    }
  })

  effect(() => {
    props.onMetricsChange?.({
      offset: offset(),
      contentSize: contentSize(),
      viewportSize: viewportSize(),
    })
  })

  effect(() => {
    if (!useFade() && overflow()) {
      active.set(true)
      fade.set(1)
    }
  })

  cleanup(() => {
    if (idleTimer !== undefined)
      clearTimeout(idleTimer)
    void fade.stop()
  })

  // TODO(nsh): clicks leave keyboard focus on the previous view — remove this touch
  // handler when Scroll focuses on pointer input without hiding accessible children.
  let scrollNode: ScrollRef | undefined
  const focusForKeys = (e: GestureResponderEvent) => {
    if (props.focusable !== false && props.scrollable !== false)
      scrollNode?.focus()
    props.onTouchStart?.(e)
  }

  return (
    <View
      testID={props.testID}
      class={props.class}
      onLayout={(e) => {
        const b = e.bounds
        const vertical = orientation() === 'vertical'
        const v = vertical ? b.size.height : b.size.width
        const cross = vertical ? b.size.width : b.size.height
        if (v > 0)
          viewportSize.set(v)
        if (cross > 0)
          crossAxisSize.set(cross)
        props.onLayout?.(e)
      }}
      style={[
        { flexDirection: 'column', position: 'relative', flex: 1 },
        props.style,
      ]}
    >
      <Scroll
        testID={props.testID !== undefined
          ? `${props.testID}-scroll`
          : undefined}
        // The group role keeps the rows accessible inside the scroll view’s Tab stop.
        ref={(node: ScrollRef) => {
          scrollNode = node
        }}
        focusable={props.focusable !== false && props.scrollable !== false}
        role={props.role ?? 'group'}
        accessibilityLabel={props.accessibilityLabel}
        onFocus={props.onFocus}
        onBlur={props.onBlur}
        onTouchStart={focusForKeys}
        horizontal={props.horizontal}
        scrollable={props.scrollable}
        bounces={props.bounces}
        scrollbar={false}
        contentInset={props.contentInset}
        contentOffset={props.contentOffset}
        decelerationRate={props.decelerationRate}
        pagingEnabled={props.pagingEnabled}
        snapToInterval={props.snapToInterval}
        snapToOffsets={props.snapToOffsets}
        snapToAlignment={props.snapToAlignment}
        disableIntervalMomentum={props.disableIntervalMomentum}
        keyboardShouldPersistTaps={props.keyboardShouldPersistTaps}
        keyboardDismissMode={props.keyboardDismissMode}
        scrollEventThrottle={props.scrollEventThrottle}
        refreshIndicator={props.refreshIndicator}
        refreshing={props.refreshing}
        onRefresh={props.onRefresh}
        scrollValue={props.scrollValue}
        pullValue={props.pullValue}
        onScroll={(e) => {
          applyScroll(e)
          props.onScroll?.(e)
        }}
        onScrollEnd={props.onScrollEnd}
        onScrollDragStart={props.onScrollDragStart}
        onScrollDragEnd={props.onScrollDragEnd}
        onMomentumStart={props.onMomentumStart}
        onMomentumEnd={props.onMomentumEnd}
        style={{ flex: 1 }}
      >
        <View
          onLayout={({ bounds: b }) => {
            const c = orientation() === 'vertical'
              ? b.size.height
              : b.size.width
            if (c > 0)
              contentSize.set(c)
          }}
          style={props.contentStyle}
          class={props.contentClass}
        >
          {props.children}
        </View>
      </Scroll>
      {props.showScrollbar !== false
        ? (
            <Scrollbar
              offset={offset()}
              contentSize={contentSize()}
              viewportSize={viewportSize()}
              crossAxisSize={crossAxisSize()}
              orientation={orientation()}
              direction={props.direction}
              thickness={props.thickness}
              thumbMinLength={props.thumbMinLength}
              thumbMaxLengthFraction={props.thumbMaxLengthFraction}
              mainAxisInset={props.mainAxisInset}
              crossAxisInset={props.crossAxisInset}
              opacity={fade}
              onThumbLayout={props.onThumbLayout}
              onTrackLayout={props.onTrackLayout}
              thumbColor={props.thumbColor}
              trackColor={props.trackColor}
              testID={props.scrollbarTestID}
            />
          )
        : null}
    </View>
  )
}
