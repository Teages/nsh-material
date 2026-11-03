/**
 * Navigation drawer — catalog entry.
 *
 * Modal, standard (permanent) and dismissible demos; each owns its own
 * selection signal so
 * the panels stay independent. The Expressive update marks the drawer as
 * no longer recommended in favour of the navigation rail or navigation bar.
 */

import type { NavigationDrawerItem } from '@teages/native-shell-material'

import type { Entry } from '../../model'
import { Button, NavigationDrawer, typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

const DRAWER_ITEMS: NavigationDrawerItem[] = [
  { id: 'inbox', label: 'Inbox', icon: 'mail' },
  { id: 'starred', label: 'Starred', icon: 'star' },
  { id: 'sent', label: 'Sent', icon: 'arrow-forward' },
  { id: 'trash', label: 'Trash', icon: 'delete' },
]

function labelOf(id: string) {
  return DRAWER_ITEMS.find(item => item.id === id)?.label ?? 'Inbox'
}

function DrawerHeader() {
  const md = useMaterialTheme()
  return (
    <Text style={{
      ...typeStyleFrom(md, 'titleLarge'),
      color: md.sys.color.onSurface(),
    }}
    >Mail
    </Text>
  )
}

function DrawerFooter() {
  const md = useMaterialTheme()
  return (
    <Text style={{
      ...typeStyleFrom(md, 'bodySmall'),
      color: md.sys.color.onSurfaceVariant(),
    }}
    >
      alex@mail.example · 12 unread
    </Text>
  )
}

function ModalDemo() {
  const md = useMaterialTheme()
  const open = signal(false)
  const value = signal('inbox')
  return (
    <View class="w-full flex-col gap-3">
      <View
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
          backgroundColor: md.sys.color.surfaceContainerLowest(),
        }}
        class="relative h-96 w-full overflow-hidden border"
      >
        <View class="flex-1 items-center justify-center p-4">
          <Button
            label="Open drawer"
            onPress={() => open.set(true)}
            testID="demo-drawer-modal-open"
          />
        </View>
        <NavigationDrawer
          variant="modal"
          open={open()}
          onDismiss={() => open.set(false)}
          items={DRAWER_ITEMS}
          value={value()}
          onChange={id => value.set(id)}
          header={<DrawerHeader />}
          footer={<DrawerFooter />}
          testID="demo-drawer-modal"
        />
      </View>
      <Text
        style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        testID="demo-drawer-modal-selected"
      >
        Selected: {labelOf(value())}
      </Text>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        The modal drawer stays open on select — tap the scrim to dismiss.
      </Text>
    </View>
  )
}

function StandardDemo() {
  const md = useMaterialTheme()
  const value = signal('inbox')
  return (
    <View class="w-full flex-col gap-3">
      <View
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
        }}
        class="h-96 w-full flex-row overflow-hidden border"
      >
        <NavigationDrawer
          variant="standard"
          items={DRAWER_ITEMS}
          value={value()}
          onChange={id => value.set(id)}
          header={<DrawerHeader />}
          footer={<DrawerFooter />}
          testID="demo-drawer-standard"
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
          >
            {labelOf(value())} panel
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

function DismissibleDemo() {
  const md = useMaterialTheme()
  const open = signal(true)
  const value = signal('inbox')
  return (
    <View class="w-full flex-col gap-3">
      <View class="flex-row items-center gap-3">
        <Button
          label="Toggle dock"
          onPress={() => open.update(v => !v)}
          testID="demo-drawer-dismissible-toggle"
        />
        <Text
          style={{
            ...typeStyleFrom(md, 'bodySmall'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          class="flex-1"
        >
          Dismissible: the dock gates on open — toggle it.
        </Text>
      </View>
      <View
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
        }}
        class="h-96 w-full flex-row overflow-hidden border"
      >
        <NavigationDrawer
          variant="dismissible"
          open={open()}
          items={DRAWER_ITEMS}
          value={value()}
          onChange={id => value.set(id)}
          header={<DrawerHeader />}
          testID="demo-drawer-dismissible"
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
          >
            {labelOf(value())} panel
          </Text>
        </View>
      </View>
    </View>
  )
}

export const entry: Entry = {
  id: 'navigation-drawer',
  section: 'components',
  group: 'Navigation',
  title: 'Navigation drawer',
  description: 'Navigation drawers let people switch between UI views on larger devices.',
  spec: 'components/navigation-drawer',
  note:
    'Navigation drawer is no longer recommended in M3 Expressive — prefer the navigation rail on medium and expanded windows, or the navigation bar on compact ones.',
  examples: [
    {
      id: 'modal',
      title: 'Modal',
      source: 'catalog',
      Demo: ModalDemo,
    },
    {
      id: 'standard',
      title: 'Standard (permanent)',
      source: 'catalog',
      Demo: StandardDemo,
    },
    {
      id: 'dismissible',
      title: 'Dismissible',
      source: 'catalog',
      Demo: DismissibleDemo,
    },
  ],
}
