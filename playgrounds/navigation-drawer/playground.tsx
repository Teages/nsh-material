/**
 * Navigation drawer — the playground: the `NavigationDrawer` behind its knobs.
 * The drawer is an overlay, so the subject is the trigger `Button` that opens
 * it; `value` is the state the caller owns, so the knob that sets it remounts,
 * while the press flips the subject's own signal and reports the id. The other
 * knobs are read in the drawer's closures, live.
 *
 * The sheet's container row is 100% high, so the entry declares a stage height
 * and the subject fills it; the modal overlay is absolute inside the same box.
 */

import type { NavigationDrawerEntry, NavigationDrawerItem } from 'nsh-material'

import { signal, Text, View } from 'nsh'
import { Badge, Button, NavigationDrawer, typeStyleFrom, useMaterialTheme } from 'nsh-material'
import { choice, definePlayground, number, text } from '../kit'
import { entry } from './entry'

/** The filled half of the icon pair the hub asks for on the selected destination. */
function filledIcon(d: string): NavigationDrawerItem['activeIcon'] {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="${d}"/></svg>`
}

const FILLED_MAIL = filledIcon('M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4-8 5-8-5V6l8 5 8-5z')
const FILLED_STAR = filledIcon('M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z')
const FILLED_SEND = filledIcon('M12 4 10.59 5.41 16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z')
const FILLED_DELETE = filledIcon('M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z')

const STANDARD: NavigationDrawerEntry[] = [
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

const SECTIONS: NavigationDrawerEntry[] = [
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
  { kind: 'divider' },
  { kind: 'sectionLabel', label: 'Labels' },
  { id: 'drafts', label: 'Drafts', icon: 'edit' },
  {
    id: 'trash',
    label: 'Trash',
    icon: 'delete',
    activeIcon: FILLED_DELETE,
  },
]

/** Built per render: a Badge element runs its component when it is built, under the theme root. */
function badges(): NavigationDrawerEntry[] {
  return [
    {
      id: 'inbox',
      label: 'Inbox',
      icon: 'mail',
      activeIcon: FILLED_MAIL,
      badge: <Badge count={12} />,
      badgeLabel: '12 unread',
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
      disabled: true,
    },
  ]
}

function itemSet(name: string): NavigationDrawerEntry[] {
  if (name === 'sections')
    return SECTIONS
  if (name === 'badges')
    return badges()
  return STANDARD
}

const HEADERS = ['none', 'title'] as const
const FOOTERS = ['none', 'account'] as const

export const playground = definePlayground(entry, {
  knobs: {
    // The presentation is structural (a dock or the overlay), and the open flag
    // starts from it: the docked variants begin open, the modal stays closed
    // until the trigger.
    variant: choice(['modal', 'standard', 'dismissible'], 'modal', { remount: true }),
    items: choice(['standard', 'sections', 'badges'], 'standard'),
    headline: text('Mail'),
    header: choice(HEADERS, 'none'),
    footer: choice(FOOTERS, 'none'),
    width: number(360, { min: 240, max: 400, step: 8 }),
    value: choice([
      'inbox',
      'starred',
      'sent',
      'drafts',
      'trash',
    ], 'inbox', { label: 'Selected', remount: true }),
  },
  render: (props, ctx) => {
    const md = useMaterialTheme()
    const open = signal(props.variant !== 'modal')
    const value = signal<string>(props.value)
    return (
      <View
        class="relative w-full flex-1 flex-col items-start gap-3"
        style={{ minHeight: 0 }}
      >
        <Button
          label="Open drawer"
          variant="tonal"
          onPress={() => open.set(true)}
          testID={ctx.testID}
        />
        <NavigationDrawer
          open={open()}
          variant={props.variant}
          items={itemSet(props.items)}
          value={value()}
          onChange={(id) => {
            value.set(id)
            ctx.emit('onChange', id)
          }}
          onDismiss={() => {
            open.set(false)
            ctx.emit('onDismiss')
          }}
          headline={props.headline === ''
            ? undefined
            : props.headline}
          header={props.header === 'title'
            ? (
                <Text
                  style={{
                    ...typeStyleFrom(md, 'titleLarge'),
                    color: md.sys.color.onSurface(),
                  }}
                >
                  Mail
                </Text>
              )
            : undefined}
          footer={props.footer === 'account'
            ? (
                <Text
                  style={{
                    ...typeStyleFrom(md, 'bodySmall'),
                    color: md.sys.color.onSurfaceVariant(),
                  }}
                >
                  alex@mail.example · 12 unread
                </Text>
              )
            : undefined}
          width={props.width}
          testID={`${ctx.testID}-drawer`}
        />
      </View>
    )
  },
}, {
  fill: true,
  // The docked sheet is 360 wide: example cells wrap at its width and shrink to a narrow stage.
  cell: 360,
})
