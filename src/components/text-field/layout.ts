/**
 * The TextField family's pure placement math: the hub's padding table, the label and text
 * placements both variants rest on, and the outlined border path. Numbers in, style objects out.
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/OutlinedTextField.kt
 * - .agents/skills/material-implementation/source/androidx-material3/internal/TextFieldImpl.kt
 */

import type { AnimatedNode, CanvasRenderingContext2D, ViewStyle } from 'nsh'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { TextFieldFocusIndicator } from './colors'
import type { CornerRadii } from './geometry'
import type { TextFieldVariant } from './types'

// The hub's two measurements tables; token rows live in ./tokens.ts.
export const H_PADDING_NO_ICONS = 16
export const H_PADDING_WITH_ICONS = 12
export const ICON_TEXT_GAP = 16
/** androidx `PrefixSuffixTextPadding`: the 2dp between a prefix or suffix and the input text. */
export const AFFIX_TEXT_GAP = 2
/** The filled table's 'Top/bottom padding 8dp'. */
export const VERTICAL_PADDING = 8
/** Supporting row: 4dp top padding, 16dp counter gap, 16dp side padding. */
export const SUPPORTING_TOP_PADDING = 4
export const COUNTER_GAP = 16
export const SUPPORTING_H_PADDING = 16

/**
 * The content padding on the leading edge: 12dp beside a leading icon, else 16dp. Trailing is
 * `trailingPadding`: the hub's 'Left/right padding with icons 12dp' applies per side, so a lone
 * trailing (or error) icon squares only its own side — the label, input and supporting text keep
 * one 16dp start.
 */
export function leadingPadding(hasLeading: boolean): number {
  return hasLeading
    ? H_PADDING_WITH_ICONS
    : H_PADDING_NO_ICONS
}

/** The content padding on the trailing edge: 12dp beside a trailing icon, else 16dp. */
export function trailingPadding(hasTrailing: boolean): number {
  return hasTrailing
    ? H_PADDING_WITH_ICONS
    : H_PADDING_NO_ICONS
}

/**
 * How far into the content box the input text starts: past the leading icon and its gap. The
 * resting label starts there too — guidelines.md "Label text": label text is aligned with the
 * input text — while the floated label returns to the content padding, where the notch is cut. A
 * prefix never moves the label (androidx: "Prefix/suffix does not get applied to label"): hidden
 * while the field rests empty, it would only leave a gap. `gap` is the field's icon-text gap
 * (the baseline table's 16dp; the Expressive set's `gap.horizontal`).
 */
export function inputTextStart(leadingIconWidth: number | undefined, gap: number = ICON_TEXT_GAP): number {
  return leadingIconWidth === undefined
    ? 0
    : leadingIconWidth + gap
}

/** The label slot and the box it rests in. */
export interface LabelPlacement {
  /** The hub's container height (56dp, 48dp dense); the field's minimum. */
  containerHeight: number
  /** The container's top padding (8dp, 4dp dense): where the in-flow label slot starts. */
  verticalPadding: number
  /** The label slot's height: the populated line height (16dp). */
  slotHeight: number
}

/**
 * The translateY that centres the RESTING label on the container's centre line. The slot sits in
 * flow at the top padding and the idle body-large label is the populated text scaled by
 * `labelSize / labelPopulatedSize` (4/3) about its top-left corner, so a slot of `slotHeight`
 * paints `slotHeight × scale` tall: its centre lands on the container's centre when the slot moves
 * by `(containerHeight − 2 × padding) / 2 − slotHeight × scale / 2` (9.33dp at 56/8/16/4⁄3, the
 * same at 48/4). specs.md: 'Label alignment (unpopulated): Vertically centered'.
 */
export function labelRestShift(placement: LabelPlacement, scale: number): number {
  const { containerHeight, verticalPadding, slotHeight } = placement
  return (containerHeight - 2 * verticalPadding) / 2 - (slotHeight * scale) / 2
}

/**
 * The translateY that rests the FLOATED label where its variant puts it. Outlined: the slot's
 * centre sits on the top border (`y = 0`, so the 16dp line straddles it inside the notch —
 * androidx `endY = -labelHeight / 2`). Filled: the slot stays in the top padding (`8..24dp`,
 * androidx `labelEndY = topPadding`), the input row below it.
 */
export function labelFloatShift(placement: LabelPlacement, variant: TextFieldVariant): number {
  return variant === 'outlined'
    ? -(placement.verticalPadding + placement.slotHeight / 2)
    : 0
}

/** Where the input row's parts sit, relative to the row (which flows directly under the label slot). */
export interface TextPlacement extends LabelPlacement {
  /** The input text's line height (24dp): the row's height while the field is single-line. */
  inputLineHeight: number
  multiline: boolean
}

/**
 * The translateY of the text group (prefix, input, suffix) inside the row. The row flows at
 * `padding + slotHeight`; android places the input text as follows:
 * - Outlined, single-line: centred in the container (`Alignment.CenterVertically`), i.e. raised
 *   by the slot's lower half from the row: 16..40dp in the 56dp box whatever the label does.
 * - Outlined, multi-line: at the top padding of androidx's no-label table (16dp), the same rise.
 * - Filled, floated: below the label, `padding + slotHeight` = 24..48dp — no shift from the row.
 * - Filled, resting: androidx animates the text position with the label (`8 + lerp(24, 16)`),
 *   so the text starts half a slot lower than the row; nothing paints there (empty text, hidden
 *   affixes).
 */
export function textShift(placement: TextPlacement, variant: TextFieldVariant, progress: number): number {
  const { containerHeight, verticalPadding, slotHeight, inputLineHeight, multiline } = placement
  if (variant === 'outlined') {
    const top = multiline
      ? verticalPadding + slotHeight / 2
      : (containerHeight - inputLineHeight) / 2
    return top - (verticalPadding + slotHeight)
  }
  return (slotHeight / 2) * (1 - progress)
}

/**
 * The translateY of the leading and trailing icon slots. android centres both icons in the whole
 * container whatever the label or text does (`Alignment.CenterVertically.align(icon, height)`).
 * The row always flows a slot below the top padding (`padding + slotHeight`), so its centre sits
 * half a slot under the container's in both variants: the icons rise by that half, and the text
 * group takes `textShift` from the same row.
 */
export function iconShift(placement: LabelPlacement): number {
  return -placement.slotHeight / 2
}

/**
 * The secure field's visibility toggle focus ring: the text-field set publishes no
 * `focus.indicator` row, so the keyboard ring reads the sys rows — 3dp secondary, 2dp outside,
 * the same M3E cue buttons and FABs draw. A null sys row draws none.
 */
export function textFieldFocusRing(md: BaseTheme): ViewStyle {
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

/**
 * The M3 Expressive field's focus indicator as a container outline: the resolved
 * `focused.indicator.*` rows (3dp primary, the inner offset) drawn by the field box itself, which
 * is no focus stop — the Input inside is — so the model's `focused` signal switches it.
 */
export function focusIndicatorStyle(indicator: TextFieldFocusIndicator): ViewStyle {
  return {
    outlineWidth: indicator.width,
    outlineColor: indicator.color,
    outlineOffset: indicator.offset,
    outlineStyle: 'solid',
  }
}

/**
 * The outlined border path: the four per-corner arcs plus the label gap, drawn from the inset the
 * stroke centre sits at. A joined field that is not first omits its left edge: the seam's one
 * divider line is its neighbour's right stroke (see `seamEdges`).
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
    leftEdge: boolean
  },
): void {
  const { width, height, inset, corners, gapStart, sweepEnd, leftEdge } = args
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
  // A seam edge breaks the path here: the bottom stroke ends at the seam and the top one resumes
  // there, leaving the divider to the field on the left.
  if (leftEdge)
    cx.lineTo(x0, y0 + corners.borderTopLeftRadius)
  else
    cx.moveTo(x0, y0 + corners.borderTopLeftRadius)
  if (corners.borderTopLeftRadius > 0)
    cx.arcTo(x0, y0, x0 + corners.borderTopLeftRadius, y0, corners.borderTopLeftRadius)
  cx.lineTo(gapStart, y0)
}
