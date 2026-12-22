/**
 * The plain Tooltip's resolver over its token tree: the pill's frame (its published floor and cap
 * constraints, its padding and its container corner).
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/specs.md (§Tokens & specs)
 * - .agents/skills/material-implementation/source/androidx-material3/Tooltip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/PlainTooltipTokens.kt
 */

import type { ViewStyle } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { TooltipTokenContract } from './tokens'
import { cornerRadiusFrom } from '../../foundation/token/read'

/**
 * The pill's frame minus its background and anchor gap: every measurement is the component's own
 * `md.comp.plain-tooltip.*` row (androidx `sizeIn(40, max, 24, max)` + the content padding).
 *
 * The caps are the frame's, as in androidx: the label wraps inside `max-width` where its room
 * allows it (a portaled pill), and nothing clips what outruns `max-height`.
 */
export function tooltipPillFrame(
  md: BaseTheme,
  tokens: ComponentTokenTree<TooltipTokenContract>,
): ViewStyle {
  return {
    minWidth: tokens.minWidth(),
    maxWidth: tokens.maxWidth(),
    minHeight: tokens.minHeight(),
    maxHeight: tokens.maxHeight(),
    paddingLeft: tokens.padding.horizontal(),
    paddingRight: tokens.padding.horizontal(),
    paddingTop: tokens.padding.vertical(),
    paddingBottom: tokens.padding.vertical(),
    borderRadius: cornerRadiusFrom(md, tokens.container.shape(), tokens.minHeight()),
  }
}
