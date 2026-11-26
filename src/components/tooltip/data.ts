/**
 * The plain Tooltip's resolver over its token tree: the pill's frame (its measurements and its
 * container corner).
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/Tooltip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/PlainTooltipTokens.kt
 */

import type { ViewStyle } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { TooltipTokenContract } from './tokens'
import { cornerRadiusFrom } from '../../foundation/token/read'

/**
 * Hub "Plain tooltip measurements" (24dp, 8dp padding) plus androidx `TooltipMinWidth` (40dp).
 *
 * NOTE: no source publishes the measurements as rows (24dp height, 8/4 padding, 40dp min width), so
 * they are renderer constants in ./data.ts.
 */
export const TOOLTIP_MIN_HEIGHT = 24
export const TOOLTIP_MIN_WIDTH = 40
export const TOOLTIP_PADDING_H = 8
export const TOOLTIP_PADDING_V = 4

/** The pill's frame minus its background and anchor gap (4 + the 16 body-small line + 4 = 24dp). */
export function tooltipPillFrame(
  md: BaseTheme,
  tokens: ComponentTokenTree<TooltipTokenContract>,
): ViewStyle {
  return {
    minHeight: TOOLTIP_MIN_HEIGHT,
    minWidth: TOOLTIP_MIN_WIDTH,
    paddingLeft: TOOLTIP_PADDING_H,
    paddingRight: TOOLTIP_PADDING_H,
    paddingTop: TOOLTIP_PADDING_V,
    paddingBottom: TOOLTIP_PADDING_V,
    borderRadius: cornerRadiusFrom(md, tokens.container.shape(), TOOLTIP_MIN_HEIGHT),
  }
}
