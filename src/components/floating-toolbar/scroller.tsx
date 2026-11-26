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
