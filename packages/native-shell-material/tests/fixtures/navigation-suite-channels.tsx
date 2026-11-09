/**
 * Shared-item channel fixture: accessibilityLabel, badgeLabel and disabled
 * now reach EVERY chrome (the drawer item type gained badgeLabel/disabled in
 * R18; the suite passes the same item object to all three presentations).
 */

import type { NavigationSuiteItem } from '../../src/index'
import { mount, signal, Text, View } from 'nsh'
import { Badge, NavigationSuite } from '../../src/index'
import { BaselineTheme } from './test-theme'

function ChannelsScreen() {
  const selected = signal('home')
  const items = (): NavigationSuiteItem[] => [
    {
      id: 'home',
      label: 'Home',
      icon: 'home',
      accessibilityLabel: 'Home screen',
    },
    {
      id: 'search',
      label: 'Search',
      icon: 'search',
      badge: <Badge count={7} pin />,
      badgeLabel: '7',
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: 'settings',
      disabled: true,
    },
  ]
  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <NavigationSuite
        items={items()}
        value={selected()}
        onChange={id => selected.set(id)}
        testID="channels"
      >
        <View style={{ flex: 1, padding: 20 }}>
          <Text testID="channels-selected">{`Selected: ${selected()}`}</Text>
        </View>
      </NavigationSuite>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <ChannelsScreen />
  </BaselineTheme>
))
