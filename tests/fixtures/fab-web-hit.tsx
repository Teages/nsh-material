/**
 * Test fixture for tests/components/fab/fab-web-hit.test.tsx, the smaller of the two things the
 * playgrounds cannot hold: a real hit surface, because a step on a playground names the subject and
 * never asks what a press outside its box reaches.
 *
 * A 40dp small FAB (`hitSlop` 4: the 48dp target) sits in a pressable area with 30pt of room above
 * and left of it, an 8pt gap to its right (so its 4pt ring clears the neighbor), and a plain
 * 40x40 neighbor beside it. Each control counts its own presses in a caption the test reads.
 */

import { mount, signal, Text, View } from 'nsh'
import { Fab } from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

function HitProbe() {
  const fab = signal(0)
  const neighbor = signal(0)
  const area = signal(0)

  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View
        testID="area"
        onPress={() => area.update(n => n + 1)}
        style={{
          height: 160,
          paddingTop: 60,
          paddingLeft: 60,
          flexDirection: 'row',
          columnGap: 8,
        }}
      >
        <Fab
          size="small"
          icon={testIcon('add')}
          accessibilityLabel="Small add"
          testID="fab"
          onPress={() => fab.update(n => n + 1)}
        />
        <View
          testID="neighbor"
          role="button"
          accessibilityLabel="Neighbor"
          onPress={() => neighbor.update(n => n + 1)}
          style={{ width: 40, height: 40, backgroundColor: '#cccccc' }}
        />
      </View>
      <View style={{ paddingLeft: 16, paddingTop: 8 }}>
        <Text testID="counts" style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}>
          {`fab=${fab()} neighbor=${neighbor()} area=${area()}`}
        </Text>
      </View>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <HitProbe />
  </BaselineTheme>
))
