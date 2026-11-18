/**
 * Navigation drawer — catalog entry.
 *
 * Modal, standard (permanent) and dismissible demos; each owns its own
 * selection signal so
 * the panels stay independent. The Expressive update marks the drawer as
 * no longer recommended in favour of the navigation rail or navigation bar.
 */

import type { IconSvg, NavigationDrawerItem } from '@teages/native-shell-material'

import type { Entry } from '../../model'
import { Button, NavigationDrawer, typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

/** specs.md container width. A narrower host shrinks the sheet below this. */
const DRAWER_WIDTH = 360
/**
 * Room kept for the content column beside a standard or dismissible dock
 * (guidelines: the standard drawer stays next to app content).
 */
const CONTENT_COLUMN_MIN = 128
/** Border and rounding so the measured frame does not clip the column. */
const FRAME_CHROME = 8
/**
 * Trailing strip the modal sheet leaves uncovered. 56dp keeps the scrim a
 * tappable target when the demo card is narrower than 360dp.
 */
const MODAL_SCRIM_GUTTER = 56

/**
 * Preferred drawer width for a measured host. `undefined` keeps the 360dp
 * token. Below that, the sheet yields `reserve` points to the content column
 * or the modal scrim.
 */
function fittedDrawerWidth(hostWidth: number, reserve: number): number | undefined {
  if (!(hostWidth > 0))
    return undefined
  const room = hostWidth - reserve
  if (room >= DRAWER_WIDTH)
    return undefined
  return Math.max(0, room)
}

/** Filled pair for the catalog destinations (accessibility.md Visual indicators). */
const FILLED_MAIL: IconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z"/></svg>`
const FILLED_STAR: IconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>`
const FILLED_SEND: IconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M12 4 10.59 5.41 16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z"/></svg>`
const FILLED_DELETE: IconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>`

const DRAWER_ITEMS: NavigationDrawerItem[] = [
  {
    id: 'inbox',
    label: 'Inbox',
    icon: 'mail',
    activeIcon: FILLED_MAIL,
  },
  {
    id: 'starred',
    label: 'Starred',
    icon: 'star',
    activeIcon: FILLED_STAR,
  },
  {
    id: 'sent',
    label: 'Sent',
    icon: 'arrow-forward',
    activeIcon: FILLED_SEND,
  },
  {
    id: 'trash',
    label: 'Trash',
    icon: 'delete',
    activeIcon: FILLED_DELETE,
  },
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
  const host = signal(0)
  const drawerWidth = () => fittedDrawerWidth(host(), MODAL_SCRIM_GUTTER)
  return (
    <View class="w-full flex-col gap-3">
      <View
        onLayout={({ bounds }) => {
          const next = Math.round(bounds.size.width)
          if (next !== host())
            host.set(next)
        }}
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
          onChange={(id) => {
            value.set(id)
            open.set(false)
          }}
          width={drawerWidth()}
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
        Selecting a destination dismisses the drawer, as do the scrim and Escape.
      </Text>
    </View>
  )
}

function StandardDemo() {
  const md = useMaterialTheme()
  const value = signal('inbox')
  const host = signal(0)
  const drawerWidth = () => fittedDrawerWidth(host(), CONTENT_COLUMN_MIN + FRAME_CHROME)
  return (
    <View class="w-full flex-col gap-3">
      <View
        onLayout={({ bounds }) => {
          const next = Math.round(bounds.size.width)
          if (next !== host())
            host.set(next)
        }}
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
          width={drawerWidth()}
          header={<DrawerHeader />}
          footer={<DrawerFooter />}
          testID="demo-drawer-standard"
          style={{ flexShrink: 1, minWidth: 0 }}
        />
        <View
          style={{
            backgroundColor: md.sys.color.surfaceContainerLow(),
            minWidth: CONTENT_COLUMN_MIN,
            flexShrink: 0,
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
  const host = signal(0)
  const drawerWidth = () => fittedDrawerWidth(host(), CONTENT_COLUMN_MIN + FRAME_CHROME)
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
        onLayout={({ bounds }) => {
          const next = Math.round(bounds.size.width)
          if (next !== host())
            host.set(next)
        }}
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
          width={drawerWidth()}
          header={<DrawerHeader />}
          testID="demo-drawer-dismissible"
          style={{ flexShrink: 1, minWidth: 0 }}
        />
        <View
          style={{
            backgroundColor: md.sys.color.surfaceContainerLow(),
            minWidth: CONTENT_COLUMN_MIN,
            flexShrink: 0,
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
