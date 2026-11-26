/**
 * MD3 plain tooltip: a short single-line label pill on wrapped content, revealed by
 * long press/hover/focus.
 *
 * The family is split by layer: `types` (props + the mounted pill's contract), `layout` (pure
 * placement math — the caret's geometry and the pill's frame), `data` (the token-tree resolver and
 * the measurements no source publishes as rows), `model` (the reveal signals, the shown/mounted
 * pair and the effects that own the transient timer, the single open slot and Escape) and one file
 * per rendered layer (`anchor` = the trigger wrapper, `pill` = the surface, `caret` = the
 * triangle). This file composes those layers and preserves the public surface.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tooltip.kt,internal/BasicTooltip.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/PlainTooltipTokens.kt
 */

import type { TooltipProps } from './types'

import { TooltipAnchor } from './anchor'
import { createTooltipModel } from './model'

export { TooltipCaret } from './caret'
export { TOOLTIP_CARET_HEIGHT, TOOLTIP_CARET_WIDTH, tooltipCaretGeometry, tooltipPillPlacement } from './layout'
export type { TooltipCaretGeometry } from './layout'
export { TOOLTIP_TRANSIENT_MS } from './model'
export * from './tokens'
export type { TooltipCaretPlacement, TooltipProps } from './types'

/** The plain tooltip: a short label pill over wrapped content. */
export function Tooltip(props: TooltipProps) {
  const model = createTooltipModel(props)
  return <TooltipAnchor model={model} />
}
