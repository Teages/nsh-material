/**
 * Test fixture for tests/components/navigation-suite/navigation-suite.spec.tsx — the responsive
 * navigation suite at every breakpoint. The caption reads the same
 * exported breakpoint resolver the component uses (inside JSX, so a
 * viewport resize updates it), the content pane echoes the selection and
 * offers a destination row (real presses with `demo-nav-suite-<id>` ids),
 * and a pin button forces the explicit `layout="bar"` path. Lives in
 * tests/fixtures/.
 */

import type { NavigationSuiteEntry, NavigationSuiteItem } from '../../src/index'

import { computed, mount, signal, Text, View, windowSize } from 'nsh'
import {
  Badge,
  Button,
  NavigationSuite,

  navigationSuitePresentation,
} from '../../src/index'
import { BaselineTheme } from './test-theme'

const DESTINATIONS: NavigationSuiteItem[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'search', label: 'Search', icon: 'search' },
  { id: 'saved', label: 'Saved', icon: 'favorite' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
]

function NavigationSuiteDemoApp() {
  const selected = signal('home')
  const pinned = signal(false)
  const presses = signal(0)
  const mode = computed(() =>
    navigationSuitePresentation(windowSize().width, pinned()
      ? 'bar'
      : 'auto'),
  )
  const selectedLabel = () =>
    DESTINATIONS.find(d => d.id === selected())?.label ?? selected()
  // Built inside the theme provider: the badge element resolves its tokens
  // when it renders, and a module-level element would run outside the theme.
  const items = (): NavigationSuiteEntry[] => [
    { kind: 'sectionLabel', label: 'Workspace' },
    ...DESTINATIONS.map(d => d.id === 'search'
      ? { ...d, badge: <Badge count={7} pin /> }
      : d),
    { kind: 'divider', testID: 'demo-nav-suite-drawer-divider' },
  ]

  return (
    <View style={{ flex: 1, backgroundColor: '#fef7ff' }}>
      <NavigationSuite
        items={items()}
        value={selected()}
        onChange={(id) => {
          selected.set(id)
          presses.update(n => n + 1)
        }}
        layout={pinned()
          ? 'bar'
          : 'auto'}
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
            {`Presentation: ${mode()}${pinned()
              ? ' (pinned)'
              : ''}`}
          </Text>
          <Text
            testID="demo-nav-suite-selected"
            style={{ fontSize: 16, lineHeight: 24, color: '#49454f' }}
          >
            {`Selected: ${selectedLabel()}`}
          </Text>
          <Text style={{ fontSize: 14, lineHeight: 20, color: '#49454f' }}>
            {`Destination presses: ${presses()}`}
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
                onPress={() => {
                  selected.set(destination.id)
                  presses.update(n => n + 1)
                }}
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
          <Text style={{ fontSize: 14, lineHeight: 20, color: '#49454f' }}>
            Compact windows show a bottom bar, medium windows a rail, and expanded windows a
            permanent drawer — the same destinations swap presentation with the window.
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
