/**
 * Navigation rail — catalog entry.
 *
 * Collapsed, expanded, expanded-modal, dismissible-modal, responsive,
 * top/center/bottom arrangement and horizontal-item demos. The navigation-rail pass closed
 * the four placeholder rows: the rail now owns a dismissible modal
 * overlay (scrim + Escape), a window-size-class responsive presentation,
 * bottom group alignment and an explicit orientation API (horizontal
 * ITEMS inside the always-vertical rail — the hub's "don't make it
 * horizontal" ruling).
 */

import type { NavigationRailIcon, NavigationRailItem, NavigationRailOrientation } from '@teages/native-shell-material'

import type { Entry } from '../../model'
import {
  Fab,
  IconButton,
  NavigationRail,

  typeStyleFrom,
  useMaterialTheme,
} from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

/**
 * Filled Material icon paths for the selected destination (accessibility.md:
 * filled icon when active, outlined when inactive). The built-in names are
 * stroke glyphs, so the active pair is icon content.
 */
function filledIcon(d: string, evenOdd = false): NavigationRailIcon {
  const rule = evenOdd
    ? ' fill-rule="evenodd"'
    : ''
  return {
    body: `<path fill="currentColor"${rule} d="${d}"/>`,
    width: 24,
    height: 24,
  }
}

const RAIL_ITEMS: NavigationRailItem[] = [
  {
    id: 'home',
    label: 'Home',
    icon: 'home',
    activeIcon: filledIcon('M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z'),
  },
  {
    id: 'search',
    label: 'Search',
    icon: 'search',
    activeIcon: filledIcon('M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z', true),
  },
  {
    id: 'favorites',
    label: 'Favorites',
    icon: 'favorite',
    activeIcon: filledIcon('M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z'),
  },
  {
    id: 'profile',
    label: 'Profile',
    icon: 'person',
    activeIcon: filledIcon('M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z'),
  },
]

function labelOf(id: string) {
  return RAIL_ITEMS.find(item => item.id === id)?.label ?? 'Home'
}

function railDemo(props: {
  testID: string
  variant?: 'collapsed' | 'expanded'
  modal?: boolean
  alignment?: 'top' | 'center' | 'bottom'
  orientation?: NavigationRailOrientation
  width?: 'narrow' | 'wide'
}) {
  return function RailDemo() {
    const md = useMaterialTheme()
    const value = signal('home')
    return (
      <View class="w-full flex-col gap-3">
        <View
          style={{
            borderRadius: md.sys.shape.corner.medium(),
            borderColor: md.sys.color.outlineVariant(),
          }}
          class="h-96 w-full flex-row overflow-hidden border"
        >
          <NavigationRail
            items={RAIL_ITEMS}
            value={value()}
            onChange={id => value.set(id)}
            variant={props.variant}
            modal={props.modal}
            alignment={props.alignment}
            orientation={props.orientation}
            width={props.width}
            testID={props.testID}
          />
          <View
            style={{
              backgroundColor: md.sys.color.surfaceContainerLow(),
            }}
            class="flex-1 items-center justify-center"
          >
            <Text style={{
              ...typeStyleFrom(md, 'bodyMedium'),
              color: md.sys.color.onSurfaceVariant(),
            }}
            >{labelOf(value())} panel
            </Text>
          </View>
        </View>
        <Text style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >Selected: {labelOf(value())}
        </Text>
      </View>
    )
  }
}

/**
 * Collapsed rail with the built-in 48dp menu (guidelines.md Usage: the menu
 * icon transitions between collapsed and expanded). The static glyph was not
 * a button.
 */
function CollapsedDemo() {
  const md = useMaterialTheme()
  const value = signal('home')
  const expanded = signal(false)
  return (
    <View class="w-full flex-col gap-3">
      <View
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
        }}
        class="h-96 w-full flex-row overflow-hidden border"
      >
        <NavigationRail
          items={RAIL_ITEMS}
          value={value()}
          onChange={id => value.set(id)}
          variant={expanded()
            ? 'expanded'
            : 'collapsed'}
          menu={{
            onClick: () => expanded.update(v => !v),
            expandedIcon: 'arrow-back',
          }}
          testID="demo-rail"
        />
        <View
          style={{
            backgroundColor: md.sys.color.surfaceContainerLow(),
          }}
          class="flex-1 items-center justify-center"
        >
          <Text style={{
            ...typeStyleFrom(md, 'bodyMedium'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          >{labelOf(value())} panel
          </Text>
        </View>
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >Selected: {labelOf(value())}
      </Text>
    </View>
  )
}
const ExpandedDemo = railDemo({ testID: 'demo-rail-expanded', variant: 'expanded' })
const ModalDemo = railDemo({ testID: 'demo-rail-modal', variant: 'expanded', modal: true })
const ArrangementsTopDemo = railDemo({ testID: 'demo-rail-top' })
const ArrangementsCenteredDemo = railDemo({
  testID: 'demo-rail-centered',
  alignment: 'center',
})
const ArrangementsBottomDemo = railDemo({
  testID: 'demo-rail-bottom',
  alignment: 'bottom',
})
const HorizontalDemo = railDemo({
  testID: 'demo-rail-horizontal',
  variant: 'expanded',
  orientation: 'horizontal',
})

/**
 * Header render callback (R27): the caller runs its own collapsed↔extended
 * FAB transition from the rail's expansion state — the rail never owns the
 * FAB (androidx's header slot is caller-owned too).
 */
function HeaderTransitionDemo() {
  const md = useMaterialTheme()
  const value = signal('home')
  const expanded = signal(false)
  return (
    <View class="w-full flex-col gap-3">
      <View
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
        }}
        class="h-96 w-full flex-row overflow-hidden border"
      >
        <NavigationRail
          items={RAIL_ITEMS}
          value={value()}
          onChange={id => value.set(id)}
          variant={expanded()
            ? 'expanded'
            : 'collapsed'}
          header={state => (
            <Fab
              size="regular"
              icon="add"
              label="Compose"
              expanded={state.expanded}
              accessibilityLabel="Compose"
              testID="demo-rail-header-fab"
              // Nested in the rail, the resting elevation is level 0
              // (guidelines.md Floating action button).
              style={{ boxShadow: 'none' }}
            />
          )}
          testID="demo-rail-header"
        />
        <View
          style={{
            backgroundColor: md.sys.color.surfaceContainerLow(),
          }}
          class="flex-1 flex-col gap-3 p-3"
        >
          <IconButton
            variant="standard"
            icon={expanded()
              ? 'arrow-back'
              : 'menu'}
            accessibilityLabel={expanded()
              ? 'Collapse the rail'
              : 'Expand the rail'}
            testID="demo-rail-header-toggle"
            onPress={() => expanded.update(v => !v)}
          />
          <Text style={{
            ...typeStyleFrom(md, 'bodyMedium'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          >{labelOf(value())} panel
          </Text>
        </View>
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >Selected: {labelOf(value())}
      </Text>
    </View>
  )
}

/**
 * Dismissible expanded modal: the menu icon opens the rail over the
 * body; the scrim tap (or Escape) calls onDismiss; item presses do not.
 */
function DismissibleModalDemo() {
  const md = useMaterialTheme()
  const value = signal('home')
  const open = signal(false)
  return (
    <View class="w-full flex-col gap-3">
      <View
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
        }}
        class="h-96 w-full flex-row overflow-hidden border"
      >
        <View
          style={{
            backgroundColor: md.sys.color.surfaceContainerLow(),
          }}
          class="flex-1 flex-col gap-3 p-3"
        >
          <IconButton
            variant="standard"
            icon="menu"
            accessibilityLabel="Open navigation rail"
            testID="demo-rail-dismissible-menu"
            onPress={() => open.set(true)}
          />
          <Text style={{
            ...typeStyleFrom(md, 'bodyMedium'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          >{labelOf(value())} panel
          </Text>
        </View>
        <NavigationRail
          items={RAIL_ITEMS}
          value={value()}
          onChange={id => value.set(id)}
          dismissible
          open={open()}
          onDismiss={() => open.set(false)}
          testID="demo-rail-dismissible"
        />
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >Selected: {labelOf(value())}
      </Text>
    </View>
  )
}

/**
 * Responsive: the rail follows the M3 window size classes — compact is
 * hidden behind the menu trigger (which opens the modal overlay), medium
 * shows the collapsed rail, expanded shows the expanded rail.
 */
function ResponsiveDemo() {
  const md = useMaterialTheme()
  const value = signal('home')
  const open = signal(false)
  return (
    <View class="w-full flex-col gap-3">
      <View
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
        }}
        class="h-96 w-full flex-row overflow-hidden border"
      >
        <NavigationRail
          items={RAIL_ITEMS}
          value={value()}
          onChange={id => value.set(id)}
          responsive
          open={open()}
          onDismiss={() => open.set(false)}
          testID="demo-rail-responsive"
        />
        <View
          style={{
            backgroundColor: md.sys.color.surfaceContainerLow(),
          }}
          class="flex-1 flex-col gap-3 p-3"
        >
          <IconButton
            variant="standard"
            icon="menu"
            accessibilityLabel="Open responsive navigation rail"
            testID="demo-rail-responsive-menu"
            onPress={() => open.set(true)}
          />
          <Text style={{
            ...typeStyleFrom(md, 'bodyMedium'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          >{labelOf(value())} panel
          </Text>
        </View>
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >Selected: {labelOf(value())}
      </Text>
    </View>
  )
}

export const entry: Entry = {
  id: 'navigation-rail',
  section: 'components',
  group: 'Navigation',
  title: 'Navigation rail',
  description: 'Navigation rails let people switch between UI views on mid-sized devices.',
  spec: 'components/navigation-rail',
  examples: [
    {
      id: 'collapsed',
      title: 'Collapsed',
      source: 'catalog',
      Demo: CollapsedDemo,
    },
    {
      id: 'expanded',
      title: 'Expanded',
      source: 'catalog',
      Demo: ExpandedDemo,
    },
    {
      id: 'header-callback',
      title: 'Header callback',
      description:
        'The caller receives the rail expansion and runs its own FAB transition (icon-only when collapsed, extended when expanded); the rail never owns the FAB.',
      source: 'catalog',
      Demo: HeaderTransitionDemo,
    },
    {
      id: 'modal',
      title: 'Modal',
      source: 'catalog',
      Demo: ModalDemo,
    },
    {
      id: 'dismissible-modal',
      title: 'Dismissible modal',
      description:
        'The menu icon opens the expanded modal rail over the body; tapping the scrim or pressing Escape dismisses it.',
      source: 'catalog',
      Demo: DismissibleModalDemo,
    },
    {
      id: 'responsive',
      title: 'Responsive',
      description:
        'The presentation follows the window size class: compact hides the rail behind a menu trigger, medium shows the collapsed rail, expanded shows the expanded rail.',
      source: 'catalog',
      Demo: ResponsiveDemo,
    },
    {
      id: 'arrangements-top',
      title: 'Arrangements — top',
      description: 'Destinations aligned to the top of the rail.',
      source: 'catalog',
      Demo: ArrangementsTopDemo,
    },
    {
      id: 'arrangements-centered',
      title: 'Arrangements — centered',
      description: 'Destinations centered in the rail, for tablets.',
      source: 'catalog',
      Demo: ArrangementsCenteredDemo,
    },
    {
      id: 'arrangements-bottom',
      title: 'Arrangements — bottom',
      description: 'Destinations aligned to the bottom of the rail; the menu/FAB header stays top-aligned.',
      source: 'catalog',
      Demo: ArrangementsBottomDemo,
    },
    {
      id: 'horizontal',
      title: 'Horizontal',
      description:
        'Horizontal items — icon and label side-by-side — inside the vertical rail; the rail itself stays vertical per the guidelines.',
      source: 'catalog',
      Demo: HorizontalDemo,
    },
  ],
}
