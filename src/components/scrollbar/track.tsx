/**
 * The scrollbar's track layer: the full-length pill behind the thumb, drawn only for a caller
 * `trackColor`.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/Scrollbar.kt
 * - .agents/skills/material-design/references/foundations/writing/text-resizing.md
 */

import type { ScrollbarModel } from './model'

import { View } from 'nsh'
import { scrollbarBarStyle } from './layout'

/**
 * Renders the track, or nothing when the caller passed no colour (`trackColor` undefined or
 * transparent). A render helper rather than a component: a component body runs once, which would
 * freeze the box, while a helper called from the bar's JSX expression re-runs with its reads.
 */
export function renderScrollbarTrack(model: ScrollbarModel) {
  const geometry = model.geometry()
  const trackColor = model.props.trackColor
  if (geometry === null || trackColor === undefined || trackColor === 'transparent')
    return null
  return (
    <View
      onLayout={model.props.onTrackLayout}
      style={{
        ...scrollbarBarStyle(geometry, geometry.trackStart, geometry.trackLength),
        backgroundColor: trackColor,
      }}
    />
  )
}
