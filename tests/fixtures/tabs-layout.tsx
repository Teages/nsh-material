/**
 * Layout fixture for `tests/components/tabs/tabs.test.tsx`: a constrained long
 * label whose measured height proves the single-line ellipsis treatment. The
 * fixed row's widest-tab cap and its `align` placement are the playground's
 * (tests/components/tabs/tabs-playground.test.tsx).
 */

import { mount, signal, Text, View } from 'nsh'
import { Tabs } from '../../src/index'
import { BaselineTheme } from './test-theme'

const longHeight = signal(0)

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
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <TabsLayoutScreen />
  </BaselineTheme>
))
