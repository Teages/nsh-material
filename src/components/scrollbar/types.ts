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
