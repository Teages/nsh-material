/**
 * LoadingIndicator's prop contracts: the standalone indicator and the contained variant.
 *
 * References:
 * - .agents/skills/material-design/references/components/loading-indicator/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/LoadingIndicator.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   LoadingIndicatorTokens.kt
 */

import type { AnimatedNode } from 'nsh'
import type { AnimatedColor } from '../../foundation/token/component-tokens'

export interface LoadingIndicatorProps {
  /** Square edge in points (default 48, clamped to 24–240); the morph draws at 38/48 of it. */
  size?: number
  /** Fill colour; defaults to the theme's `primary`. Canvas paint, so an animated colour binds. */
  color?: AnimatedColor
  /** Determinate progress 0..1 (clamped, NaN reports 0), or a native animated node the canvas morphs with on the UI thread; omit for the morph loop. */
  progress?: number | AnimatedNode
  testID?: string
  /** Announced name (default "Loading"); describe the purpose, not the component. */
  accessibilityLabel?: string
  /** Internal: the contained variant hides the inner canvas so its container is the one node. */
  accessibilityElementsHidden?: boolean
  /** Extra classes, merged after the indicator's own (later classes win). */
  class?: string
  style?: any
}

export interface ContainedLoadingIndicatorProps {
  /** Square edge in points (default 48, clamped to 24–240); the morph draws at 38/48 inside it. */
  size?: number
  /** Morphing shape colour; defaults to the theme's `onPrimaryContainer`. */
  color?: AnimatedColor
  /** Container fill; defaults to the theme's `primaryContainer`. */
  containerColor?: string
  /** Determinate progress 0..1 (clamped), or a native animated node the canvas morphs with on the UI thread; omit for the morph loop. */
  progress?: number | AnimatedNode
  testID?: string
  /** Announced name (default "Loading"); role and label ride the container. */
  accessibilityLabel?: string
  /** Extra classes, merged after the container's own (later classes win). */
  class?: string
  style?: any
}
