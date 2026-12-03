/**
 * Test fixture for tests/components/chip/chip-web-hit.test.tsx, the thing the playground cannot
 * hold: a real hit surface, because a step on a playground names one control and never asks what a
 * press reaches.
 *
 * The chip here is the NESTED case the family owns: an input chip with both a body action and a
 * separate remove, so two press hosts with two `hitSlop`s sit over each other (the chip's 32dp
 * container lifts to 48 with 8pt, the 18dp ✕ to the same target with 15pt) and the later drawn one
 * has to win where they overlap. A plain 40x40 neighbor sits 40pt to the right, clear of both.
 */

import { mount, signal, Text, View } from 'nsh'
import { Chip } from '../../src/index'
import { BaselineTheme } from './test-theme'

function HitProbe() {
  const body = signal(0)
  const remove = signal(0)
  const neighbor = signal(0)
  const area = signal(0)

  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View
        testID="area"
        onPress={() => area.update(n => n + 1)}
        style={{
          height: 300,
          paddingTop: 80,
          paddingLeft: 80,
          flexDirection: 'column',
          rowGap: 40,
          alignItems: 'flex-start',
        }}
      >
        <View style={{ flexDirection: 'row', columnGap: 40, alignItems: 'center' }}>
          <Chip
            variant="input"
            label="Apple"
            testID="chip"
            onPress={() => body.update(n => n + 1)}
            onDelete={() => remove.update(n => n + 1)}
          />
          <View
            testID="neighbor"
            role="button"
            accessibilityLabel="Neighbor"
            onPress={() => neighbor.update(n => n + 1)}
            style={{ width: 40, height: 40, backgroundColor: '#cccccc' }}
          />
        </View>
      </View>
      <View style={{ paddingLeft: 16, paddingTop: 8 }}>
        <Text testID="counts" style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}>
          {`body=${body()} remove=${remove()} neighbor=${neighbor()} area=${area()}`}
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
