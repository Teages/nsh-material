/**
 * The TextField family's pure value math: the connected per-corner radii, the container's corner
 * set, the fixed text-area height and the outlined border notch. Numbers in, numbers out — no
 * props, tokens or signals.
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/OutlinedTextField.kt
 * - .agents/skills/material-implementation/source/androidx-material3/internal/TextFieldImpl.kt
 */

import type { ConnectedEdge, TextFieldVariant } from './types'

/** Per-corner radii of one field box (the engine's camelCase style keys). */
export interface CornerRadii {
  borderTopLeftRadius: number
  borderTopRightRadius: number
  borderBottomLeftRadius: number
  borderBottomRightRadius: number
}

/** The per-corner radii a connected edge gets from a base radius r. */
export function connectedCornerRadii(connected: ConnectedEdge | undefined, r: number): CornerRadii {
  switch (connected) {
    case 'start':
      return {
        borderTopLeftRadius: r,
        borderTopRightRadius: 0,
        borderBottomLeftRadius: r,
        borderBottomRightRadius: 0,
      }
    case 'end':
      return {
        borderTopLeftRadius: 0,
        borderTopRightRadius: r,
        borderBottomLeftRadius: 0,
        borderBottomRightRadius: r,
      }
    case 'middle':
      return {
        borderTopLeftRadius: 0,
        borderTopRightRadius: 0,
        borderBottomLeftRadius: 0,
        borderBottomRightRadius: 0,
      }
    default:
      return {
        borderTopLeftRadius: r,
        borderTopRightRadius: r,
        borderBottomLeftRadius: r,
        borderBottomRightRadius: r,
      }
  }
}

/**
 * The container's per-corner radii: the hub's extra-small corner, squared at a joined seam, with
 * the filled variant's bottom corners squared (its hub row is `extra-small.top`).
 */
export function containerCorners(
  variant: TextFieldVariant,
  radius: number,
  connected?: ConnectedEdge,
): CornerRadii {
  const radii = connectedCornerRadii(connected, radius)
  // Engine per-corner keys: only these camelCase names reach the DOM — the short forms are
  // warned-and-dropped at runtime (nsh-core style.rs whitelist).
  return variant === 'outlined'
    ? radii
    : { ...radii, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }
}

/**
 * The vertical edges a joined field strokes. A seam carries ONE divider line, and it belongs to
 * the field on its left: every field strokes its right edge, and a field that is not first omits
 * its left (its neighbour's stroke is the divider). Overlapping two complete borders instead
 * would paint a 2dp seam at rest and a 5dp one focused, as the strokes widen together.
 */
export function seamEdges(connected: ConnectedEdge | undefined): { left: boolean, right: boolean } {
  return {
    left: connected === undefined || connected === 'start',
    right: true,
  }
}

/** 'Left/right padding populated label text 4dp' (also the outline cutout pad). */
const NOTCH_PADDING = 4

/** The fixed text-area height: rows at the input's line height plus the vertical padding. */
export function textAreaHeight(lineHeight: number, rows: number, verticalPadding: number): number {
  const n = Number.isFinite(rows)
    ? Math.max(1, Math.floor(rows))
    : 1
  return n * lineHeight + 2 * verticalPadding
}

/**
 * The outlined notch: the gap's edges on the top border run. The gap starts 4dp left of the floated
 * label's text (guidelines align it with the input text); `progress` sweeps it open (0 = closed).
 */
export function notchGeometry(
  contentPadding: number,
  labelWidth: number,
  progress: number,
  fieldWidth: number = Infinity,
): { gapStart: number, gapEnd: number, gapWidth: number } {
  const pad = NOTCH_PADDING
  // A zero-width (unmeasured) label never opens the notch — androidx's `if (labelWidth > 0f)` guard.
  const full = labelWidth > 0
    ? Math.max(0, labelWidth + pad * 2)
    : 0
  const gapEnd = Math.min(
    Math.max(0, Math.min(contentPadding - pad, fieldWidth)) + full * Math.max(0, Math.min(1, progress)),
    fieldWidth,
  )
  const gapStart = Math.max(0, Math.min(contentPadding - pad, fieldWidth))
  return { gapStart, gapEnd, gapWidth: gapEnd - gapStart }
}
