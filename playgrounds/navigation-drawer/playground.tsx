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

import type { NavigationDrawerEntry } from 'nsh-material'

import { signal, Text, View } from 'nsh'
import { Badge, Button, NavigationDrawer, typeStyleFrom, useMaterialTheme } from 'nsh-material'
import { choice, definePlayground, number, text } from '../kit'
import { demoIcon } from '../kit/icons'
import { entry } from './entry'

const STANDARD: NavigationDrawerEntry[] = [
  {
    id: 'inbox',
    label: 'Inbox',
    icon: demoIcon('mail'),
    activeIcon: demoIcon('mail'),
  },
  {
    id: 'starred',
    label: 'Starred',
    icon: demoIcon('star'),
    activeIcon: demoIcon('star'),
  },
  {
    id: 'sent',
    label: 'Sent',
    icon: demoIcon('arrow-forward'),
    activeIcon: demoIcon('arrow-forward'),
  },
  {
    id: 'trash',
    label: 'Trash',
    icon: demoIcon('delete'),
    activeIcon: demoIcon('delete'),
  },
]

const SECTIONS: NavigationDrawerEntry[] = [
  {
    id: 'inbox',
    label: 'Inbox',
    icon: demoIcon('mail'),
    activeIcon: demoIcon('mail'),
  },
  {
    id: 'starred',
    label: 'Starred',
    icon: demoIcon('star'),
    activeIcon: demoIcon('star'),
  },
  { kind: 'divider' },
  { kind: 'sectionLabel', label: 'Labels' },
  {
    id: 'drafts',
    label: 'Drafts',
    icon: demoIcon('edit'),
  },
  {
    id: 'trash',
    label: 'Trash',
    icon: demoIcon('delete'),
    activeIcon: demoIcon('delete'),
  },
]

/** Built per render: a Badge element runs its component when it is built, under the theme root. */
function badges(): NavigationDrawerEntry[] {
  return [
    {
      id: 'inbox',
      label: 'Inbox',
      icon: demoIcon('mail'),
      activeIcon: demoIcon('mail'),
      badge: <Badge count={12} />,
      badgeLabel: '12 unread',
    },
    {
      id: 'starred',
      label: 'Starred',
      icon: demoIcon('star'),
      activeIcon: demoIcon('star'),
    },
    {
      id: 'sent',
      label: 'Sent',
      icon: demoIcon('arrow-forward'),
      activeIcon: demoIcon('arrow-forward'),
    },
    {
      id: 'trash',
      label: 'Trash',
      icon: demoIcon('delete'),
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
