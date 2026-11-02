/**
 * MD3 2026 non-interactive scrollbar for nsh, rebuilt on the token-data
 * architecture (L1 ./tokens.json → L2 ../../foundation/theme.ts → this
 * renderer). m3.material.io has NO scrollbar page (the catalog entry is
 * catalogOnly), so the entire contract is androidx Material3
 * `Scrollbar.kt` / `NonInteractiveScrollbarDefaults`: a VISUAL-ONLY thumb
 * (it cannot be dragged), colorScheme.outline at 0.7 alpha, 4dp thick,
 * 24dp minimum and 90% of the track maximum, 2dp main-axis inset, shown
 * only when content is strictly larger than the viewport, fading in on
 * scroll and out 400ms after the last scroll over 250ms.
 *
 * ── Two layers, both public ────────────────────────────────────────────
 * - `Scrollbar` is presentational: give it offset/content/viewport sizes
 *   (and optionally an animated `opacity`) and it draws the thumb through
 *   the exported pure `scrollbarThumbGeometry` resolver.
 * - `ScrollArea` is the real-scroll wrapper: it renders nsh's `<Scroll>`,
 *   tracks the REAL ScrollEvent content/viewport sizes and offset, and
 *   overlays the scrollbar with the androidx fade timer. It forwards the
 *   Scroll behavior props. The platform scroll indicator is always off
 *   inside a ScrollArea so there is exactly one scrollbar (this one).
 *
 * ── Accessibility ──────────────────────────────────────────────────────
 * The scrollbar is visual-only by design and is hidden from assistive
 * technologies (`accessibilityElementsHidden`); it deliberately does NOT
 * claim role="scrollbar" or any press/action, because it cannot scroll
 * the view (the androidx KDoc's first line: "This scrollbar cannot be
 * interacted with to scroll the component"). The scroll view itself keeps
 * the platform's scrolling accessibility.
 *
 * ── Evidence boundary ──────────────────────────────────────────────────
 * Headless tests cannot read View pixels or a View's opacity, so the
 * ScrollArea exposes `onScrollbarVisibilityChange` (a real state callback,
 * not a test branch), `onThumbLayout`/`onTrackLayout` report the thumb and
 * track Views' REAL laid-out frames (Bounds), and the demos echo the
 * measured offset/content/viewport. The exact fade frame and the
 * antialiased pixels remain visual-only (a packaged-build CDP/visual
 * check); the cross-axis end-edge placement is proven by the frame
 * callbacks on non-square viewports.
 */

import type { AnimatedNode, Bounds, ScrollEvent, ScrollProps } from 'nsh'
import type { AnimatedColor } from '../../foundation/component-tokens'

import type { ScrollbarTokenContract } from './tokens'
import { cleanup, createAnimatedValue, effect, Scroll, signal, View } from 'nsh'
import { useCompTokens } from '../../foundation/component-tokens'
import { EASING_STANDARD } from '../../foundation/motion'
import { withAlpha } from '../../foundation/theme'
import { SCROLLBAR_TOKEN_NAME, SCROLLBAR_TOKENS } from './tokens'

import barData from './tokens.json'

export * from './tokens'

/**
 * The androidx defaults for the PURE exported `scrollbarThumbGeometry`
 * (it runs outside a component scope, so it cannot read the token tree).
 * The component passes `comp.scrollbar.thumb.*` explicitly; keep these in
 * sync with ./tokens.ts. The JSON keeps the behavior/provenance records.
 */
const B = barData as unknown as {
  thickness: number
  thumbMinLength: number
  thumbMaxLengthFraction: number
  mainAxisInset: number
  crossAxisInset: number
  fadeDurationMillis: number
  fadeDelayMillis: number
}

export type ScrollbarOrientation = 'vertical' | 'horizontal'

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
   * horizontal in LTR): `crossAxisSize - crossAxisInset - thickness`, so
   * its far edge sits `crossAxisInset` from the viewport's cross-axis end
   * edge. The renderer uses it as `left`/`top`; using a positive `right`
   * would double-apply the flip and land on the wrong edge.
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
  const content = finite(input.contentSize, 0)
  const viewport = finite(input.viewportSize, 0)
  const crossAxisSize = finite(input.crossAxisSize, 0)
  const thickness = Math.max(0, finite(input.thickness ?? B.thickness, B.thickness))
  const mainInset = Math.max(0, finite(input.mainAxisInset ?? B.mainAxisInset, B.mainAxisInset))
  const crossInset = Math.max(0, finite(input.crossAxisInset ?? B.crossAxisInset, B.crossAxisInset))
  const minLength = Math.max(0, finite(input.thumbMinLength ?? B.thumbMinLength, B.thumbMinLength))
  const maxFraction = Math.min(
    1,
    Math.max(0, finite(input.thumbMaxLengthFraction ?? B.thumbMaxLengthFraction, B.thumbMaxLengthFraction)),
  )

  // androidx: skip drawing unless content is STRICTLY greater than the
  // viewport and both sizes are valid.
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
  const thumbStart = mainInset + fraction * (trackLength - thumbLength)

  return {
    orientation,
    thickness,
    trackStart: mainInset,
    trackLength,
    thumbStart,
    thumbLength,
    crossStart: crossAxisSize - crossInset - thickness,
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
  onThumbLayout?: (frame: Bounds) => void
  /**
   * Reports the track's REAL laid-out frame when a track color draws it —
   * observational only.
   */
  onTrackLayout?: (frame: Bounds) => void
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
      // The androidx geometry rows are component tokens now; an explicit
      // prop still wins, and the pure resolver keeps its own fallbacks for
      // callers outside a component scope.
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
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID={geometry() === null
        ? undefined
        : props.testID}
      class={props.class}
      style={[
        {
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
              pointerEvents="none"
              style={{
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
  /** Reports the thumb's REAL laid-out frame (forwarded to Scrollbar). */
  onThumbLayout?: (frame: Bounds) => void
  /** Reports the track's REAL laid-out frame (forwarded to Scrollbar). */
  onTrackLayout?: (frame: Bounds) => void
  /**
   * Called whenever the scrollbar's effective visibility flips (a real
   * state callback usable by callers — the demos echo it in a caption).
   */
  onScrollbarVisibilityChange?: (visible: boolean) => void
}

/**
 * The real-scroll wrapper: nsh's `<Scroll>` plus the tracked, fading
 * non-interactive scrollbar overlay.
 */
export function ScrollArea(props: ScrollAreaProps) {
  // The fade timings are component tokens (comp.scrollbar.fade.*): bind the
  // same tree the visible Scrollbar binds so an override reaches the
  // real reveal/hide schedule.
  const tokens = useCompTokens<ScrollbarTokenContract>(
    SCROLLBAR_TOKEN_NAME,
    SCROLLBAR_TOKENS,
  )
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
        easing: EASING_STANDARD,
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

  return (
    <View
      testID={props.testID}
      class={props.class}
      onLayout={(b) => {
        const vertical = orientation() === 'vertical'
        const v = vertical ? b.size.height : b.size.width
        const cross = vertical ? b.size.width : b.size.height
        if (v > 0)
          viewportSize.set(v)
        if (cross > 0)
          crossAxisSize.set(cross)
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
          onLayout={(b) => {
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
