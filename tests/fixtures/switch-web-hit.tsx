/**
 * Test fixture for tests/components/switch/switch-web-hit.test.tsx, the thing the playground cannot
 * hold: a real hit surface, because a step on a playground names the subject and never asks what a
 * press outside its box reaches.
 *
 * A controlled 52x32 switch (its 48dp target is 8pt on every side) with room around it and a plain
 * 40x40 neighbor 20pt to its right, plus a second switch under it for the drag rows. Both own their
 * state (a switch is controlled-only), so a press or a drag flips them and the captions count it.
 * The drag switch starts ON, so its rows only ever exercise moves past the pan responder's 20pt
 * claim (a 10pt move lands as a press on a real window, which is what made that row flaky).
 */

import { mount, signal, Text, View } from 'nsh'
import { Switch } from '../../src/index'
import { BaselineTheme } from './test-theme'

function HitProbe() {
  const first = signal(false)
  const second = signal(true)
  const a = signal(0)
  const b = signal(0)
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
        <View style={{ flexDirection: 'row', columnGap: 20, alignItems: 'center' }}>
          <Switch
            checked={first()}
            accessibilityLabel="Airplane"
            testID="sw"
            onChange={() => {
              first.update(v => !v)
              a.update(n => n + 1)
            }}
          />
          <View
            testID="neighbor"
            role="button"
            accessibilityLabel="Neighbor"
            onPress={() => neighbor.update(n => n + 1)}
            style={{ width: 40, height: 40, backgroundColor: '#cccccc' }}
          />
        </View>
        <Switch
          checked={second()}
          accessibilityLabel="Bluetooth"
          testID="sw-drag"
          onChange={() => {
            second.update(v => !v)
            b.update(n => n + 1)
          }}
        />
      </View>
      <View style={{ paddingLeft: 16, paddingTop: 8 }}>
        <Text testID="counts" style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}>
          {`a=${a()} b=${b()} neighbor=${neighbor()} area=${area()}`}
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
