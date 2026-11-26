/**
 * Fixed-row layout fixture for `tests/components/tabs/tabs.test.tsx`: the
 * widest-tab cap and start/center alignment exposed through each row's real
 * tab positions, plus a constrained long label whose measured height proves
 * the single-line ellipsis treatment.
 */

import type { TabPosition } from '../../src/index'

import { mount, signal, Text, View } from 'nsh'
import { Tabs } from '../../src/index'
import { BaselineTheme } from './test-theme'

const longHeight = signal(0)

const items = [
  { id: 'home', label: 'Home' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'profile', label: 'Profile' },
]

function positionText(tag: string, positions: TabPosition[]): string {
  return `${tag}:${positions.map(p => `${p.id}@${Math.round(p.x)}+${Math.round(p.width)}`).join(',')}`
}

function TabsLayoutScreen() {
  return (
    <View style={{ padding: 16, rowGap: 12, backgroundColor: '#ffffff' }}>
      <View style={{ width: 180 }}>
        <Tabs
          items={[
            { id: 'long', label: 'A very long tab label that must not wrap onto a second line' },
          ]}
          value="long"
          onLabelLayout={(id, bounds) => {
            if (id === 'long')
              longHeight.set(bounds.size.height)
          }}
          testID="tlong"
        />
      </View>
      <Text testID="tlong-status" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`label height: ${Math.round(longHeight())}`}
      </Text>

      <View style={{ width: 360 }}>
        <Tabs
          items={items}
          value="home"
          align="start"
          testID="tfix-start"
          indicator={({ tabPositions }) => (
            <Text testID="tfix-start-pos" style={{ fontSize: 10, lineHeight: 14, color: '#000000' }}>
              {positionText('start', tabPositions)}
            </Text>
          )}
        />
      </View>
      <View style={{ width: 360 }}>
        <Tabs
          items={items}
          value="home"
          align="center"
          testID="tfix-center"
          indicator={({ tabPositions }) => (
            <Text testID="tfix-center-pos" style={{ fontSize: 10, lineHeight: 14, color: '#000000' }}>
              {positionText('center', tabPositions)}
            </Text>
          )}
        />
      </View>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <TabsLayoutScreen />
  </BaselineTheme>
))
