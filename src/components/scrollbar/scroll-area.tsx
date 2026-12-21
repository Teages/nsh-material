/**
 * The scroll host: a native Scroll with the visual scrollbar overlaid on its viewport.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/Scrollbar.kt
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
import { scrollAreaFocusRing } from './layout'
import { createScrollAreaModel } from './model'
import { SCROLLBAR_TOKEN_NAME, SCROLLBAR_TOKENS } from './tokens'

/** Renders a native scroll view with a non-interactive scrollbar overlay. */
export function ScrollArea(props: ScrollAreaProps) {
  // nsh looks a context up once: bind the tokens and the theme in the body (the defaults keep it rendering).
  const tokens = useCompTokens<ScrollbarTokenContract>(
    SCROLLBAR_TOKEN_NAME,
    SCROLLBAR_TOKENS,
  )
  const md = useMaterialTheme()
  const model = createScrollAreaModel(props, tokens)
  const fade = createScrollbarFade({
    active: model.active,
    fade: model.fade,
    canShow: model.barShown,
    fadeEnabled: model.useFade,
    delayMillis: model.fadeDelay,
    durationMillis: model.fadeDuration,
    md,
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

  cleanup(() => fade.dispose())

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
        model.measureViewport(e.bounds)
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
        : null}
    </View>
  )
}
