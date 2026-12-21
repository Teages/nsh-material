/**
 * The plain tooltip's CLIPPING fixture (`tests/components/tooltip/tooltip.test.tsx`): a caret-less
 * and a caret pill over anchors at the window's top-right corner, inside a box that clips
 * (`overflow: hidden`) — the side sheet's close button's situation (issues/side-sheets.md #2: the
 * dock clips its body, and the close button sits at the trailing edge). The caret-less pill is an
 * Overlay placed against the window: not cut, inside the window. The caret pill keeps its
 * anchor-relative frame inside the box and is cut — the control that proves the box clips and the
 * corner overflows.
 *
 * The pointer channel is the only one in play (web), so the rows are plain tiles: no press of
 * their own, nothing to Tab to.
 */

import { mount, Text, View } from 'nsh'
import { Tooltip } from '../../src/index'
import { BaselineTheme } from './test-theme'

/** A 48×48 anchor tile. */
function Tile(props: { id: string, glyph: string }) {
  return (
    <View
      testID={props.id}
      class="h-12 w-12 items-center justify-center"
      style={{ borderRadius: 8, backgroundColor: '#e8e0e8' }}
    >
      <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>{props.glyph}</Text>
    </View>
  )
}

function TooltipClipScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      {/* The clipping box at the window's top-right corner: the tiles centered in a 72dp-high box
          (12dp above each — less than the 24dp pill and its 4dp gap), the caret-less one at the
          trailing edge, 12dp in. A pill above either tile would start at −16. */}
      <View
        testID="tc-box"
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          height: 72,
          flexDirection: 'row',
          alignItems: 'center',
          columnGap: 16,
          paddingRight: 12,
          overflow: 'hidden',
        }}
      >
        <Tooltip label="Caret pill" caret="above" testID="tc-caret">
          <Tile id="tc-caret-anchor" glyph="C" />
        </Tooltip>
        <Tooltip label="Overlay pill" testID="tc-plain">
          <Tile id="tc-plain-anchor" glyph="O" />
        </Tooltip>
      </View>
      {/* Somewhere else for the pointer to go, clear of the box and of a pill flipped below it. */}
      <View
        testID="tc-away"
        style={{
          position: 'absolute',
          top: 240,
          left: 16,
          width: 96,
          height: 48,
        }}
      />
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <TooltipClipScreen />
  </BaselineTheme>
))
