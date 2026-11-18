/**
 * MD3 2026 non-interactive scrollbar: a presentational, visual-only `Scrollbar`
 * thumb (hidden from assistive technologies — it cannot scroll the view) and
 * `ScrollArea`, the real-scroll wrapper over nsh's `<Scroll>`. m3.material.io
 * has no scrollbar page, so the contract is androidx's
 * `NonInteractiveScrollbarDefaults`.
 *
 * References:
 * - .agents/skills/material-3/references/androidx-material3/Scrollbar.kt
 *
 * Both surfaces take androidx's five per-instance geometry rows
 * (Scrollbar.kt:90-98: `thickness`, `thumbMinLength`, `thumbMaxLengthFraction`,
 * `mainAxisTrackInset`, `crossAxisTrackInset`) — `ScrollArea` forwards them to
 * the Scrollbar it renders, so a caller no longer drops to the low level.
 *
 * DIRECTION: the bar sits at the END edge "respecting layout direction"
 * (Scrollbar.kt:50-52) — a vertical bar on the inline-end edge (right in LTR,
 * LEFT in RTL) and a horizontal bar at the bottom edge, with the horizontal
 * thumb mirrored inside its track in RTL. nsh has a `direction` style but no
 * public resolved-direction accessor, so both components take an explicit
 * `direction: 'ltr' | 'rtl'` (default `'ltr'`, which keeps the pre-R25 output
 * byte-identical) and the caller passes its own layout direction.
 *
 * KEYBOARD: the thumb stays visual-only (Scrollbar.kt:49-52). The scroll
 * view itself is a `group` Tab stop so content that does not fit can still
 * be reached from the keyboard (text-resizing.md "Enable content to scroll").
 * nsh does not move the keyboard focus on a click, so a touch focuses this
 * stop; arrows, Page Up / Down, Home / End and Space then scroll it on the
 * platform. `focusable={false}` opts out of both.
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

/**
 * The androidx fallbacks of the PURE exported `scrollbarThumbGeometry` (it runs
 * outside a component scope); keep them in sync with ./tokens.ts.
 */
const DEFAULTS = {
  thickness: 4,
  thumbMinLength: 24,
  thumbMaxLengthFraction: 0.9,
  mainAxisInset: 2,
  crossAxisInset: 0,
}

export type ScrollbarOrientation = 'vertical' | 'horizontal'

/**
 * The layout direction the bar is placed in (Scrollbar.kt:50-52: the bar is
 * "drawn at the end edge (respecting layout direction)" — inline-end for a
 * vertical bar — and a horizontal bar's thumb mirrors inside its track).
 */
export type ScrollbarDirection = 'ltr' | 'rtl'

export interface ScrollbarGeometryInput {
  offset: number
  contentSize: number
  /**
   * The viewport's extent along the scroll axis (height when vertical,
   * width when horizontal).
   */
  viewportSize: number
  /**
   * The viewport's extent PERPENDICULAR to the scroll axis (width when
   * vertical, height when horizontal). It is the axis the thumb's thickness
   * sits on, so a non-square viewport must pass its real cross size — never
   * reuse `viewportSize` for it.
   */
  crossAxisSize: number
  orientation?: ScrollbarOrientation
  /** The layout direction (default `"ltr"` — the pre-R25 geometry). */
  direction?: ScrollbarDirection
  thickness?: number
  thumbMinLength?: number
  thumbMaxLengthFraction?: number
  mainAxisInset?: number
  crossAxisInset?: number
}

/**
 * The drawn thumb geometry in the scroll view's box. `null` means draw
 * nothing: content fits (strictly greater is required, androidx) or the
 * track is shorter than the minimum thumb.
 */
export interface ScrollbarThumbGeometry {
  orientation: ScrollbarOrientation
  thickness: number
  /**
   * The track's start along the main axis (the cross-axis size stays the
   * full viewport minus 2 × crossAxisInset — only the thumb is drawn; the
   * translucent track is optional).
   */
  trackStart: number
  trackLength: number
  /** The thumb's start along the main axis. */
  thumbStart: number
  thumbLength: number
  /**
   * The thumb/track's cross-axis START coordinate (x for vertical, y for
   * horizontal): `crossAxisSize - crossAxisInset - thickness` in LTR, so its
   * far edge sits `crossAxisInset` from the viewport's cross-axis END edge
   * (the right side); in RTL it is `crossAxisInset` itself, the inline-END
   * edge being the left one (Scrollbar.kt:50-52 "drawn at the end edge
   * (respecting layout direction)"; a horizontal bar stays at the bottom
   * edge in both). The renderer uses it as `left`/`top`; using a positive
   * `right` would double-apply the flip and land on the wrong edge.
   */
  crossStart: number
  /** The fraction of scrollable content scrolled, 0..1. */
  fraction: number
}

function finite(n: number, fallback: number): number {
  return Number.isFinite(n)
    ? n
    : fallback
}

/** The pixel geometry rows, resolved exactly like androidx's draw pass. */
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
  // androidx's Modifier.nonInteractiveScrollbar requires the fraction to be in
  // 0f..1f at call time (Scrollbar.kt:112), before the draw-time fit checks.
  const requestedMaxFraction = input.thumbMaxLengthFraction
  if (requestedMaxFraction !== undefined
    && !(Number.isFinite(requestedMaxFraction)
      && requestedMaxFraction >= 0
      && requestedMaxFraction <= 1)) {
    throw new RangeError('thumbMaxLengthFraction must be between 0f and 1f')
  }
  const maxFraction = requestedMaxFraction ?? DEFAULTS.thumbMaxLengthFraction

  // androidx: no thumb unless content is STRICTLY greater than the viewport.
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
  // LTR starts the thumb at the track's leading edge and advances it towards
  // the trailing one; RTL mirrors it inside the same track (the track's own
  // symmetric inset span is unchanged) — Scrollbar.kt:50-52.
  const thumbStart = direction === 'rtl' && orientation === 'horizontal'
    ? mainInset + (trackLength - thumbLength) - fraction * (trackLength - thumbLength)
    : mainInset + fraction * (trackLength - thumbLength)
  // The bar hugs the inline-END edge: the cross-axis far side in LTR, the
  // near side in RTL. A horizontal bar's cross axis is the bottom edge in
  // both directions, so only the vertical bar flips.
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
  /**
   * The viewport's cross-axis size in points (width vertical, height
   * horizontal). Required so the thumb/track can sit on the true end edge
   * of a non-square viewport.
   */
  crossAxisSize: number
  orientation?: ScrollbarOrientation
  /**
   * The layout direction the bar is placed in (default `"ltr"`): a vertical
   * bar sits on the inline-end edge (right in LTR, left in RTL) and a
   * horizontal bar's thumb mirrors inside its track in RTL
   * (Scrollbar.kt:50-52). nsh has no public resolved-direction accessor, so
   * the caller passes its own.
   */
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
  /**
   * Thumb color; defaults to the theme outline at 0.7 alpha. Lands
   * directly in the thumb View's `backgroundColor`, so an `AnimatedNode`
   * is accepted (`AnimatedColor`).
   */
  thumbColor?: AnimatedColor
  /**
   * Optional track color (default transparent — androidx's default).
   * Lands directly in the track View's `backgroundColor`
   * (`AnimatedColor`; the `"transparent"` check only gates drawing).
   */
  trackColor?: AnimatedColor
  /** Bound to the fade animation (a number or an AnimatedNode). */
  opacity?: number | AnimatedNode
  /**
   * Reports the thumb's REAL laid-out frame (relative to the scroll
   * viewport box) — observational only.
   */
  onThumbLayout?: (e: { bounds: Bounds }) => void
  /**
   * Reports the track's REAL laid-out frame when a track color draws it —
   * observational only.
   */
  onTrackLayout?: (e: { bounds: Bounds }) => void
  testID?: string
  class?: string
  style?: any
}

/**
 * The presentational, visual-only scrollbar (androidx
 * nonInteractiveScrollbar). It takes sizes; it never handles touches.
 */
export function Scrollbar(props: ScrollbarProps) {
  /**
   * The Scrollbar's own component tokens (md.comp.scrollbar.*), bound to
   * the nearest theme in the body (a context lookup happens once).
   */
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
      direction: props.direction,
      // An explicit prop wins; the pure resolver keeps its own fallbacks.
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
  /**
   * androidx fade behavior (default true): show on scroll, fade out after
   * 400ms idle over 250ms. `false` keeps it visible while content overflows.
   */
  fade?: boolean
  fadeDelay?: number
  fadeDuration?: number
  thumbColor?: AnimatedColor
  trackColor?: AnimatedColor
  scrollbarTestID?: string
  /**
   * Per-instance geometry, forwarded to the Scrollbar it renders — androidx
   * `Modifier.nonInteractiveScrollbar`'s own parameters (Scrollbar.kt:90-98).
   * Omitted values fall back to the `md.comp.scrollbar.*` rows.
   */
  thickness?: number
  thumbMinLength?: number
  thumbMaxLengthFraction?: number
  /** androidx `mainAxisTrackInset`. */
  mainAxisInset?: number
  /** androidx `crossAxisTrackInset`. */
  crossAxisInset?: number
  /** The layout direction the bar is placed in (default `"ltr"`; see `ScrollbarProps.direction`). */
  direction?: ScrollbarDirection
  /** Reports the thumb's REAL laid-out frame (forwarded to Scrollbar). */
  onThumbLayout?: (e: { bounds: Bounds }) => void
  /** Reports the track's REAL laid-out frame (forwarded to Scrollbar). */
  onTrackLayout?: (e: { bounds: Bounds }) => void
  /**
   * Called whenever the scrollbar's effective visibility flips (a real
   * state callback usable by callers — the demos echo it in a caption).
   */
  onScrollbarVisibilityChange?: (visible: boolean) => void
  /**
   * The measured main-axis offset, content extent and viewport extent.
   * Fires from layout, before the first scroll, and again on every scroll.
   */
  onMetricsChange?: (metrics: ScrollAreaMetrics) => void
}

/** What `ScrollArea` has measured along its scroll axis. */
export interface ScrollAreaMetrics {
  /** Current main-axis scroll offset in points. */
  offset: number
  /** Content extent along the scroll axis. */
  contentSize: number
  /** Viewport extent along the scroll axis. */
  viewportSize: number
}

/**
 * The real-scroll wrapper: nsh's `<Scroll>` plus the tracked, fading
 * non-interactive scrollbar overlay.
 */
export function ScrollArea(props: ScrollAreaProps) {
  // Bind the same tree the visible Scrollbar binds: an override reaches the
  // real reveal/hide schedule.
  const tokens = useCompTokens<ScrollbarTokenContract>(
    SCROLLBAR_TOKEN_NAME,
    SCROLLBAR_TOKENS,
  )
  // The reading scope for the fade timing (sys.motion.easing overrides).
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

  // Effective visibility is derived state; report flips to the caller (a
  // real integration point for captions/analytics, not a test branch).
  let lastVisible: boolean | undefined
  effect(() => {
    const next = visible()
    if (next !== lastVisible) {
      lastVisible = next
      props.onScrollbarVisibilityChange?.(next)
    }
  })

  // Layout already knows the content and the viewport; report them before
  // the first scroll so a caption is not stuck at 0 until `onScroll`.
  effect(() => {
    props.onMetricsChange?.({
      offset: offset(),
      contentSize: contentSize(),
      viewportSize: viewportSize(),
    })
  })

  // A non-fading scrollbar is always visible while overflowing.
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

  // nsh leaves the keyboard focus where a click found it. A touch in this
  // area moves it here so the next arrow / page key scrolls (the platform
  // scrolls the focused scroll view). Not a press handler: a pressable
  // scroll view is one accessibility element and would hide its rows.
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
        // `group` is a container role, so the rows stay reachable. The view
        // is a Tab stop (unless the caller opts out) and the platform then
        // scrolls it with the arrow, page, home and end keys.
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
