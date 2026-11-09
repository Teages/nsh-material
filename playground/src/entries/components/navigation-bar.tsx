/**
 * Navigation bar — catalog entry.
 *
 * Standard and with-badges demos (one selection signal drives the bar and
 * the preview content). The expressive short bar is the library's own
 * flexible NavigationBar in its ShortNavigationBar configuration (labels
 * always visible — the `alwaysShowLabel` default); "Short with horizontal
 * items" turns on the horizontal item set (`iconPosition: "start"`) on the
 * centered arrangement, both added 2026-10-30.
 */

import type { NavigationBarItem } from '@teages/native-shell-material'

import type { Entry } from '../../model'
import { Badge, NavigationBar, typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

const NAV_ITEMS: NavigationBarItem[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  {
    id: 'search',
    label: 'Search',
    icon: 'search',
    alwaysShowLabel: false,
  },
  { id: 'favorites', label: 'Favorites', icon: 'favorite' },
  {
    id: 'profile',
    label: 'Profile',
    icon: 'person',
    alwaysShowLabel: false,
  },
]

// The short bar: labels ALWAYS visible, selected and unselected (androidx
// ShortNavigationBarItem contract — no alwaysShowLabel overrides).
const SHORT_ITEMS: NavigationBarItem[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'search', label: 'Search', icon: 'search' },
  { id: 'favorites', label: 'Favorites', icon: 'favorite' },
  { id: 'profile', label: 'Profile', icon: 'person' },
]

// The horizontal item set (md.comp.nav-bar.item.horizontal.*): start-icon
// destinations on the centered arrangement (androidx's medium-window
// ShortNavigationBar recommendation).
const SHORT_HORIZONTAL_ITEMS: NavigationBarItem[] = [
  {
    id: 'home',
    label: 'Home',
    icon: 'home',
    iconPosition: 'start',
  },
  {
    id: 'search',
    label: 'Search',
    icon: 'search',
    iconPosition: 'start',
  },
  {
    id: 'favorites',
    label: 'Favorites',
    icon: 'favorite',
    iconPosition: 'start',
  },
  {
    id: 'profile',
    label: 'Profile',
    icon: 'person',
    iconPosition: 'start',
  },
]

/** The badge column renders library Badges, so the elements are built in a body. */
function badgeItems(): NavigationBarItem[] {
  return [
    { id: 'home', label: 'Home', icon: 'home' },
    {
      id: 'favorites',
      label: 'Favorites',
      icon: 'favorite',
      badge: <Badge count={3} pin />,
    },
    {
      id: 'inbox',
      label: 'Inbox',
      icon: 'mail',
      badge: <Badge count={12} pin />,
    },
    { id: 'profile', label: 'Profile', icon: 'person' },
  ]
}

function labelOf(items: NavigationBarItem[], id: string) {
  return items.find(item => item.id === id)?.label ?? 'Home'
}

function StandardDemo() {
  const md = useMaterialTheme()
  const value = signal('home')
  return (
    <View class="w-full flex-col gap-3">
      <View
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
          backgroundColor: md.sys.color.surfaceContainerLowest(),
        }}
        class="relative h-40 w-full overflow-hidden border"
      >
        <View class="flex-1 items-center justify-center pb-20">
          <Text style={{
            ...typeStyleFrom(md, 'bodyMedium'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          >{labelOf(NAV_ITEMS, value())} content area
          </Text>
        </View>
        <NavigationBar
          items={NAV_ITEMS}
          value={value()}
          onChange={id => value.set(id)}
          testID="demo-navbar"
          class="absolute bottom-0 left-0 right-0"
        />
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >Selected: {labelOf(NAV_ITEMS, value())}
      </Text>
    </View>
  )
}

function ShortDemo() {
  const md = useMaterialTheme()
  const value = signal('home')
  return (
    <View class="w-full flex-col gap-3">
      <View
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
          backgroundColor: md.sys.color.surfaceContainerLowest(),
        }}
        class="w-full overflow-hidden border"
      >
        <NavigationBar
          items={SHORT_ITEMS}
          value={value()}
          onChange={id => value.set(id)}
          testID="demo-navbar-short"
        />
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        Selected: {labelOf(SHORT_ITEMS, value())} · every label stays visible
      </Text>
    </View>
  )
}

function ShortWithHorizontalItemsDemo() {
  const md = useMaterialTheme()
  const value = signal('home')
  return (
    <View class="w-full flex-col gap-3">
      <View
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
          backgroundColor: md.sys.color.surfaceContainerLowest(),
        }}
        class="w-full overflow-hidden border"
      >
        <NavigationBar
          items={SHORT_HORIZONTAL_ITEMS}
          arrangement="centered"
          value={value()}
          onChange={id => value.set(id)}
          testID="demo-navbar-short-horizontal"
        />
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        Selected: {labelOf(SHORT_HORIZONTAL_ITEMS, value())} · the group is centered, the ends take
        the extra space
      </Text>
    </View>
  )
}

function WithBadgesDemo() {
  const md = useMaterialTheme()
  const value = signal('home')
  const items = badgeItems()
  return (
    <View class="w-full flex-col gap-3">
      <View
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
          backgroundColor: md.sys.color.surfaceContainerLowest(),
        }}
        class="w-full overflow-hidden border"
      >
        <NavigationBar
          items={items}
          value={value()}
          onChange={id => value.set(id)}
          testID="demo-navbar-badges"
        />
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        Selected: {labelOf(items, value())} · the pill counts cap at 999+
      </Text>
    </View>
  )
}

export const entry: Entry = {
  id: 'navigation-bar',
  section: 'components',
  group: 'Navigation',
  title: 'Navigation bar',
  description: 'Navigation bars let people switch between UI views on smaller devices.',
  spec: 'components/navigation-bar',
  examples: [
    {
      id: 'standard',
      title: 'Standard',
      source: 'catalog',
      Demo: StandardDemo,
    },
    {
      id: 'short',
      title: 'Short',
      description: 'The expressive short bar — the flexible bar with every label always visible.',
      source: 'catalog',
      Demo: ShortDemo,
    },
    {
      id: 'short-with-horizontal-items',
      title: 'Short with horizontal items',
      description:
        'A short bar whose destinations sit side by side — start-icon items on the centered arrangement.',
      source: 'catalog',
      Demo: ShortWithHorizontalItemsDemo,
    },
    {
      id: 'with-badges',
      title: 'With badges',
      source: 'catalog',
      Demo: WithBadgesDemo,
    },
  ],
}
