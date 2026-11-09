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

import type { NavigationRailItem, NavigationRailOrientation } from '@teages/native-shell-material'

import type { Entry } from '../../model'
import {
  Fab,
  Icon,
  IconButton,
  NavigationRail,

  typeStyleFrom,
  useMaterialTheme,
} from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

const RAIL_ITEMS: NavigationRailItem[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'search', label: 'Search', icon: 'search' },
  { id: 'favorites', label: 'Favorites', icon: 'favorite' },
  { id: 'profile', label: 'Profile', icon: 'person' },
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
  header?: boolean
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
            header={
              props.header
                ? (
                    <Icon name="menu" size={24} color={md.sys.color.onSurfaceVariant()} />
                  )
                : undefined
            }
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

const CollapsedDemo = railDemo({ testID: 'demo-rail', header: true })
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
              label={state.expanded
                ? 'Compose'
                : undefined}
              accessibilityLabel="Compose"
              testID="demo-rail-header-fab"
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
