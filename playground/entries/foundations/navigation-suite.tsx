/**
 * Navigation suite — catalog entry. The demo mounts the real `NavigationSuite`: its chrome
 * is the existing NavigationBar / NavigationRail / NavigationDrawer,
 * chosen from the live M3 breakpoints (compact < 600, medium 600–839,
 * expanded >= 840). The caption reads the same exported resolver, so the
 * presentation and selected destination stay legible at every width.
 */

import type { NavigationSuiteItem } from '@teages/native-shell-material'

import type { Entry } from '../../model'
import {
  Button,
  NavigationSuite,

  navigationSuitePresentation,
  typeStyleFrom,
  useMaterialTheme,
} from '@teages/native-shell-material'
import { computed, signal, Text, View, windowSize } from 'nsh'

const DESTINATIONS: NavigationSuiteItem[] = [
  { id: 'inbox', label: 'Inbox', icon: 'mail' },
  { id: 'search', label: 'Search', icon: 'search' },
  { id: 'saved', label: 'Saved', icon: 'favorite' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
]

function ResponsiveDestinationsDemo() {
  const md = useMaterialTheme()
  const selected = signal('inbox')
  const pinned = signal(false)
  const mode = computed(() =>
    navigationSuitePresentation(windowSize().width, pinned()
      ? 'bar'
      : 'auto'),
  )
  const selectedLabel = () =>
    DESTINATIONS.find(destination => destination.id === selected())?.label ?? selected()

  return (
    <View
      class="h-[440px] w-full overflow-hidden border"
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
    >
      <NavigationSuite
        items={DESTINATIONS}
        value={selected()}
        onChange={id => selected.set(id)}
        layout={pinned()
          ? 'bar'
          : 'auto'}
        testID="demo-nav-suite"
      >
        <View
          class="flex-1 flex-col gap-3 p-5"
          style={{
            backgroundColor: md.sys.color.surfaceContainerLowest(),
          }}
        >
          <Text
            style={{
              ...typeStyleFrom(md, 'titleMedium'),
              color: md.sys.color.onSurface(),
            }}
            testID="demo-nav-suite-mode"
          >
            {`Presentation: ${mode()}${pinned()
              ? ' (pinned)'
              : ''}`}
          </Text>
          <Text
            style={{
              ...typeStyleFrom(md, 'bodyMedium'),
              color: md.sys.color.onSurfaceVariant(),
            }}
            testID="demo-nav-suite-selected"
          >
            {`Selected destination: ${selectedLabel()}`}
          </Text>
          <View class="flex-row flex-wrap gap-2">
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
            onPress={() => pinned.update(value => !value)}
            testID="demo-nav-suite-pin"
          />
          <Text style={{
            ...typeStyleFrom(md, 'bodySmall'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          >
            Compact windows present the destinations as a bottom navigation bar, medium windows as
            a navigation rail, and expanded windows as a permanent navigation drawer. Resize the
            window to watch the same four destinations swap presentation.
          </Text>
        </View>
      </NavigationSuite>
    </View>
  )
}

export const entry: Entry = {
  id: 'navigation-suite',
  section: 'foundations',
  group: 'Layout',
  title: 'Navigation suite',
  description:
    'A navigation suite swaps between a navigation bar, a rail and a drawer as the window size changes.',
  spec: 'foundations/layout/scaffold',
  catalogOnly: true,
  examples: [
    {
      id: 'responsive-destinations',
      title: 'Responsive destinations',
      description: 'The same destinations shown as a bar, a rail or a drawer depending on window size.',
      source: 'spec',
      Demo: ResponsiveDestinationsDemo,
    },
  ],
}
