/**
 * Test fixture for tests/components/button/icon-button-web-hit.test.tsx, the thing the playgrounds
 * cannot hold: a real hit surface, because a step on a playground names the subject and never asks
 * what a press outside its box reaches.
 *
 * Two icon buttons, both under the 48dp target so both carry `hitSlop`: a 40x40 `sm` (4pt on every
 * side) and a 28x32 `xs`/narrow (10pt on every side, the two-axis lift specs.md asks for). Each has
 * room around it and counts its own presses; a plain 40x40 neighbor sits 8pt from the `sm` one so a
 * ring press cannot reach it.
 */

import { mount, signal, Text, View } from 'nsh'
import { IconButton } from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

function HitProbe() {
  const sm = signal(0)
  const xs = signal(0)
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
          <IconButton
            icon={testIcon('favorite')}
            accessibilityLabel="Small favorite"
            testID="ib"
            onPress={() => sm.update(n => n + 1)}
          />
          <View
            testID="neighbor"
            role="button"
            accessibilityLabel="Neighbor"
            onPress={() => neighbor.update(n => n + 1)}
            style={{ width: 40, height: 40, backgroundColor: '#cccccc' }}
          />
        </View>
        <IconButton
          size="xs"
          width="narrow"
          variant="filled"
          icon={testIcon('add')}
          accessibilityLabel="Extra small add"
          testID="ib-xs"
          onPress={() => xs.update(n => n + 1)}
        />
      </View>
      <View style={{ paddingLeft: 16, paddingTop: 8 }}>
        <Text testID="counts" style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}>
          {`sm=${sm()} xs=${xs()} neighbor=${neighbor()} area=${area()}`}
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
