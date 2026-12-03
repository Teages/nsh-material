/**
 * Test fixture for tests/components/checkbox/checkbox-web-hit.test.tsx, the thing the playground
 * cannot hold: a real hit surface, because a step on a playground names the subject and never asks
 * what a press outside its box reaches.
 *
 * An unlabelled checked box (40x40 circle, `hitSlop` 4 for the 48dp target) with room around it and
 * a plain 40x40 neighbor 8pt to its right, plus the labelled 48dp row under it. Each control counts
 * the changes it asked for, so the caption says who a press reached.
 */

import { mount, signal, Text, View } from 'nsh'
import { Checkbox } from '../../src/index'
import { BaselineTheme } from './test-theme'

function HitProbe() {
  const box = signal(0)
  const row = signal(0)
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
        <View style={{ flexDirection: 'row', columnGap: 8 }}>
          <Checkbox
            checked
            accessibilityLabel="Favorite"
            testID="cb"
            onChange={() => box.update(n => n + 1)}
          />
          <View
            testID="neighbor"
            role="button"
            accessibilityLabel="Neighbor"
            onPress={() => neighbor.update(n => n + 1)}
            style={{ width: 40, height: 40, backgroundColor: '#cccccc' }}
          />
        </View>
        <Checkbox
          label="Accept terms"
          testID="cb-row"
          onChange={() => row.update(n => n + 1)}
        />
      </View>
      <View style={{ paddingLeft: 16, paddingTop: 8 }}>
        <Text testID="counts" style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}>
          {`box=${box()} row=${row()} neighbor=${neighbor()} area=${area()}`}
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
