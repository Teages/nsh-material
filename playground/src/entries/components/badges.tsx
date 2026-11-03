/**
 * Badges — catalog entry.
 *
 * Demos — counts, the dot and a navigation-item placement, plus a
 * pressable control so the count can be cleared and restored.
 */

import type { Entry } from '../../model'

import { Badge, Button, Icon, IconButton, typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

function SmallDotDemo() {
  const md = useMaterialTheme()
  return (
    <View class="flex-row flex-wrap items-center gap-6">
      <View class="items-center gap-2">
        <Badge dot testID="demo-badge-dot">
          <IconButton
            variant="standard"
            icon={<Icon name="mail" size={24} color={md.sys.color.onSurfaceVariant()} />}
            testID="demo-badge-dot-icon"
          />
        </Badge>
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
        <Badge count={count()} testID="demo-badge-count">
          <IconButton
            variant="standard"
            icon={<Icon name="bell" size={24} color={md.sys.color.onSurfaceVariant()} />}
          />
        </Badge>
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
      <Badge count={120} testID="demo-badge-overflow">
        <IconButton
          variant="standard"
          icon={<Icon name="person" size={24} color={md.sys.color.onSurfaceVariant()} />}
        />
      </Badge>
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >120 notifications render as 99+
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
          <Badge count={inbox()} testID="demo-badge-nav">
            <View
              class="h-8 w-16 items-center justify-center rounded-full"
              style={{
                backgroundColor: md.sys.color.secondaryContainer(),
              }}
            >
              <Icon name="mail" size={24} color={md.sys.color.onSecondaryContainer()} />
            </View>
          </Badge>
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
