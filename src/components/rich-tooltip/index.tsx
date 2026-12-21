/**
 * MD3 rich tooltip: a multi-line pill (headline, body, optional inline link and
 * up to two actions) that a plain tooltip's wrapper attaches to wrapped content.
 *
 * The family is split by layer: `types` (props + the mounted pill's contract),
 * `data` (resolvers over the token tree), `layout` (pure placement math — the
 * pill's body and the persistent tooltip's outside strips), `model` (signals,
 * the reads they combine with and the effects that own the open slot, the
 * auto-hide timer and Escape) and one file per rendered layer (`anchor` = the
 * trigger wrapper, `pill` = the surface, `pill-text`, `link-row`,
 * `action-row`). This file composes those layers and preserves the public
 * surface.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Tooltip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/internal/BasicTooltip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/RichTooltipTokens.kt
 */

import type { ViewRef } from 'nsh'
import type { RichTooltipProps } from './types'

import { computed, Overlay, View, windowSize } from 'nsh'
import { RichTooltipAnchor } from './anchor'
import { richTooltipOutsideStrips } from './layout'
import { createRichTooltipModel } from './model'
import { RichTooltipPill } from './pill'
import { RICH_TOOLTIP_ANCHOR_GAP, RICH_TOOLTIP_WINDOW_MARGIN } from './placement'

export * from './placement'
export * from './tokens'
export type { RichTooltipAction, RichTooltipLink, RichTooltipProps } from './types'

/** A rich tooltip anchored to wrapped content, below and to the right (bottom-right) by default. */
export function RichTooltip(props: RichTooltipProps) {
  const model = createRichTooltipModel(props)
  const outsideStrips = computed(() => richTooltipOutsideStrips({
    persistent: model.persistent(),
    shown: model.shown(),
    anchor: model.anchorPage(),
    pill: model.pillPage(),
    window: windowSize(),
    testID: props.testID,
  }))

  // The pill's own ref: its measured frame feeds `pillPage`, which the strips are cut around.
  let pillNode: ViewRef | undefined
  const measurePill = () => {
    void pillNode?.measure().then((frame) => {
      if (frame !== null) {
        model.pillPage.set({
          x: frame.pagePosition.x,
          y: frame.pagePosition.y,
          width: frame.bounds.size.width,
          height: frame.bounds.size.height,
        })
      }
    })
  }

  return (
    // The pill is a SIBLING of the pressable wrapper, which hides its children on iOS.
    <View
      class={`relative ${props.class ?? ''}`}
      style={props.style}
      onLayout={() => model.measureWrapper()}
    >
      <RichTooltipAnchor model={model} />
      {outsideStrips()?.map(strip => (
        <View
          accessible={false}
          focusable={false}
          onPress={model.dismiss}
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
      {/* Caret pills stay in the anchor's box; the caret-less pill is an Overlay (no clipping),
          anchored to the trailing edge strip so its default is the parent's bottom-right corner. */}
      <If when={model.mounted() && props.caret != null}>
        <RichTooltipPill
          {...props}
          shown={model.shown()}
          announcement={model.announcement()}
          anchorMid={model.anchorMid()}
          onHide={model.dismiss}
          onActionFocus={model.actionFocus}
          onActionBlur={model.actionBlur}
          onLinkFocus={model.linkFocus}
          onLinkBlur={model.linkBlur}
          onPillRef={(node) => {
            pillNode = node
          }}
          onPillSize={measurePill}
          onExited={() => model.mounted.set(false)}
        />
      </If>
      <If when={model.mounted() && props.caret == null && model.cornerRef() != null}>
        <Overlay
          anchor={model.cornerRef() ?? null}
          placement="bottom"
          align="start"
          offset={RICH_TOOLTIP_ANCHOR_GAP}
          margin={RICH_TOOLTIP_WINDOW_MARGIN}
        >
          <RichTooltipPill
            {...props}
            portaled
            shown={model.shown()}
            announcement={model.announcement()}
            anchorMid={model.anchorMid()}
            onHide={model.dismiss}
            onActionFocus={model.actionFocus}
            onActionBlur={model.actionBlur}
            onLinkFocus={model.linkFocus}
            onLinkBlur={model.linkBlur}
            onPillRef={(node) => {
              pillNode = node
            }}
            onPillSize={measurePill}
            onExited={() => model.mounted.set(false)}
          />
        </Overlay>
      </If>
    </View>
  )
}
