/**
 * The scrollbar's pure placement math: the overlay frame the bar sits in, and one bar's box on the
 * track (the transposition by axis and the pill radius). Numbers in, style objects out.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/Scrollbar.kt
 * - .agents/skills/material-design/references/foundations/writing/text-resizing.md
 */

import type { ViewStyle } from 'nsh'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { ScrollbarThumbGeometry } from './geometry'

/** The frame the bar draws in: the scroll viewport, pointer-transparent. */
export function scrollbarOverlayStyle(): ViewStyle {
  return {
    pointerEvents: 'none',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  }
}

/**
 * One bar's box: `start`/`length` run along the scroll axis, the cross axis sits at `crossStart`,
 * and the track and the thumb share the pill radius of their thickness.
 */
export function scrollbarBarStyle(
  geometry: ScrollbarThumbGeometry,
  start: number,
  length: number,
): ViewStyle {
  return {
    position: 'absolute',
    ...(geometry.orientation === 'vertical'
      ? {
          top: start,
          height: length,
          left: geometry.crossStart,
          width: geometry.thickness,
        }
      : {
          left: start,
          width: length,
          top: geometry.crossStart,
          height: geometry.thickness,
        }),
    borderRadius: geometry.thickness / 2,
  }
}

/**
 * The scroll host's keyboard focus ring: the sys focus indicator's thickness and outer offset in
 * `secondary`. `ScrollArea` makes the scroll host a Tab stop, so the ring is the keyboard cue.
 */
export function scrollAreaFocusRing(md: BaseTheme): ViewStyle {
  const thickness = md.sys.state.focusIndicator.thickness()
  const offset = md.sys.state.focusIndicator.outerOffset()
  if (thickness === null || offset === null)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: md.sys.color.secondary(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}
