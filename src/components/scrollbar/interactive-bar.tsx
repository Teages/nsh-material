/**
 * The interactive scrollbar (androidx `interactiveScrollbar`): the bar that takes presses. Its
 * TRACK is the hit surface — the thin strip at the end edge, never the whole viewport, so a press
 * anywhere else still reaches the content — and the thumb rides inside it. A press on the thumb
 * grabs it, a press on the track jumps the content there, a hover keeps the bar visible.
 *
 * The pointer state machine is `./gesture`. This file holds the standalone component (the bar
 * over a caller's own scroll host, fed its metrics as props) and the overlay both it and
 * `ScrollArea` draw. Unlike the visual-only bar's render helpers, the overlay is a COMPONENT:
 * its track is a press's target and must stay ONE node while the metrics move it, and a helper
 * called from a child expression is run again — and its child replaced — by every scroll. So
 * only the bar's presence is a child expression (a computed boolean), and whatever follows the
 * metrics or the interaction is a prop of a node that stays.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/InteractiveScrollbar.kt
 * - .agents/skills/material-design/references/foundations/writing/text-resizing.md
 * NOTE: m3.material.io has no scrollbar page.
 */

import type { AnimatedNode, Bounds, ViewStyle } from 'nsh'
import type { AnimatedColor } from '../../foundation/token/component-tokens'
import type { ScrollbarGesture } from './gesture'
import type { ScrollbarModel } from './model'
import type { ScrollbarTokenContract } from './tokens'
import type { InteractiveScrollbarProps, ScrollbarThumbInteraction } from './types'

import { cleanup, computed, effect, View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { createScrollbarGesture } from './gesture'
import { scrollbarInteractiveFrameStyle, scrollbarThumbOnTrackStyle, scrollbarTrackStyle } from './layout'
import { createScrollbarModel, propsMetrics, scrollbarThumbColor } from './model'
import { scrollbarTrackBox } from './pointer'
import { SCROLLBAR_TOKEN_NAME, SCROLLBAR_TOKENS } from './tokens'

/** The colours the interactive bar draws with, each falling back to a token row. */
export interface InteractiveBarColors {
  thumbColor?: AnimatedColor
  hoveredThumbColor?: AnimatedColor
  pressedThumbColor?: AnimatedColor
  draggedThumbColor?: AnimatedColor
  trackColor?: AnimatedColor
}

/** What the interactive bar takes from the caller. */
export interface InteractiveBarProps extends InteractiveBarColors {
  model: ScrollbarModel
  gesture: ScrollbarGesture
  testID?: string
  class?: string
  style?: any
  /** Overlay opacity, from 0 to 1 (default 1). */
  opacity?: number | AnimatedNode
  /** Reports the laid-out thumb frame relative to the scroll viewport. */
  onThumbLayout?: (e: { bounds: Bounds }) => void
  /** Reports the laid-out track frame relative to the viewport. */
  onTrackLayout?: (e: { bounds: Bounds }) => void
  /**
   * The track's own mouse handlers, for a bar that hears its hover on the track itself (a bar
   * on its own; `position` is in the track's coordinates). A host whose frame hears the hover
   * instead (the scroll area, whose frame also covers a bar too faded to be a hit target) leaves
   * it out and binds `gesture.viewportHoverProps` on that frame.
   */
  trackHoverProps?: ScrollbarGesture['trackHoverProps']
}

/** The thumb's colour for its interaction: a drag over a press over a hover over the resting row. */
export function interactiveThumbColor(
  model: ScrollbarModel,
  interaction: ScrollbarThumbInteraction,
  colors: InteractiveBarColors,
): AnimatedColor {
  const rows = model.tokens.interactive.thumb
  switch (interaction) {
    case 'drag':
      return scrollbarThumbColor(rows.dragged, colors.draggedThumbColor)
    case 'press':
      return scrollbarThumbColor(rows.pressed, colors.pressedThumbColor)
    case 'hover':
      return scrollbarThumbColor(rows.hovered, colors.hoveredThumbColor)
    default:
      return scrollbarThumbColor(rows, colors.thumbColor)
  }
}

interface InteractiveTrackProps extends InteractiveBarColors {
  model: ScrollbarModel
  gesture: ScrollbarGesture
  testID?: string
  onThumbLayout?: (e: { bounds: Bounds }) => void
  onTrackLayout?: (e: { bounds: Bounds }) => void
  trackHoverProps?: ScrollbarGesture['trackHoverProps']
}

/**
 * The hit surface and the thumb riding it. The component's body runs once: the track's and the
 * thumb's styles follow the metrics and the interaction as props, so a press finds the same
 * node from the grant to the release however far the content scrolled under it.
 */
function InteractiveTrack(props: InteractiveTrackProps) {
  // A surface that goes away mid-press (the content came to fit, the bar was
  // switched off) cannot hear the release: the gesture ends as a cancelled one.
  cleanup(() => props.gesture.cancel())

  const trackStyle = (): ViewStyle => {
    const geometry = props.model.geometry()
    if (geometry === null)
      return {}
    return {
      ...scrollbarTrackStyle(geometry),
      backgroundColor: props.trackColor ?? props.model.tokens.track.color(),
      // A bar that takes no press (hidden or disabled) is no hit target either.
      pointerEvents: props.gesture.takesPresses()
        ? 'auto'
        : 'none',
    }
  }
  const thumbStyle = (): ViewStyle => {
    const geometry = props.model.geometry()
    if (geometry === null)
      return {}
    return {
      ...scrollbarThumbOnTrackStyle(geometry),
      backgroundColor: interactiveThumbColor(props.model, props.gesture.interaction(), props),
      // The thumb is the track's child, so a press on it is the track's own.
      pointerEvents: 'none',
    }
  }
  /** The thumb's frame in the viewport's coordinates, as the visual-only bar reports it too. */
  const reportThumbLayout = (e: { bounds: Bounds }) => {
    const geometry = props.model.geometry()
    const box = geometry === null
      ? { x: 0, y: 0 }
      : scrollbarTrackBox(geometry)
    props.onThumbLayout?.({
      bounds: {
        origin: { x: e.bounds.origin.x + box.x, y: e.bounds.origin.y + box.y },
        size: e.bounds.size,
      },
    })
  }
  const testID = props.testID
  return (
    <View style={scrollbarInteractiveFrameStyle()}>
      <View
        testID={testID !== undefined
          ? `${testID}-track`
          : undefined}
        onLayout={props.onTrackLayout}
        style={trackStyle()}
        {...props.gesture.responderProps}
        {...props.trackHoverProps}
      >
        <View
          testID={testID !== undefined
            ? `${testID}-thumb`
            : undefined}
          onLayout={reportThumbLayout}
          style={thumbStyle()}
        />
      </View>
    </View>
  )
}

/**
 * The interactive bar's overlay: the viewport frame at the bar's opacity, holding the track and
 * the thumb while the content overflows, nothing while it fits. Hidden from assistive
 * technology like the visual-only bar: the scroll host is what it operates.
 */
export function InteractiveBar(props: InteractiveBarProps) {
  // Only the bar's PRESENCE replaces the child below (a computed: it changes when the content
  // comes to fit or overflow, not on every point of a scroll).
  const shown = computed(() => props.model.geometry() !== null)
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID={shown()
        ? props.testID
        : undefined}
      class={props.class}
      style={[
        {
          ...scrollbarInteractiveFrameStyle(),
          opacity: props.opacity ?? 1,
        },
        props.style,
      ]}
    >
      {shown()
        ? (
            <InteractiveTrack
              model={props.model}
              gesture={props.gesture}
              testID={props.testID}
              thumbColor={props.thumbColor}
              hoveredThumbColor={props.hoveredThumbColor}
              pressedThumbColor={props.pressedThumbColor}
              draggedThumbColor={props.draggedThumbColor}
              trackColor={props.trackColor}
              onThumbLayout={props.onThumbLayout}
              onTrackLayout={props.onTrackLayout}
              trackHoverProps={props.trackHoverProps}
            />
          )
        : null}
    </View>
  )
}

/**
 * The interactive scrollbar over a caller's own scroll host: the scroll metrics come in as props
 * and each press reports the offset to scroll to through `onScrollTo` —
 * `ref.scrollTo({ y: offset, animated: false })` — whose result the host reports back through
 * `onScroll`. (`ScrollArea interactive` wires all of that itself.)
 */
export function InteractiveScrollbar(props: InteractiveScrollbarProps) {
  // nsh looks a context up once: bind the tokens in the body (the defaults keep it rendering).
  const tokens = useCompTokens<ScrollbarTokenContract>(
    SCROLLBAR_TOKEN_NAME,
    SCROLLBAR_TOKENS,
  )
  const model = createScrollbarModel(props, tokens, propsMetrics(props), 'interactive')
  const gesture = createScrollbarGesture({
    geometry: model.geometry,
    contentSize: () => props.contentSize,
    viewportSize: () => props.viewportSize,
    pressable: () => props.disabled !== true,
    onScrollTo: offset => props.onScrollTo?.(offset),
    onThumbInteractionChange: interaction => props.onThumbInteractionChange?.(interaction),
  })
  // The thumb may scroll under a pointer that stands still (a wheel): its hover follows.
  effect(() => {
    model.geometry()
    gesture.refreshHover()
  })

  return (
    <InteractiveBar
      model={model}
      gesture={gesture}
      testID={props.testID}
      class={props.class}
      style={props.style}
      opacity={props.opacity}
      thumbColor={props.thumbColor}
      hoveredThumbColor={props.hoveredThumbColor}
      pressedThumbColor={props.pressedThumbColor}
      draggedThumbColor={props.draggedThumbColor}
      trackColor={props.trackColor}
      onThumbLayout={props.onThumbLayout}
      onTrackLayout={props.onTrackLayout}
      // The track hears the hover itself: its `position` is in its own box.
      trackHoverProps={gesture.trackHoverProps}
    />
  )
}
