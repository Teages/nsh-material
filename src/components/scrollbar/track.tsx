/**
 * The scrollbar's track layer: the full-length pill behind the thumb, drawn only for a caller
 * `trackColor` (the interactive bar's track is its hit surface instead: `./interactive-bar`).
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/Scrollbar.kt
 * - .agents/skills/material-design/references/foundations/writing/text-resizing.md
 */

import type { Bounds } from 'nsh'
import type { AnimatedColor } from '../../foundation/token/component-tokens'
import type { ScrollbarModel } from './model'

import { View } from 'nsh'
import { scrollbarBarStyle } from './layout'

/** What the visual-only track takes from the bar's props. */
export interface ScrollbarTrackRenderProps {
  trackColor?: AnimatedColor
  /** Reports the laid-out track frame relative to the viewport when the track is visible. */
  onTrackLayout?: (e: { bounds: Bounds }) => void
}

/**
 * Renders the track, or nothing when the caller passed no colour (`trackColor` undefined or
 * transparent). A render helper rather than a component: a component body runs once, which would
 * freeze the box, while a helper called from the bar's JSX expression re-runs with its reads.
 */
export function renderScrollbarTrack(model: ScrollbarModel, props: ScrollbarTrackRenderProps) {
  const geometry = model.geometry()
  const trackColor = props.trackColor
  if (geometry === null || trackColor === undefined || trackColor === 'transparent')
    return null
  return (
    <View
      onLayout={props.onTrackLayout}
      style={{
        ...scrollbarBarStyle(geometry, geometry.trackStart, geometry.trackLength),
        backgroundColor: trackColor,
      }}
    />
  )
}
