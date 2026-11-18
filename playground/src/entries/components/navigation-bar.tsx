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

import type { IconifyIcon, NavigationBarItem } from '@teages/native-shell-material'

import type { Entry } from '../../model'
import { NavigationBar, typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { signal, Text, View, windowSize } from 'nsh'

/**
 * Filled active icons (guidelines §Icons). The built-in set is stroke-only,
 * so the selected destination supplies its own filled asset. Paths are the
 * Material Icons filled silhouettes, tinted with currentColor.
 */
function filledIcon(d: string): IconifyIcon {
  return {
    width: 24,
    height: 24,
    body: `<path fill="currentColor" d="${d}"/>`,
  }
}

const FILLED = {
  home: filledIcon('M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z'),
  search: filledIcon('M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14'),
  favorite: filledIcon('M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54z'),
  person: filledIcon('M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z'),
  mail: filledIcon('M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4-8 5-8-5V6l8 5 8-5z'),
} as const

function destination(
  id: string,
  label: string,
  icon: keyof typeof FILLED,
  extra?: Partial<NavigationBarItem>,
): NavigationBarItem {
  return {
    id,
    label,
    icon,
    activeIcon: FILLED[icon],
    ...extra,
  }
}

/** Compact window class ends at 600dp (foundations/layout/breakpoints). */
const COMPACT_WINDOW = 600

const NAV_ITEMS: NavigationBarItem[] = [
  destination('home', 'Home', 'home'),
  destination('search', 'Search', 'search'),
  destination('favorites', 'Favorites', 'favorite'),
  destination('profile', 'Profile', 'person'),
]

// The short bar: labels ALWAYS visible, selected and unselected (androidx
// ShortNavigationBarItem contract — no alwaysShowLabel overrides).
const SHORT_ITEMS: NavigationBarItem[] = [
  destination('home', 'Home', 'home'),
  destination('search', 'Search', 'search'),
  destination('favorites', 'Favorites', 'favorite'),
  destination('profile', 'Profile', 'person'),
]

// The horizontal item set (md.comp.nav-bar.item.horizontal.*): start-icon
// destinations on the centered arrangement (androidx's medium-window
// ShortNavigationBar recommendation).
const SHORT_HORIZONTAL_ITEMS: NavigationBarItem[] = [
  destination('home', 'Home', 'home', { iconPosition: 'start' }),
  destination('search', 'Search', 'search', { iconPosition: 'start' }),
  destination('favorites', 'Favorites', 'favorite', { iconPosition: 'start' }),
  destination('profile', 'Profile', 'person', { iconPosition: 'start' }),
]

/** Counts are `badgeValue`, so the bar draws them and speaks the number. */
const BADGE_ITEMS: NavigationBarItem[] = [
  destination('home', 'Home', 'home'),
  destination('favorites', 'Favorites', 'favorite', {
    badgeValue: { count: 3 },
  }),
  destination('inbox', 'Inbox', 'mail', {
    badgeValue: { count: 12 },
  }),
  destination('profile', 'Profile', 'person'),
]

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
        class="relative h-40 w-full border"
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
        class="w-full border"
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
  // guidelines §Adaptive design: compact windows use vertical items;
  // horizontal items are the medium-window configuration.
  const compact = () => windowSize().width < COMPACT_WINDOW
  const items = () => (compact()
    ? SHORT_ITEMS
    : SHORT_HORIZONTAL_ITEMS)
  return (
    <View class="w-full flex-col gap-3">
      <View
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
          backgroundColor: md.sys.color.surfaceContainerLowest(),
        }}
        class="w-full border"
      >
        <NavigationBar
          items={items()}
          arrangement={compact()
            ? 'equalWeight'
            : 'centered'}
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
        Selected: {labelOf(items(), value())} · {compact()
          ? 'compact windows keep vertical items'
          : 'the group is centered, the ends take the extra space'}
      </Text>
    </View>
  )
}

function WithBadgesDemo() {
  const md = useMaterialTheme()
  const value = signal('home')
  const items = BADGE_ITEMS
  return (
    <View class="w-full flex-col gap-3">
      <View
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
          backgroundColor: md.sys.color.surfaceContainerLowest(),
        }}
        class="w-full border"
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
        'Start-icon items on the centered arrangement in medium windows. Compact windows keep vertical items.',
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
