/**
 * MD3 plain tooltip: a short single-line label pill on wrapped content, revealed by
 * long press/hover/focus.
 *
 * The family is split by layer: `types` (props + the mounted pill's contract), `layout` (pure
 * placement math — the caret's geometry and the pill's frame), `data` (the token-tree resolver and
 * the measurements no source publishes as rows), `model` (the reveal signals, the shown/mounted
 * pair and the effects that own the transient timer, the delayed hover, the single open slot and
 * Escape) and one file per rendered layer (`anchor` = the trigger wrapper, `pill` = the surface,
 * `caret` = the triangle). This file composes those layers and preserves the public surface: the
 * caret-less pill is an Overlay beside the wrapper, the caret pill the wrapper's child.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tooltip.kt,internal/BasicTooltip.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/PlainTooltipTokens.kt
 */

import type { TooltipProps } from './types'

import { Overlay } from 'nsh'
import { TooltipAnchor } from './anchor'
import { TOOLTIP_ANCHOR_GAP, TOOLTIP_WINDOW_MARGIN } from './layout'
import { createTooltipModel } from './model'
import { TooltipPill } from './pill'

export { TooltipCaret } from './caret'
export {
  TOOLTIP_ANCHOR_GAP,
  TOOLTIP_CARET_HEIGHT,
  TOOLTIP_CARET_WIDTH,
  TOOLTIP_WINDOW_MARGIN,
  tooltipCaretGeometry,
  tooltipPillPlacement,
} from './layout'
export type { TooltipCaretGeometry } from './layout'
export { TOOLTIP_HOVER_DELAY_MS, TOOLTIP_TRANSIENT_MS } from './model'
export * from './tokens'
export type { TooltipCaretPlacement, TooltipProps } from './types'

/** The plain tooltip: a short label pill over wrapped content. */
export function Tooltip(props: TooltipProps) {
  const model = createTooltipModel(props)
  return (
    <>
      <TooltipAnchor model={model} />
      {/* The caret-less pill is an Overlay BESIDE the wrapper, never inside it: no ancestor's
          `overflow: hidden` (a sheet's dock, an app bar, a card) clips it, it flips above or below
          and slides to stay inside the viewport, and its text is outside the wrapper's accessible
          name. A caret pill keeps its anchor-relative frame inside the wrapper (`./anchor`). */}
      <If when={model.mounted() && props.caret == null && model.anchorRef() != null}>
        <Overlay
          anchor={model.anchorRef() ?? null}
          placement="top"
          align="center"
          offset={TOOLTIP_ANCHOR_GAP}
          margin={TOOLTIP_WINDOW_MARGIN}
        >
          <TooltipPill
            {...props}
            portaled
            shown={model.shown()}
            onExited={() => model.mounted.set(false)}
          />
        </Overlay>
      </If>
    </>
  )
}
