/**
 * MD3 plain tooltip: a short single-line label pill on wrapped content, revealed by
 * long press/hover/focus, transient by default or `persistent` until dismissed.
 *
 * The family is split by layer: `types` (props + the mounted pill's contract), `layout` (pure
 * placement math — the caret's geometry, the pill's frame and the persistent pill's outside-press
 * strips), `data` (the token-tree resolver over the published layout rows), `model` (the reveal
 * signals, the shown/mounted pair, the anchor's measured frame and the effects that own the
 * transient timer, the delayed hover, the single open slot and Escape) and one file per rendered
 * layer (`anchor` = the trigger wrapper, `pill` = the surface, `caret` = the triangle). This file
 * composes those layers and preserves the public surface: the caret-less pill is an Overlay beside
 * the wrapper, the caret pill the wrapper's child, and a persistent pill's outside-press strips
 * sit over everything but the anchor.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tooltip.kt,internal/BasicTooltip.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/PlainTooltipTokens.kt
 */

import type { TooltipTokenContract } from './tokens'
import type { TooltipProps } from './types'

import { computed, Overlay, View, windowSize } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { TooltipAnchor } from './anchor'
import { TOOLTIP_WINDOW_MARGIN, tooltipOutsideStrips } from './layout'
import { createTooltipModel } from './model'
import { TooltipPill } from './pill'
import { TOOLTIP_TOKENS } from './tokens'

export { TooltipCaret } from './caret'
export {
  TOOLTIP_ANCHOR_GAP,
  TOOLTIP_CARET_HEIGHT,
  TOOLTIP_CARET_WIDTH,
  TOOLTIP_WINDOW_MARGIN,
  tooltipCaretGeometry,
  tooltipOutsideStrips,
  tooltipPillPlacement,
} from './layout'
export type { TooltipCaretGeometry, TooltipOutsideStrip, TooltipPageFrame } from './layout'
export { TOOLTIP_HOVER_DELAY_MS, TOOLTIP_TRANSIENT_MS } from './model'
export * from './tokens'
export type { TooltipCaretPlacement, TooltipProps } from './types'

/** The plain tooltip: a short label pill over wrapped content. */
export function Tooltip(props: TooltipProps) {
  const model = createTooltipModel(props)
  /** The plain Tooltip's own `md.comp.plain-tooltip.*` rows, bound to the nearest theme. */
  const tokens = useCompTokens<TooltipTokenContract>('plainTooltip', TOOLTIP_TOKENS)
  // A persistent pill's outside-press strips, around the measured anchor: mounted only while one
  // is up (a transient pill takes no press from the page), cut anew when the window changes.
  const outsideStrips = computed(() => tooltipOutsideStrips({
    shown: model.persistent() && model.shown(),
    anchor: model.anchorPage(),
    window: windowSize(),
    testID: props.testID,
  }))

  return (
    <>
      <TooltipAnchor model={model} />
      {/* Above the page (`zIndex` 60, past the caret pill's `z-50`) and transparent: a press anywhere
          but on the anchor or its content dismisses the persistent pill. The pill takes no pointer
          itself, so a press on it lands on the strip beneath. */}
      {outsideStrips()?.map(strip => (
        <View
          accessible={false}
          focusable={false}
          onPress={model.dismissOutside}
          testID={strip.testID}
          style={{
            position: 'fixed',
            left: strip.left,
            top: strip.top,
            width: strip.width,
            height: strip.height,
            zIndex: 60,
          }}
        />
      ))}
      {/* The caret-less pill is an Overlay BESIDE the wrapper, never inside it: no ancestor's
          `overflow: hidden` (a sheet's dock, an app bar, a card) clips it, it flips above or below
          and slides to stay inside the viewport, and its text is outside the wrapper's accessible
          name. A caret pill keeps its anchor-relative frame inside the wrapper (`./anchor`). */}
      <If when={model.mounted() && props.caret == null && model.anchorRef() != null}>
        <Overlay
          anchor={model.anchorRef() ?? null}
          placement="top"
          align="center"
          offset={tokens.gap.triggerTooltip()}
          margin={TOOLTIP_WINDOW_MARGIN}
        >
          <TooltipPill
            {...props}
            portaled
            shown={model.shown()}
            onPillRef={node => model.pillRef.set(node)}
            onExited={() => model.mounted.set(false)}
          />
        </Overlay>
      </If>
    </>
  )
}
