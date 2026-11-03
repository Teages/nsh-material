/**
 * Test fixture for tests/components/navigation-suite/navigation-suite.test.tsx — the responsive
 * navigation suite at every breakpoint. The caption reads the same
 * exported breakpoint resolver the component uses (inside JSX, so a
 * viewport resize updates it), the content pane echoes the selection and
 * offers a destination row (real presses with `demo-nav-suite-<id>` ids),
 * and a pin button forces the explicit `layout="bar"` path. Lives in
 * playground/.
 */

import type { NavigationSuiteItem } from '@teages/native-shell-material'

import {
  Button,
  NavigationSuite,

  navigationSuitePresentation,
} from '@teages/native-shell-material'
import { computed, mount, signal, Text, View, windowSize } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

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

  return (
    <View style={{ flex: 1, backgroundColor: '#fef7ff' }}>
      <NavigationSuite
        items={DESTINATIONS}
        value={selected()}
        onChange={(id) => {
          selected.set(id)
          presses.update(n => n + 1)
        }}
        layout={pinned()
          ? 'bar'
          : 'auto'}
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
