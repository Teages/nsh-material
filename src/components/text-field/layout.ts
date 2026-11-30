/**
 * The TextField family's pure placement math: the hub's padding table, the content padding the
 * notch aligns with and the outlined border path. Numbers in, style objects out.
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/OutlinedTextField.kt
 * - .agents/skills/material-implementation/source/androidx-material3/internal/TextFieldImpl.kt
 */

import type { AnimatedNode, CanvasRenderingContext2D } from 'nsh'
import type { CornerRadii } from './geometry'

// The hub's two measurements tables; token rows live in ./tokens.ts.
export const H_PADDING_NO_ICONS = 16
export const H_PADDING_WITH_ICONS = 12
export const ICON_TEXT_GAP = 16
/** The filled table's 'Top/bottom padding 8dp'. */
export const VERTICAL_PADDING = 8
/** Centers the idle label slot in the 56dp box: (56 − 16)/2 − 8. */
export const LABEL_IDLE_SHIFT = 12
/** The label slot sits in flow permanently, so the input row counter-shifts. */
export const ROW_IDLE_SHIFT = 8
/** Supporting row: 4dp top padding, 16dp counter gap, 16dp side padding. */
export const SUPPORTING_TOP_PADDING = 4
export const COUNTER_GAP = 16
export const SUPPORTING_H_PADDING = 16
/** The floated label straddles the border: its 16dp line centers on the top edge. */
export const LABEL_FLOAT_SHIFT = -16

/** The content padding the input text and the notch start at: 12dp beside an icon, else 16dp. */
export function contentPadding(hasIcons: boolean): number {
  return hasIcons
    ? H_PADDING_WITH_ICONS
    : H_PADDING_NO_ICONS
}

/**
 * How far into the content box the input text starts: the leading icon and the prefix, each then
 * its gap. The resting label starts there too — guidelines.md "Label text": label text is aligned
 * with the input text — while the floated label returns to the content padding, where the notch is
 * cut. An absent slot costs nothing; an unmeasured one (0) is the prefix's first frame.
 */
export function inputTextStart(
  leadingIconWidth: number | undefined,
  prefixWidth: number | undefined,
): number {
  const slot = (width: number | undefined) => width === undefined
    ? 0
    : width + ICON_TEXT_GAP
  return slot(leadingIconWidth) + slot(prefixWidth)
}

/**
 * The outlined border path: the four per-corner arcs plus the label gap, drawn from the inset the
 * stroke centre sits at.
 */
export function outlinePath(
  cx: CanvasRenderingContext2D,
  args: {
    width: number
    height: number
    inset: number
    corners: CornerRadii
    gapStart: number
    sweepEnd: AnimatedNode
  },
): void {
  const { width, height, inset, corners, gapStart, sweepEnd } = args
  const x0 = inset
  const x1 = width - inset
  const y0 = inset
  const y1 = height - inset
  cx.beginPath()
  // From the gap's right edge clockwise back to its left: at t = 0 the edges meet
  // and the path is the complete border.
  cx.moveTo(sweepEnd, y0)
  cx.lineTo(x1 - corners.borderTopRightRadius, y0)
  if (corners.borderTopRightRadius > 0)
    cx.arcTo(x1, y0, x1, y0 + corners.borderTopRightRadius, corners.borderTopRightRadius)
  cx.lineTo(x1, y1 - corners.borderBottomRightRadius)
  if (corners.borderBottomRightRadius > 0)
    cx.arcTo(x1, y1, x1 - corners.borderBottomRightRadius, y1, corners.borderBottomRightRadius)
  cx.lineTo(x0 + corners.borderBottomLeftRadius, y1)
  if (corners.borderBottomLeftRadius > 0)
    cx.arcTo(x0, y1, x0, y1 - corners.borderBottomLeftRadius, corners.borderBottomLeftRadius)
  cx.lineTo(x0, y0 + corners.borderTopLeftRadius)
  if (corners.borderTopLeftRadius > 0)
    cx.arcTo(x0, y0, x0 + corners.borderTopLeftRadius, y0, corners.borderTopLeftRadius)
  cx.lineTo(gapStart, y0)
}
