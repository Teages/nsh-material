/**
 * Badges — catalog entry.
 *
 * Demos — counts, the dot and a navigation-item placement, plus a
 * pressable control so the count can be cleared and restored.
 */

import type { IconName } from '@teages/native-shell-material'
import type { JSX } from 'nsh'

import type { Entry } from '../../model'

import {
  Badge,
  BadgeSlot,
  Button,
  Icon,
  IconButton,
  typeStyleFrom,
  useMaterialTheme,
} from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

/**
 * The badge-on-an-icon pattern the navigation chrome itself uses
 * (`NavigationBarItem.badge`, `TabItem.badge`): a 24dp relative box around
 * the icon and the badge family's `BadgeSlot` on its top-trailing corner. The
 * hub's measurement rows pin a badge to the ICON — never to a tap target
 * around it, which would float the badge away from the glyph.
 */
function BadgedIcon(props: { name: IconName, color: string, badge: JSX.Element }) {
  return (
    <View style={{ position: 'relative' }}>
      <Icon name={props.name} size={24} color={props.color} />
      <BadgeSlot>{props.badge}</BadgeSlot>
    </View>
  )
}

function SmallDotDemo() {
  const md = useMaterialTheme()
  return (
    <View class="flex-row flex-wrap items-center gap-6">
      <View class="items-center gap-2">
        <IconButton
          variant="standard"
          icon={(
            <BadgedIcon
              name="mail"
              color={md.sys.color.onSurfaceVariant()}
              badge={<Badge dot testID="demo-badge-dot" />}
            />
          )}
          testID="demo-badge-dot-icon"
        />
        <Text style={{
          ...typeStyleFrom(md, 'labelMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >On an icon
        </Text>
      </View>
      <View class="items-center gap-2">
        <Badge dot testID="demo-badge-dot-standalone" />
        <Text style={{
          ...typeStyleFrom(md, 'labelMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >Standalone
        </Text>
      </View>
    </View>
  )
}

function LargeWithCountDemo() {
  const md = useMaterialTheme()
  const count = signal(3)
  return (
    <View class="flex-col items-start gap-3">
      <View class="flex-row flex-wrap items-center gap-4">
        <IconButton
          variant="standard"
          icon={(
            <BadgedIcon
              name="bell"
              color={md.sys.color.onSurfaceVariant()}
              badge={<Badge count={count()} testID="demo-badge-count" />}
            />
          )}
        />
        <Text style={{
          ...typeStyleFrom(md, 'bodyMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          {count() > 0
            ? `${count()} unread`
            : 'No unread items'}
        </Text>
      </View>
      <Button
        variant="outlined"
        label={count() > 0
          ? 'Clear badge'
          : 'Restore badge'}
        onPress={() => count.update(n => (n > 0
          ? 0
          : 3))}
        testID="demo-badge-toggle"
      />
    </View>
  )
}

function MaxCountOverflowDemo() {
  const md = useMaterialTheme()
  return (
    <View class="flex-row flex-wrap items-center gap-4">
      {/* A plain 48dp icon box: the "999+" pill hangs past the icon's trailing
          edge, and a host that clips its content (IconButton's ripple bound)
          would cut it — a wide pill needs a host that does not. */}
      <View class="h-12 w-12 items-center justify-center">
        <BadgedIcon
          name="person"
          color={md.sys.color.onSurfaceVariant()}
          badge={<Badge count={1200} testID="demo-badge-overflow" />}
        />
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >1200 notifications render as 999+
      </Text>
    </View>
  )
}

function OnNavigationItemDemo() {
  const md = useMaterialTheme()
  const inbox = signal(7)
  return (
    <View class="flex-col items-start gap-3">
      <View
        class="flex-row items-center gap-6 p-3"
        style={{
          borderRadius: md.sys.shape.corner.large(),
          backgroundColor: md.sys.color.surfaceContainer(),
        }}
      >
        <View class="w-20 flex-col items-center gap-1">
          {/* The badge rides the ICON, which in turn rides the 64×32 active
              indicator: the indicator is not its anchor. */}
          <View
            class="h-8 w-16 items-center justify-center rounded-full"
            style={{
              backgroundColor: md.sys.color.secondaryContainer(),
            }}
          >
            <BadgedIcon
              name="mail"
              color={md.sys.color.onSecondaryContainer()}
              badge={<Badge count={inbox()} testID="demo-badge-nav" />}
            />
          </View>
          <Text style={{
            ...typeStyleFrom(md, 'labelMedium'),
            color: md.sys.color.onSurface(),
          }}
          >Inbox
          </Text>
        </View>
        <View class="w-20 flex-col items-center gap-1">
          <View class="h-8 w-16 items-center justify-center rounded-full">
            <Icon name="person" size={24} color={md.sys.color.onSurfaceVariant()} />
          </View>
          <Text style={{
            ...typeStyleFrom(md, 'labelMedium'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          >Profile
          </Text>
        </View>
      </View>
      <Button
        variant="text"
        label={inbox() > 0
          ? 'Mark inbox read'
          : 'New message'}
        onPress={() => inbox.update(n => (n > 0
          ? 0
          : 7))}
        testID="demo-badge-nav-toggle"
      />
    </View>
  )
}

export const entry: Entry = {
  id: 'badges',
  section: 'components',
  group: 'Communication',
  title: 'Badges',
  description: 'Badges show notifications, counts, or status information on navigation items and icons.',
  spec: 'components/badges',
  examples: [
    {
      id: 'small-dot',
      title: 'Small dot',
      source: 'catalog',
      Demo: SmallDotDemo,
    },
    {
      id: 'large-with-count',
      title: 'Large with count',
      source: 'catalog',
      Demo: LargeWithCountDemo,
    },
    {
      id: 'max-count-overflow',
      title: 'Max count overflow',
      source: 'catalog',
      Demo: MaxCountOverflowDemo,
    },
    {
      id: 'on-navigation-item',
      title: 'On navigation item',
      source: 'catalog',
      Demo: OnNavigationItemDemo,
    },
  ],
}
