/**
 * The plain Tooltip's pure placement math: the caret's edge, inset and triangle per placement and
 * the pill's anchor-relative frame (none while an Overlay places it). Numbers in, boxes out.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tooltip.kt,internal/BasicTooltip.kt}
 */

import type { DimensionValue, ViewStyle } from 'nsh'
import type { TooltipCaretPlacement } from './types'

/** androidx `SpacingBetweenTooltipAndAnchor` (4dp): the pill's gap from the anchor, inline or portaled. */
export const TOOLTIP_ANCHOR_GAP = 4
/**
 * The portaled pill's distance from the viewport's edges, which it slides or flips to keep (an
 * engineering value: the hub publishes none — one 8dp house step, as the rich pill's margin).
 */
export const TOOLTIP_WINDOW_MARGIN = 8

/** androidx `TooltipDefaults.caretSize`: the base across the pill edge, the protrusion. */
export const TOOLTIP_CARET_WIDTH = 16
export const TOOLTIP_CARET_HEIGHT = 8

/** One placement's resolved caret: the pill edge it rides, the triangle, and the Canvas frame. */
export interface TooltipCaretGeometry {
  /** The anchor-facing pill edge; `start` puts the pill LEFT of the anchor, `end` right of it. */
  edge: 'bottom' | 'top' | 'trailing' | 'leading'
  base: number
  protrusion: number
  /** A negative edge inset sits the box on the edge line from outside. */
  inset: {
    left?: DimensionValue
    right?: DimensionValue
    top?: DimensionValue
    bottom?: DimensionValue
  }
  /** Numeric correction that centers the box when its along-edge inset is the "50%" percentage. */
  translate: { x: number, y: number }
}

/** One placement's caret geometry; `alongEdge` is the caret center's offset along the edge. */
export function tooltipCaretGeometry(
  placement: TooltipCaretPlacement,
  alongEdge?: number,
): TooltipCaretGeometry {
  const half = TOOLTIP_CARET_WIDTH / 2
  // A percentage inset places the box's EDGE, hence the −half translate.
  const along = (): {
    inset: DimensionValue
    translate: number
  } => (alongEdge == null
    ? { inset: '50%', translate: -half }
    : { inset: alongEdge - half, translate: 0 })
  switch (placement) {
    case 'below':
      return {
        edge: 'top',
        base: TOOLTIP_CARET_WIDTH,
        protrusion: TOOLTIP_CARET_HEIGHT,
        inset: { left: along().inset, top: -TOOLTIP_CARET_HEIGHT },
        translate: { x: along().translate, y: 0 },
      }
    case 'start':
      return {
        edge: 'trailing',
        base: TOOLTIP_CARET_WIDTH,
        protrusion: TOOLTIP_CARET_HEIGHT,
        inset: { top: along().inset, right: -TOOLTIP_CARET_HEIGHT },
        translate: { x: 0, y: along().translate },
      }
    case 'end':
      return {
        edge: 'leading',
        base: TOOLTIP_CARET_WIDTH,
        protrusion: TOOLTIP_CARET_HEIGHT,
        inset: { top: along().inset, left: -TOOLTIP_CARET_HEIGHT },
        translate: { x: 0, y: along().translate },
      }
    default:
      return {
        edge: 'bottom',
        base: TOOLTIP_CARET_WIDTH,
        protrusion: TOOLTIP_CARET_HEIGHT,
        inset: { left: along().inset, bottom: -TOOLTIP_CARET_HEIGHT },
        translate: { x: along().translate, y: 0 },
      }
  }
}

/**
 * One placement's pill frame: the facing 4dp gap plus side centering from the pill's half height —
 * or nothing at all while `portaled`, when the surrounding Overlay owns the frame and the pill
 * stays in normal flow.
 */
export function tooltipPillPlacement(
  placement: TooltipCaretPlacement | undefined,
  opts?: { align?: 'center' | 'leading', halfHeight?: number, portaled?: boolean },
): { class: string, style: ViewStyle } {
  if (opts?.portaled)
    return { class: '', style: {} }
  // NOTE: a caret pill mounts inside the anchor, and nsh orders `zIndex` among siblings only
  // (components/menu/surface.tsx) — the `z-50` here ranks the pill against the anchor's own children,
  // never against later content. A caller whose rows come after the anchor must lift the anchor's
  // container (date-picker/grid-weekdays.tsx), or its content paints over the tooltip.
  const gap = TOOLTIP_ANCHOR_GAP
  const center = {
    top: '50%' as const,
    transform: [
      { translateY: -(opts?.halfHeight ?? 0) },
    ],
  }
  switch (placement) {
    case 'below':
      return {
        class: `absolute top-full z-50 ${opts?.align === 'leading'
          ? 'left-0'
          : 'self-center'}`,
        style: { marginTop: gap },
      }
    case 'start':
      return {
        class: 'absolute right-full z-50',
        style: { ...center, marginRight: gap },
      }
    case 'end':
      return {
        class: 'absolute left-full z-50',
        style: { ...center, marginLeft: gap },
      }
    default:
      return {
        class: `absolute bottom-full z-50 ${opts?.align === 'leading'
          ? 'left-0'
          : 'self-center'}`,
        style: { marginBottom: gap },
      }
  }
}
