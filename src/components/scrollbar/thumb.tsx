/**
 * The scrollbar's thumb layer: the pill whose length and offset follow the scroll metrics.
 *
 * The visual-only bar's thumb is a sibling of its track, placed in the viewport frame; the
 * interactive bar's thumb rides INSIDE its track (`./interactive-bar`), so a press on it is the
 * track's own.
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

/** What the visual-only thumb takes from the bar's props. */
export interface ScrollbarThumbRenderProps {
  thumbColor: AnimatedColor
  /** Reports the laid-out thumb frame relative to the scroll viewport. */
  onThumbLayout?: (e: { bounds: Bounds }) => void
  testID?: string
}

/**
 * Renders the thumb, or nothing while the content fits. A render helper rather than a component: a
 * component body runs once, which would freeze the box, while a helper called from the bar's JSX
 * expression re-runs with its reads.
 */
export function renderScrollbarThumb(model: ScrollbarModel, props: ScrollbarThumbRenderProps) {
  const geometry = model.geometry()
  if (geometry === null)
    return null
  return (
    <View
      testID={props.testID !== undefined
        ? `${props.testID}-thumb`
        : undefined}
      onLayout={props.onThumbLayout}
      style={{
        ...scrollbarBarStyle(geometry, geometry.thumbStart, geometry.thumbLength),
        backgroundColor: props.thumbColor,
      }}
    />
  )
}
