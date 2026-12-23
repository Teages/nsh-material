/**
 * Navigation suite — the playground: the `NavigationSuite` behind its knobs.
 * `destinations`, `layout`, `railVariant`, `railModal` and `headline` are read
 * live (in a closure, in an `If` branch or in JSX), so a change swaps the
 * presentation in place; `value` and `railOpen` are the state the caller owns,
 * so each seeds a signal in `render` and remounts.
 */

import type { NavigationSuiteEntry } from 'nsh-material'

import { computed, signal, Text, View, windowSize } from 'nsh'
import { Badge, IconButton, NavigationSuite, typeStyleFrom, useMaterialTheme } from 'nsh-material'
import { choice, definePlayground, text, toggle } from '../kit'
import { demoIcon } from '../kit/icons'
import { entry } from './entry'

/** The M3 breakpoints the suite resolves its presentation from. */
const MEDIUM = 600
const EXPANDED = 840
/** The stage pads its content by 24pt on each side; the suite is drawn inside that. */
const STAGE_PADDING = 48

const DESTINATION_IDS = ['inbox', 'search', 'saved', 'settings'] as const

const BASE: NavigationSuiteEntry[] = [
  {
    id: 'inbox',
    label: 'Inbox',
    icon: demoIcon('mail'),
  },
  {
    id: 'search',
    label: 'Search',
    icon: demoIcon('search'),
  },
  {
    id: 'saved',
    label: 'Saved',
    icon: demoIcon('favorite'),
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: demoIcon('settings'),
  },
]

/** The destination presets: the suite forwards section labels and dividers to the drawer only. */
function destinationsFor(preset: string): NavigationSuiteEntry[] {
  if (preset === 'five') {
    return [
      ...BASE,
      {
        id: 'alerts',
        label: 'Alerts',
        icon: demoIcon('bell'),
      },
    ]
  }
  if (preset === 'grouped') {
    return [
      ...BASE.slice(0, 1).map(item => ({
        ...item,
        badge: <Badge count={7} pin />,
        badgeLabel: '7',
      })),
      ...BASE.slice(1, 3),
      { kind: 'divider' },
      { kind: 'sectionLabel', label: 'Workspace' },
      BASE[3],
    ]
  }
  return BASE
}

/** The content pane: the screen the destinations switch between. */
function ContentPane() {
  const md = useMaterialTheme()
  return (
    <View class="w-full flex-col gap-2 p-5">
      <Text
        style={{
          ...typeStyleFrom(md, 'titleMedium'),
          color: md.sys.color.onSurface(),
        }}
      >
        Inbox
      </Text>
      <Text
        style={{
          ...typeStyleFrom(md, 'bodyMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
      >
        A navigation suite presents the same destinations as a navigation bar, a rail or a drawer,
        whichever the window has room for.
      </Text>
    </View>
  )
}

export const playground = definePlayground(entry, {
  knobs: {
    layout: choice(['auto', 'bar', 'rail', 'drawer'], 'auto'),
    destinations: choice(['four', 'five', 'grouped'], 'four'),
    value: choice(DESTINATION_IDS, 'inbox', { remount: true }),
    header: choice(['none', 'menu'], 'none'),
    headline: text('Mail'),
    railVariant: choice(['auto', 'collapsed', 'expanded'], 'auto'),
    railModal: toggle(false),
    railOpen: toggle(true, { remount: true }),
  },
  render: (props, ctx) => {
    // The selection and the modal rail's open flag are the caller's: each press
    // moves one and reports it, it never asks the playground to answer.
    const value = signal<string>(props.value)
    const railOpen = signal(props.railOpen)
    // The suite is drawn at its window class's width: bar on a compact window,
    // collapsed rail on a medium one, expanded rail at expanded widths and up
    // (M3 Expressive's default; the drawer is an explicit opt-in).
    const width = computed(() => {
      const available = windowSize().width
      return (available < MEDIUM
        ? available
        : available < EXPANDED
          ? MEDIUM
          : EXPANDED) - STAGE_PADDING
    })
    return (
      <NavigationSuite
        items={destinationsFor(props.destinations)}
        value={value()}
        onChange={(id) => {
          value.set(id)
          ctx.emit('onChange', id)
        }}
        layout={props.layout}
        railVariant={props.railVariant === 'auto'
          ? undefined
          : props.railVariant}
        railModal={props.railModal}
        railOpen={railOpen()}
        onRailOpenChange={(open) => {
          railOpen.set(open)
          ctx.emit('onRailOpenChange', open)
        }}
        headline={props.headline === ''
          ? undefined
          : props.headline}
        header={props.header === 'menu'
          ? (
              <IconButton
                icon={demoIcon('menu')}
                accessibilityLabel="Menu"
                onPress={() => ctx.emit('onPress', 'menu')}
                testID={`${ctx.testID}-menu`}
              />
            )
          : undefined}
        style={{
          width: width(),
          height: 420,
        }}
        testID={ctx.testID}
      >
        <ContentPane />
      </NavigationSuite>
    )
  },
})
