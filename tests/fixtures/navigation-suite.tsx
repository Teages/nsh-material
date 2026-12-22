/**
 * Test fixture for tests/components/navigation-suite/navigation-suite.test.tsx — the responsive
 * navigation suite with the caller's entry forwarding (a grouping label and a
 * divider the drawer alone shows), a destination row per destination and pin
 * buttons (bar pin and drawer opt-in), so the focus order and the expanded
 * presentation's forwarded entries are observable. The caption reads the same
 * exported breakpoint resolver the component uses (inside JSX, so a viewport
 * resize updates it). Lives in tests/fixtures/.
 */

import type { NavigationSuiteEntry, NavigationSuiteItem } from '../../src/index'

import { computed, mount, signal, Text, View, windowSize } from 'nsh'
import {
  Button,
  NavigationSuite,
  navigationSuitePresentation,
} from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

const DESTINATIONS: NavigationSuiteItem[] = [
  {
    id: 'home',
    label: 'Home',
    icon: testIcon('home'),
  },
  {
    id: 'search',
    label: 'Search',
    icon: testIcon('search'),
  },
  {
    id: 'saved',
    label: 'Saved',
    icon: testIcon('favorite'),
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: testIcon('settings'),
  },
]

function NavigationSuiteDemoApp() {
  const selected = signal('home')
  const pinned = signal(false)
  const drawerPinned = signal(false)
  const layout = computed(() =>
    pinned()
      ? 'bar'
      : drawerPinned()
        ? 'drawer'
        : 'auto',
  )
  const mode = computed(() =>
    navigationSuitePresentation(windowSize().width, layout()),
  )
  const items = (): NavigationSuiteEntry[] => [
    { kind: 'sectionLabel', label: 'Workspace' },
    ...DESTINATIONS,
    { kind: 'divider', testID: 'demo-nav-suite-drawer-divider' },
  ]

  return (
    <View style={{ flex: 1, backgroundColor: '#fef7ff' }}>
      <NavigationSuite
        items={items()}
        value={selected()}
        onChange={id => selected.set(id)}
        layout={layout()}
        headline="Navigation suite"
        testID="demo-nav-suite"
      >
        <View
          style={{
            flex: 1,
            padding: 20,
            flexDirection: 'column',
            rowGap: 12,
            backgroundColor: '#fef7ff',
          }}
        >
          <Text
            testID="demo-nav-suite-mode"
            style={{
              fontSize: 20,
              lineHeight: 28,
              fontWeight: 600,
              color: '#1d1b20',
            }}
          >
            {`Presentation: ${mode()}${pinned() || drawerPinned()
              ? ' (pinned)'
              : ''}`}
          </Text>
          <View style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            columnGap: 8,
            rowGap: 8,
          }}
          >
            {DESTINATIONS.map(destination => (
              <Button
                variant={selected() === destination.id
                  ? 'filled'
                  : 'tonal'}
                size="sm"
                label={destination.label}
                onPress={() => selected.set(destination.id)}
                testID={`demo-nav-suite-${destination.id}`}
              />
            ))}
          </View>
          <Button
            variant="text"
            size="sm"
            label={pinned()
              ? 'Use auto layout'
              : 'Pin bar layout'}
            onPress={() => pinned.update(v => !v)}
            testID="demo-nav-suite-pin"
          />
          <Button
            variant="text"
            size="sm"
            label={drawerPinned()
              ? 'Use auto layout'
              : 'Pin drawer layout'}
            onPress={() => drawerPinned.update(v => !v)}
            testID="demo-nav-suite-pin-drawer"
          />
          <Text style={{ fontSize: 14, lineHeight: 20, color: '#49454f' }}>
            Compact windows show a bottom bar, medium windows a collapsed rail, and expanded
            windows an expanded rail; the drawer is an explicit opt-in — the same destinations
            swap presentation with the window.
          </Text>
        </View>
      </NavigationSuite>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <NavigationSuiteDemoApp />
  </BaselineTheme>
))
