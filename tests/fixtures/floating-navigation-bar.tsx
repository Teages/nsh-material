/**
 * Test fixture for tests/components/navigation-bar/floating-navigation-bar.test.tsx:
 * a controlled floating bar, an uncontrolled one (with `defaultValue`), a badge-value
 * bar (unread count that hides while selected) and a standalone `FloatingNavigationBarItem`.
 */
import type { NavigationBarItem } from '../../src/index'

import { mount, Scroll, signal, Text, View } from 'nsh'
import { FloatingNavigationBar, FloatingNavigationBarItem } from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

/** The base destination set; `favorites` is disabled. */
const ITEMS: NavigationBarItem[] = [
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
    id: 'favorites',
    label: 'Favorites',
    icon: testIcon('favorite'),
    disabled: true,
  },
  {
    id: 'profile',
    label: 'Profile',
    icon: testIcon('person'),
  },
]

/** The badge value form: the family draws and announces the count. */
const BADGE_ITEMS: NavigationBarItem[] = [
  {
    id: 'home',
    label: 'Home',
    icon: testIcon('home'),
  },
  {
    id: 'updates',
    label: 'Updates',
    icon: testIcon('bell'),
    badgeValue: { count: 7, unread: true },
  },
  {
    id: 'profile',
    label: 'Profile',
    icon: testIcon('person'),
  },
]

function DemoApp() {
  const controlled = signal('home')
  const changes = signal<string[]>([])
  const uncontrolledChanges = signal<string[]>([])
  const badgeValue = signal('home')
  const soloSelected = signal(false)
  const soloPresses = signal(0)

  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 12, padding: 16 }}>
        <FloatingNavigationBar
          items={ITEMS}
          value={controlled()}
          onChange={(id) => {
            controlled.set(id)
            changes.update(ids => [...ids, id])
          }}
          testID="fnb"
        />
        <Text testID="fnb-value">{`controlled: ${controlled()}`}</Text>
        <Text testID="fnb-changes">{`changes: ${changes().join(',') || '—'}`}</Text>

        <FloatingNavigationBar
          items={ITEMS}
          defaultValue="search"
          onChange={(id) => {
            uncontrolledChanges.update(ids => [...ids, id])
          }}
          testID="fnb-u"
        />
        <Text testID="fnb-u-value">{`uncontrolled presses: ${uncontrolledChanges().join(',') || '—'}`}</Text>

        <FloatingNavigationBar
          items={BADGE_ITEMS}
          value={badgeValue()}
          onChange={id => badgeValue.set(id)}
          testID="fnb-b"
        />
        <Text testID="fnb-b-value">{`badges: ${badgeValue()}`}</Text>

        <FloatingNavigationBarItem
          item={{
            id: 'home',
            label: 'Home',
            icon: testIcon('home'),
          }}
          selected={soloSelected()}
          onPress={() => {
            soloSelected.set(true)
            soloPresses.update(n => n + 1)
          }}
          testID="fnb-st"
        />
        <Text testID="fnb-st-value">{`standalone: ${soloSelected()} presses: ${soloPresses()}`}</Text>
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <DemoApp />
  </BaselineTheme>
))
