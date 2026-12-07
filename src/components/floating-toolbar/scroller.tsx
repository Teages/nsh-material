/**
 * The floating pill's scroll layer: `overflow: "scroll"` puts the whole segment run in a native Scroll
 * capped at the host's run.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingToolbar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/FloatingToolbarTokens.kt
 */

import type { RovingFocus } from '../../foundation/roving-focus'
import type { FloatingToolbarItem } from '../toolbar/action-model'
import type { FloatingToolbarModel } from './model'

import { Scroll, View } from 'nsh'
import { floatingToolbarScrollBox, floatingToolbarScrollRowBox } from './layout'
import { FloatingToolbarSegments } from './segments'

export function FloatingToolbarScroller(props: {
  model: FloatingToolbarModel
  roving: RovingFocus
  items: () => FloatingToolbarItem[]
}) {
  const m = props.model

  return (
    // FIXME(nsh): with `overflow="scroll"` item rings flip to the inset ring. The pill's
    // insets sit outside the Scroll (main axis floatingToolbarMainEndPad >= 11dp, cross
    // axis 8dp), so the Scroll's own edges are 0 and the ring hits the Scroll boundary
    // first. focus_ring.rs walks past `Kind::Scroll` without subtracting the scroll
    // offset, then judges against the pill's `overflow: hidden` (layout.ts:151) with
    // unscrolled coordinates, so even with the insets moved inside the ScrollRowBox a
    // tail item scrolled into view still flips inward: half the toolbar outward, half
    // inward. The M3 toolbars specs (specs.md:242-258) define toolbar buttons as icon
    // buttons with the outward ring; keep `outerOffset()` and wait for the engine fix
    // rather than hardening an `innerOffset`.
    <Scroll
      horizontal={m.horiz()}
      scrollbar={false}
      testID={m.props.testID
        ? `${m.props.testID}-scroller`
        : undefined}
      style={floatingToolbarScrollBox({
        horizontal: m.horiz(),
      })}
    >
      <View
        style={floatingToolbarScrollRowBox({
          horizontal: m.horiz(),
          betweenSpace: m.betweenSpace(),
        })}
      >
        <FloatingToolbarSegments model={m} roving={props.roving} items={props.items} />
      </View>
    </Scroll>
  )
}
