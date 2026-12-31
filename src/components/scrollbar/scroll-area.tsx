/**
 * The scroll host: a native Scroll with the scrollbar overlaid on its viewport — the visual-only
 * bar by default, or (`interactive`) the one that takes presses: the frame hears the pointer's
 * hover over the bar and keeps it visible, and each press scrolls the host to the offset the bar
 * asks for.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/Scrollbar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/InteractiveScrollbar.kt
 * - .agents/skills/material-design/references/foundations/writing/text-resizing.md
 */

import type { GestureResponderEvent, ScrollRef } from 'nsh'
import type { ScrollbarTokenContract } from './tokens'
import type { ScrollAreaProps } from './types'

import { cleanup, effect, Scroll, View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { Scrollbar } from './bar'
import { createScrollbarFade } from './fade'
import { createScrollbarGesture } from './gesture'
import { InteractiveBar } from './interactive-bar'
import { scrollAreaFocusRing } from './layout'
import { createScrollAreaModel, createScrollbarModel } from './model'
import { SCROLLBAR_TOKEN_NAME, SCROLLBAR_TOKENS } from './tokens'

/** Renders a native scroll view with the scrollbar overlay (visual-only, or `interactive`). */
export function ScrollArea(props: ScrollAreaProps) {
  // nsh looks a context up once: bind the tokens and the theme in the body (the defaults keep it rendering).
  const tokens = useCompTokens<ScrollbarTokenContract>(
    SCROLLBAR_TOKEN_NAME,
    SCROLLBAR_TOKENS,
  )
  const md = useMaterialTheme()

  // TODO(nsh): clicks leave keyboard focus on the previous view — remove this touch
  // handler when Scroll focuses on pointer input without hiding accessible children.
  let scrollNode: ScrollRef | undefined
  const interactive = () => props.interactive === true
  // The gesture is created first so the model's derived `active` can read its `held()`:
  // it only calls the geometry once a pointer is actually captured or hovering.
  let model!: ReturnType<typeof createScrollAreaModel>
  let barModel!: ReturnType<typeof createScrollbarModel>
  const gesture = createScrollbarGesture({
    geometry: () => barModel.geometry(),
    contentSize: () => model.contentSize(),
    viewportSize: () => model.viewportSize(),
    pressable: () => model.pressable(),
    onScrollTo: (offset) => {
      const node = scrollNode
      if (!node)
        return
      // The thumb follows the pointer at once; the host's scroll event confirms the offset.
      model.offset.set(offset)
      node.scrollTo(props.horizontal === true
        ? { x: offset, animated: false }
        : { y: offset, animated: false })
    },
  })
  model = createScrollAreaModel(props, tokens, gesture.held)
  // The interactive bar reads THIS model's signals, so the thumb follows a scroll — and a
  // scroll the bar itself asks for — without the area rendering again.
  barModel = createScrollbarModel(props, tokens, model, 'interactive')
  const fade = createScrollbarFade({
    fade: model.fade,
    canShow: model.barShown,
    fadeEnabled: model.useFade,
    delayMillis: model.fadeDelay,
    durationMillis: model.fadeDuration,
    md,
    onReveal: model.markRevealed,
    onFadeOut: model.markFadedOut,
  })

  let lastVisible: boolean | undefined
  effect(() => {
    const next = model.visible()
    if (next !== lastVisible) {
      lastVisible = next
      props.onScrollbarVisibilityChange?.(next)
    }
  })

  effect(() => {
    props.onMetricsChange?.(model.metrics())
  })

  effect(() => {
    if (!model.useFade() && model.overflow())
      fade.hold()
  })

  // A hover or a press holds the interactive bar shown and lets it fade once over.
  let lastHeld: boolean | undefined
  effect(() => {
    if (!interactive()) {
      lastHeld = undefined
      return
    }
    const next = gesture.held()
    if (next === lastHeld)
      return
    lastHeld = next
    if (next)
      fade.show()
    else
      fade.release()
  })

  // The thumb may scroll under a pointer that stands still: its hover follows.
  effect(() => {
    if (!interactive())
      return
    barModel.geometry()
    gesture.refreshHover()
  })

  cleanup(() => fade.dispose())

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
        model.measureViewport(e.bounds)
        props.onLayout?.(e)
      }}
      // The frame hears the pointer over the bar even while the bar is too faded to be a hit
      // target: the hover shows it first (its `position` is in the viewport's coordinates).
      {...(interactive()
        ? gesture.viewportHoverProps
        : {})}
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
        accessibilityLabel={props.accessibilityLabel ?? 'Scrollable content'}
        focusVisibleStyle={scrollAreaFocusRing(md)}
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
          model.applyScroll(e)
          fade.reveal()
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
          onLayout={({ bounds }) => model.measureContent(bounds)}
          style={props.contentStyle}
          class={props.contentClass}
        >
          {props.children}
        </View>
      </Scroll>
      {props.showScrollbar !== false
        ? (
            interactive()
              ? (
                  <InteractiveBar
                    model={barModel}
                    gesture={gesture}
                    testID={props.scrollbarTestID}
                    trackColor={props.trackColor}
                    onThumbLayout={props.onThumbLayout}
                    onTrackLayout={props.onTrackLayout}
                    opacity={model.fade}
                  />
                )
              : (
                  <Scrollbar
                    offset={model.offset()}
                    contentSize={model.contentSize()}
                    viewportSize={model.viewportSize()}
                    crossAxisSize={model.crossAxisSize()}
                    orientation={model.orientation()}
                    direction={props.direction}
                    thickness={props.thickness}
                    thumbMinLength={props.thumbMinLength}
                    thumbMaxLengthFraction={props.thumbMaxLengthFraction}
                    mainAxisInset={props.mainAxisInset}
                    crossAxisInset={props.crossAxisInset}
                    opacity={model.fade}
                    onThumbLayout={props.onThumbLayout}
                    onTrackLayout={props.onTrackLayout}
                    thumbColor={props.thumbColor}
                    trackColor={props.trackColor}
                    testID={props.scrollbarTestID}
                  />
                )
          )
        : null}
    </View>
  )
}
