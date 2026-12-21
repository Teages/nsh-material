/**
 * The scrollbar family's public types: the bar's props, the scroll area's props and the metrics it
 * reports.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/Scrollbar.kt
 * - .agents/skills/material-design/references/foundations/writing/text-resizing.md
 */

import type { AnimatedNode, Bounds, ScrollProps } from 'nsh'
import type { AnimatedColor } from '../../foundation/token/component-tokens'

export type ScrollbarOrientation = 'vertical' | 'horizontal'

export type ScrollbarDirection = 'ltr' | 'rtl'

/** What both bars read: the scroll metrics and the geometry knobs (the tokens' rows). */
export interface ScrollbarMetricsProps {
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
  /** Thumb thickness (the token row: 4dp for the visual bar, 8dp for the interactive one). */
  thickness?: number
  /** Minimum thumb length (default 24dp). */
  thumbMinLength?: number
  /** Maximum thumb length as a fraction of the track (default 0.9). */
  thumbMaxLengthFraction?: number
  /** Main-axis track inset (default 2dp). */
  mainAxisInset?: number
  /** Cross-axis inset (the token row: 0dp for the visual bar, 2dp for the interactive one). */
  crossAxisInset?: number
}

/** The frame props both bars take. */
interface ScrollbarFrameProps {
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

export interface ScrollbarProps extends ScrollbarMetricsProps, ScrollbarFrameProps {
  /** Thumb color (default theme outline at 0.7 opacity). */
  thumbColor?: AnimatedColor
  /** Track color (default transparent). */
  trackColor?: AnimatedColor
}

/** The interactive thumb's interaction, the row its colour comes from (androidx `InteractiveScrollbarColors.thumbColor`). */
export type ScrollbarThumbInteraction = 'idle' | 'hover' | 'press' | 'drag'

/**
 * The interactive scrollbar's props: the same scroll metrics and geometry knobs as
 * `Scrollbar`, plus the press it takes and the colours of its states.
 */
export interface InteractiveScrollbarProps extends ScrollbarMetricsProps, ScrollbarFrameProps {
  /** Takes presses (default true). A disabled bar draws only and lets touches through. */
  disabled?: boolean
  /**
   * Scrolls the content to `offset` points along the axis, as a thumb drag or a track press
   * asks. Wire it to the scroll host (`ref.scrollTo({ y: offset, animated: false })`) and feed
   * the resulting `offset` back; without it the bar still shows its hover and press states.
   */
  onScrollTo?: (offset: number) => void
  /** Reports each change of the thumb's interaction. */
  onThumbInteractionChange?: (interaction: ScrollbarThumbInteraction) => void
  /** Idle thumb colour (default theme outline at the interactive thumb opacity). */
  thumbColor?: AnimatedColor
  /** Hovered thumb colour (default theme outline at the hovered thumb opacity). */
  hoveredThumbColor?: AnimatedColor
  /** Pressed thumb colour (default theme outline at the pressed thumb opacity). */
  pressedThumbColor?: AnimatedColor
  /** Dragged thumb colour (default theme outline at the pressed thumb opacity). */
  draggedThumbColor?: AnimatedColor
  /** Track colour (default transparent). */
  trackColor?: AnimatedColor
}

export interface ScrollAreaProps extends ScrollProps {
  /** Draw the custom scrollbar at all (default true). */
  showScrollbar?: boolean
  /**
   * The bar takes presses (default false: a visual-only bar): dragging the thumb scrolls the
   * content, pressing the track jumps to that position, and hovering the track keeps the bar
   * visible.
   */
  interactive?: boolean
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
