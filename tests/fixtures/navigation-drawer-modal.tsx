/**
 * Test fixture for tests/components/navigation-drawer/navigation-drawer-modal.test.tsx — the
 * modal drawer on the native modal layer: the open pass (the destinations, a `children` body with
 * and without `initialFocus`), the Tab cycle inside the sheet (a header control, the destination
 * group, a footer control; the page's probe never focused), the native close attempts beside the
 * scrim press and the drag, a sheet without `onDismiss`, a re-open that interrupts an exit, and a
 * sheet whose `variant` flips while it is open. Lives in tests/fixtures/.
 *
 * ROOT-HOSTED MODALS (tests/fixtures/navigation-drawer.tsx precedent): each modal drawer mounts as
 * a SIBLING of the page, directly under the app root. The page is a plain View: nothing here needs
 * a Scroll, and the headless screen clips content above a Scroll's origin.
 *
 * `f8` re-opens the destinations sheet from the keyboard: while a modal shows, the page's triggers
 * are under it and unreachable, so a step cannot press one.
 */

import type { ViewRef } from 'nsh'
import type { NavigationDrawerEntry } from '../../src/index'
import { keymap, mount, signal, Text, View } from 'nsh'
import { NavigationDrawer, TextField } from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

const TEXT = { fontSize: 14, lineHeight: 20, color: '#000000' }

function Caption(props: { children: string, testID?: string }) {
  return <Text testID={props.testID} style={TEXT}>{props.children}</Text>
}

/**
 * A pressable row: its label says `· pressed` once pressed and counts the times it took the
 * keyboard focus; a press logs `pressed-<id>` and then reports to `onPress`.
 */
function Row(props: {
  id: string
  label: string
  log: (msg: string) => void
  onPress?: () => void
  ref?: (node: ViewRef) => void
}) {
  const pressed = signal(false)
  const focuses = signal(0)
  return (
    <View
      ref={props.ref}
      role="button"
      focusable
      testID={props.id}
      onPress={() => {
        pressed.set(true)
        props.log(`pressed-${props.id}`)
        props.onPress?.()
      }}
      onFocus={() => focuses.update(n => n + 1)}
      style={{ padding: 12 }}
    >
      <Text style={TEXT}>
        {`${props.label} · ${pressed()
          ? 'pressed'
          : 'idle'} · focus ${focuses()}`}
      </Text>
    </View>
  )
}

const ITEMS: NavigationDrawerEntry[] = [
  {
    id: 'inbox',
    label: 'Inbox',
    icon: testIcon('mail'),
  },
  {
    id: 'starred',
    label: 'Starred',
    icon: testIcon('star'),
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: testIcon('settings'),
  },
]

function NavigationDrawerModalApp() {
  const itemsOpen = signal(false)
  const childrenOpen = signal(false)
  const focusOpen = signal(false)
  const gatedOpen = signal(false)
  const inputOpen = signal(false)
  const filter = signal('')
  // The fifth sheet: open the whole time, while its `variant` leaves "modal" and comes back.
  const flipVariant = signal<'modal' | 'dismissible'>('modal')
  const flipOpen = signal(false)
  const events = signal<string[]>([])
  const log = (msg: string) => events.update(all => [...all, msg])
  // The page's own Tab stop: whatever has the keyboard focus, this says whether it is this one.
  const bgFocused = signal(false)
  // The `initialFocus` of the third sheet: the second row of its body, read when the sheet opens.
  let aboutNode: ViewRef | undefined

  // `f8` re-opens the destinations sheet (also while a modal shows).
  keymap.bind('f8', () => {
    itemsOpen.set(true)
    log('open-items')
  })
  // The app's earlier global Escape: a showing modal drawer must take the key before it.
  keymap.bind('escape', () => log('global-escape'), { when: 'always' })

  const close = (open: typeof itemsOpen, msg: string) => () => {
    open.set(false)
    log(msg)
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ padding: 16, rowGap: 12 }}>
        {/* The focus-scope probe: the page's first Tab stop. */}
        <View
          role="button"
          focusable
          accessibilityLabel="Background probe"
          testID="bg-probe"
          onFocus={() => bgFocused.set(true)}
          onBlur={() => bgFocused.set(false)}
          style={{ padding: 8, backgroundColor: '#eeeeee', alignSelf: 'flex-start' }}
        >
          <Text style={TEXT}>Background probe</Text>
        </View>
        <Caption testID="bg-focus">
          {`bg-focus:${bgFocused()
            ? 'yes'
            : 'no'}`}
        </Caption>

        <Row
          id="dx-items"
          label="Open destinations"
          log={log}
          onPress={() => {
            itemsOpen.set(true)
            log('open-items')
          }}
        />
        <Row
          id="dx-children"
          label="Open body"
          log={log}
          onPress={() => {
            childrenOpen.set(true)
            log('open-children')
          }}
        />
        <Row
          id="dx-focus"
          label="Open body with initialFocus"
          log={log}
          onPress={() => {
            focusOpen.set(true)
            log('open-focus')
          }}
        />
        <Row
          id="dx-gated"
          label="Open gated"
          log={log}
          onPress={() => {
            gatedOpen.set(true)
            log('open-gated')
          }}
        />
        <Row
          id="dx-input"
          label="Open form"
          log={log}
          onPress={() => {
            inputOpen.set(true)
            log('open-input')
          }}
        />

        {/* 5 — a sheet whose `variant` flips while it is open. Its footer control pins it as a
            dock and back (a page trigger would be under the modal); the row gives the dock its
            box. */}
        <View style={{ flexDirection: 'row', height: 300, columnGap: 16 }}>
          <NavigationDrawer
            variant={flipVariant()}
            open={flipOpen()}
            onDismiss={close(flipOpen, 'dismiss-flip')}
            items={ITEMS}
            onChange={id => log(`picked-${id}`)}
            footer={(
              <Row
                id="dv-pin"
                label={flipVariant() === 'modal'
                  ? 'Pin as dock'
                  : 'Unpin to modal'}
                log={log}
                onPress={() => {
                  flipVariant.update(v => (v === 'modal'
                    ? 'dismissible'
                    : 'modal'))
                  log(`variant-${flipVariant()}`)
                }}
              />
            )}
            testID="mv"
          />
          <Row
            id="dx-flip"
            label="Open the pinning sheet"
            log={log}
            onPress={() => {
              flipOpen.set(true)
              log('open-flip')
            }}
          />
        </View>

        <Text testID="ev" style={TEXT}>
          {events().length
            ? events().join('|')
            : 'no events'}
        </Text>
      </View>

      {/* 1 — destinations, with a control in the header slot and one in the footer slot. */}
      <NavigationDrawer
        open={itemsOpen()}
        onDismiss={close(itemsOpen, 'dismiss-items')}
        items={ITEMS}
        onChange={id => log(`picked-${id}`)}
        header={<Row id="dh-account" label="Account" log={log} />}
        footer={<Row id="dh-footer" label="Footer settings" log={log} />}
        testID="mi"
      />

      {/* 2 — a `children` body that names no `initialFocus`. */}
      <NavigationDrawer
        open={childrenOpen()}
        onDismiss={close(childrenOpen, 'dismiss-children')}
        testID="mc"
      >
        <View style={{ height: 24 }} />
        <Row id="dc-account" label="Account" log={log} />
        <Row id="dc-switch" label="Switch workspace" log={log} />
      </NavigationDrawer>

      {/* 3 — a `children` body whose `initialFocus` is its SECOND row. */}
      <NavigationDrawer
        open={focusOpen()}
        onDismiss={close(focusOpen, 'dismiss-focus')}
        initialFocus={() => aboutNode}
        testID="mf"
      >
        <View style={{ height: 24 }} />
        <Row id="df-projects" label="Projects" log={log} />
        <Row id="df-about" label="About" log={log} ref={node => (aboutNode = node)} />
      </NavigationDrawer>

      {/* 4 — no `onDismiss`: every close attempt is refused. */}
      <NavigationDrawer
        open={gatedOpen()}
        items={ITEMS}
        onChange={id => log(`picked-${id}`)}
        testID="mg"
      />

      {/* 6 — a `children` body with a form field: Escape with the field focused still dismisses. */}
      <NavigationDrawer
        open={inputOpen()}
        onDismiss={close(inputOpen, 'dismiss-input')}
        testID="mt"
      >
        <View style={{ height: 24 }} />
        <TextField
          variant="outlined"
          label="Filter"
          value={filter()}
          onChange={({ value }) => filter.set(value)}
          testID="mt-field"
        />
      </NavigationDrawer>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <NavigationDrawerModalApp />
  </BaselineTheme>
))
