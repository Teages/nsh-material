/**
 * Icon-only tabs fixture for `tests/components/tabs/tabs.test.tsx` — the
 * accessibility page's "no visible UI text" case: `TabItem.label` is absent,
 * `accessibilityLabel` names the tab, and the icon is the visible UI.
 */

import { mount, signal, Text, View } from 'nsh'
import { Tabs } from '../../src/index'
import { BaselineTheme } from './test-theme'

const selected = signal('home')

function TabsIconScreen() {
  return (
    <View style={{ padding: 24, rowGap: 12, backgroundColor: '#ffffff' }}>
      <Tabs
        items={[
          { id: 'home', icon: 'home', accessibilityLabel: 'Home tab' },
          { id: 'search', icon: 'search', accessibilityLabel: 'Search tab' },
        ]}
        value={selected()}
        onChange={id => selected.set(id)}
        testID="ti"
      />
      <Text testID="ti-status" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`selected: ${selected()}`}
      </Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <TabsIconScreen />
  </BaselineTheme>
))
