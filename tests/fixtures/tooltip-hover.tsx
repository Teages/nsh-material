/**
 * The plain tooltip's HOVER fixture (`tests/components/tooltip/tooltip.test.tsx`): the hover
 * `delay` read on the manual clock — a default-delay tile, a `delay={0}` tile, a second delayed
 * one for the hand-off between tooltips, a neutral wrapper around a real control (the press-down
 * cancel leaves the press to the control), and a pad for the pointer to leave to. The rich
 * tooltip's `./rich-tooltip-content.tsx` is the pattern.
 *
 * The pointer is the only channel in play (web): the tiles are plain, so no press of their own
 * and nothing to Tab to; the one control is the neutral row's, for the press-down case alone.
 */

import { mount, signal, Text, View } from 'nsh'
import { Button, Tooltip } from '../../src/index'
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

function TooltipHoverScreen() {
  // The neutral row's control counts its presses: the press a pointer going down makes is its own.
  const presses = signal(0)
  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      {/* 72dp above the row: room for the pill above every anchor (no flip below). */}
      <View
        style={{
          flexDirection: 'row',
          columnGap: 16,
          rowGap: 12,
          flexWrap: 'wrap',
          alignItems: 'center',
          paddingTop: 72,
          paddingLeft: 16,
          paddingRight: 16,
        }}
      >
        <Tooltip label="Delayed tip" testID="th-delay">
          <Tile id="th-delay-anchor" glyph="D" />
        </Tooltip>
        <Tooltip label="At once" delay={0} testID="th-now">
          <Tile id="th-now-anchor" glyph="N" />
        </Tooltip>
        <Tooltip label="Next tip" testID="th-next">
          <Tile id="th-next-anchor" glyph="X" />
        </Tooltip>
        <Tooltip label="Control tip" wrapper="neutral" testID="th-control">
          <Button
            variant="outlined"
            size="sm"
            label="Inside"
            testID="th-control-button"
            onPress={() => presses.update(n => n + 1)}
          />
        </Tooltip>
      </View>
      {/* The hover-out landing pad, clear of every pill. */}
      <View
        testID="th-away"
        style={{
          width: 96,
          height: 48,
          marginTop: 16,
          marginLeft: 16,
        }}
      />
      <Text testID="th-presses" style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}>
        {`presses:${presses()}`}
      </Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <TooltipHoverScreen />
  </BaselineTheme>
))
