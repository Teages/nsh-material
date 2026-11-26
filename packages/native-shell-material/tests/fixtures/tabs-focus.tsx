/**
 * Focus-order fixture for the tabs suite
 * (`tests/components/tabs/tabs.test.tsx`): one primary row whose second tab
 * is the initial selection and whose third tab is disabled.
 *
 * The tablist is a pure container — not a Tab stop — while every enabled tab is
 * one (accessibility.md §Keyboard navigation: "the user is able to arrow/tab
 * through the menu items, Space/Enter to select an item, or tab to exit"). The
 * caption reports the SELECTION, so a Tab/Space that only focused the container
 * (or only moved focus without selecting) would leave it unchanged.
 */

import { mount, signal, Text, View } from 'nsh'
import { Tabs } from '../../src/index'
import { BaselineTheme } from './test-theme'

const selected = signal('favorites')

function TabsFocusScreen() {
  return (
    <View style={{ padding: 24, rowGap: 12, backgroundColor: '#ffffff' }}>
      <Tabs
        items={[
          { id: 'home', label: 'Home' },
          { id: 'favorites', label: 'Favorites' },
          { id: 'locked', label: 'Locked', disabled: true },
          { id: 'profile', label: 'Profile' },
        ]}
        value={selected()}
        onChange={id => selected.set(id)}
        testID="kf"
      />
      <Text testID="kf-status" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`selected: ${selected()}`}
      </Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <TabsFocusScreen />
  </BaselineTheme>
))
