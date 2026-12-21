/**
 * RichTooltip's pure placement math: the pill's anchor-relative body and the four outside-press
 * strips around the measured anchor+pill union. Numbers in, boxes out.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/guidelines.md
 *   §Rich tooltips (bottom-right default, avoid off-screen, 8dp adjustment steps)
 *
 * NOTE: the caret-less default below-right is the design page's placement (see ./placement.ts);
 * the in-anchor caret/leading frame stays anchor-relative by design.
 * - .agents/skills/material-implementation/source/androidx-material3/Tooltip.kt
 */

import type { ViewStyle } from 'nsh'
import type { TooltipCaretPlacement } from '../tooltip'
import type { RichTooltipFrame } from './placement'

import { tooltipPillPlacement } from '../tooltip'
import { RICH_TOOLTIP_ANCHOR_GAP } from './placement'

/** androidx `ActionLabelMinHeight` (36dp). */
export const ACTION_MIN_HEIGHT = 36

/**
 * The pill's body placement: the surrounding Overlay owns it while `portaled`, the caret's own edge
 * otherwise, and the plain below-anchor frame when there is no caret.
 */
export function richTooltipPillBody(input: {
  /** The surrounding Overlay places the pill; it stays in normal flow. */
  portaled?: boolean
  caret?: TooltipCaretPlacement
  /** The pill's half height, for the side placements' vertical centering. */
  halfHeight: number
}): { class: string, style: ViewStyle } {
  if (input.portaled)
    return { class: '', style: {} }
  if (input.caret != null) {
    return tooltipPillPlacement(input.caret, {
      align: 'leading',
      halfHeight: input.halfHeight,
    })
  }
  return {
    class: 'absolute top-full left-0 z-50',
    style: { marginTop: RICH_TOOLTIP_ANCHOR_GAP },
  }
}

/** One outside-press strip in page space. */
export interface RichTooltipStrip {
  left: number
  top: number
  width: number
  height: number
  /** Only the bottom strip carries the probe id. */
  testID?: string
}

/**
 * Four fixed strips around the anchor+pill union, so the anchor's toggle and the pill stay
 * pressable; a persistent tooltip is the only one that holds the screen.
 */
export function richTooltipOutsideStrips(input: {
  /** Interactive content with no explicit `autoHideMs` is persistent. */
  persistent: boolean
  shown: boolean
  anchor: RichTooltipFrame | undefined
  pill: RichTooltipFrame | undefined
  window: { width: number, height: number }
  testID?: string
}): RichTooltipStrip[] | null {
  if (!input.persistent || !input.shown)
    return null
  const anchor = input.anchor
  const pill = input.pill
  if (anchor === undefined || pill === undefined)
    return null
  const window = input.window
  const left = Math.min(anchor.x, pill.x)
  const top = Math.min(anchor.y, pill.y)
  const right = Math.max(anchor.x + anchor.width, pill.x + pill.width)
  const bottom = Math.max(anchor.y + anchor.height, pill.y + pill.height)
  const strips: RichTooltipStrip[] = []
  if (top > 0) {
    strips.push({
      left: 0,
      top: 0,
      width: window.width,
      height: top,
    })
  }
  if (bottom < window.height) {
    strips.push({
      left: 0,
      top: bottom,
      width: window.width,
      height: window.height - bottom,
      testID: input.testID
        ? `${input.testID}-catch`
        : undefined,
    })
  }
  if (left > 0) {
    strips.push({
      left: 0,
      top,
      width: left,
      height: bottom - top,
    })
  }
  if (right < window.width) {
    strips.push({
      left: right,
      top,
      width: window.width - right,
      height: bottom - top,
    })
  }
  return strips
}
