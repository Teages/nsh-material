/**
 * The scrollbar's thumb layer: the pill whose length and offset follow the scroll metrics.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/Scrollbar.kt
 * - .agents/skills/material-design/references/foundations/writing/text-resizing.md
 */

import type { ScrollbarModel } from './model'

import { View } from 'nsh'
import { scrollbarBarStyle } from './layout'

/**
 * Renders the thumb, or nothing while the content fits. A render helper rather than a component: a
 * component body runs once, which would freeze the box, while a helper called from the bar's JSX
 * expression re-runs with its reads.
 */
export function renderScrollbarThumb(model: ScrollbarModel) {
  const geometry = model.geometry()
  const testID = model.props.testID
  if (geometry === null)
    return null
  return (
    <View
      testID={testID !== undefined
        ? `${testID}-thumb`
        : undefined}
      onLayout={model.props.onThumbLayout}
      style={{
        ...scrollbarBarStyle(geometry, geometry.thumbStart, geometry.thumbLength),
        backgroundColor: model.thumbColor(),
      }}
    />
  )
}
