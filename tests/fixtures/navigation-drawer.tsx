/**
 * Test fixture for tests/components/navigation-drawer/navigation-drawer.test.tsx — a screen exercising the
 * rebuilt navigation drawer across the modal (scrim overlay + slide-in sheet),
 * dismissible (open-gated dock) and standard (permanent dock) variants, the
 * divider/sectionLabel entries, the headline row, the icon name|element + badge
 * slots, plus probe Texts bound to navigationDrawerItemColors (icons and pills
 * draw on Canvas/Views, unreadable by spanStyle). Lives in tests/fixtures/.
 *
 * ROOT-HOSTED MODAL (same approach as tests/fixtures/search-view.tsx): the
 * modal drawer mounts as a SIBLING of the Scroll, directly under the app root —
 * press-open mounts of deep-in-Scroll overlay subtrees have blown the engine's
 * JS budget before; the trigger button lives in the Scroll, the surface lives at
 * the root. The docks are in-flow (no per-press mount cost beyond their own
 * subtree).
 */

import type { ViewRef } from 'nsh'
import type { NavigationDrawerEntry } from '../../src/index'
import { mount, Scroll, signal, Text, View } from 'nsh'
import { Badge, Button, NavigationDrawer } from '../../src/index'
import { BaselineTheme } from './test-theme'

/** Modal destinations: presses bump per-id counters (positive control). */
const MODAL_ITEMS: NavigationDrawerEntry[] = [
  { id: 'inbox', label: 'Inbox', icon: 'mail' },
  // A destination whose visible text is ambiguous: the hub's clarified
  // a11y label rides `accessibilityLabel` ("Recent images" for "Recents").
  {
    id: 'starred',
    label: 'Starred',
    icon: 'star',
    accessibilityLabel: 'Starred items',
  },
  { id: 'settings', label: 'Settings', icon: 'settings' },
]
const DOCK_ITEMS: NavigationDrawerEntry[] = [
  { id: 'inbox', label: 'Inbox', icon: 'mail' },
  { id: 'starred', label: 'Starred', icon: 'star' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
]

function Caption(props: { children: string }) {
  return <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>{props.children}</Text>
}

/** Press counter Text for one modal destination. */
function Count(props: { id: string, counts: () => Record<string, number> }) {
  return (
    <Text testID={`c-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
      {props.counts()[props.id] ?? 0}
    </Text>
  )
}

function NavigationDrawerDemoApp() {
  const sel = signal('inbox')
  const modalOpen = signal(false)
  const dockOpen = signal(true)
  const counts = signal<Record<string, number>>({})
  const events = signal<string[]>([])
  const bump = (id: string) => counts.update(c => ({ ...c, [id]: (c[id] ?? 0) + 1 }))
  const log = (msg: string) => events.update(e => [...e, msg])
  // Roving/channel demo: the selected value + the focus sinks around the
  // drawer (the headless engine has no focused() accessor).
  const rovingSel = signal('alpha')
  const rovingFocus = signal('')
  let rovingBeforeNode: ViewRef | undefined
  const rovingItems: NavigationDrawerEntry[] = [
    { id: 'alpha', label: 'Alpha', icon: 'home' },
    { id: 'beta', label: 'Beta', icon: 'mail' },
    // Disabled: skipped by the roving and inert to presses.
    {
      id: 'gamma',
      label: 'Gamma',
      icon: 'settings',
      disabled: true,
    },
    // The badge element is visual; badgeLabel is what the row's ONE name
    // carries after the destination.
    {
      id: 'delta',
      label: 'Delta',
      icon: 'star',
      badge: <Badge count={2} />,
      badgeLabel: '2 unread',
    },
  ]
  // Anatomy entries carry JSX slots (element icon, badge) — built in the
  // component body, never at module scope (a JSX element is a native
  // renderer call; module-scope elements would mount outside any app).
  const richItems: NavigationDrawerEntry[] = [
    { kind: 'sectionLabel', label: 'Labels' },
    {
      id: 'work',
      label: 'Work',
      icon: 'star',
      activeIcon: 'check-circle',
    },
    { kind: 'divider' },
    {
      id: 'social',
      label: 'Social',
      icon: <Text testID="rich-el-icon">E</Text>,
      badge: <Badge count={3} />,
    },
    { id: 'account', label: 'Account' },
  ]

  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <Scroll style={{ flex: 1 }}>
        <View style={{ flexDirection: 'column', rowGap: 24, padding: 16 }}>
          {/* Headless screen engine: scroll content ABOVE the content
              origin is clipped (nsh-testing screen.rs shown()) — the
              first row's controls must sit below the scroll origin
              (≥184dp of content above it; fab-menu precedent). */}
          <View style={{ height: 200 }} />

          {/* 1 — modal trigger + counters (the surface is root-hosted) */}
          <Caption>Modal drawer (root-hosted overlay)</Caption>
          <View style={{ flexDirection: 'row', columnGap: 16, alignItems: 'center' }}>
            <Button
              testID="dx-open"
              label="Open drawer"
              onPress={() => {
                modalOpen.set(true)
                log('open')
              }}
            />
            <View style={{ flexDirection: 'row', columnGap: 8 }}>
              <Count id="mx-inbox" counts={() => counts()} />
              <Count id="mx-starred" counts={() => counts()} />
              <Count id="mx-settings" counts={() => counts()} />
            </View>
          </View>

          {/* 2 — dismissible dock: gated by open */}
          <Caption>Dismissible dock</Caption>
          <View style={{ flexDirection: 'row', height: 420, columnGap: 16 }}>
            <NavigationDrawer
              variant="dismissible"
              open={dockOpen()}
              items={DOCK_ITEMS}
              value={sel()}
              onChange={id => sel.set(id)}
              testID="dx-dock"
            />
            <View style={{ flexDirection: 'column', rowGap: 8 }}>
              <Button
                testID="dx-dock-toggle"
                label="Toggle dock"
                onPress={() => dockOpen.update(o => !o)}
              />
            </View>
          </View>

          {/* 3 — standard dock: permanently visible, open ignored */}
          <Caption>Standard dock (open ignored)</Caption>
          <View style={{ flexDirection: 'row', height: 420 }}>
            <NavigationDrawer
              variant="standard"
              open={false}
              items={DOCK_ITEMS}
              value={sel()}
              onChange={id => sel.set(id)}
              testID="dx-std"
            />
          </View>

          {/* 4 — anatomy: headline, section label, divider, element
              icon, badge, icon-less item */}
          <Caption>Anatomy (headline, entries, slots)</Caption>
          <View style={{ flexDirection: 'row', height: 480 }}>
            <NavigationDrawer
              variant="standard"
              open={false}
              headline="Mail"
              items={richItems}
              value="work"
              testID="dx-rich"
            />
          </View>

          {/* 5 — roving + channels: one Tab stop, Up/Down between the
              enabled destinations, disabled skipped, badgeLabel in the
              row's name. The focus sinks bracket the drawer so the Tab
              leaving the group is observable. */}
          <Caption>Roving + item channels (standard dock)</Caption>
          <View style={{
            flexDirection: 'row',
            height: 420,
            columnGap: 8,
            alignItems: 'flex-start',
          }}
          >
            <View
              role="button"
              accessibilityLabel="Focus before the roving drawer"
              focusable
              ref={node => (rovingBeforeNode = node)}
              onFocus={() => rovingFocus.set('before')}
              testID="dx-roving-before"
              style={{ padding: 8, backgroundColor: '#eeeeee' }}
            >
              <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Before</Text>
            </View>
            <NavigationDrawer
              variant="standard"
              items={rovingItems}
              value={rovingSel()}
              onChange={id => rovingSel.set(id)}
              testID="dx-roving"
            />
            <View
              role="button"
              accessibilityLabel="After the roving drawer"
              focusable
              onFocus={() => rovingFocus.set('after')}
              testID="dx-roving-after"
              style={{ padding: 8, backgroundColor: '#eeeeee' }}
            >
              <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>After</Text>
            </View>
          </View>
          <View
            role="button"
            accessibilityLabel="Focus the roving drawer's before sink"
            onPress={() => rovingBeforeNode?.focus()}
            testID="dx-roving-focus-before"
            style={{ padding: 8, backgroundColor: '#dddddd', alignSelf: 'flex-start' }}
          >
            <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Focus the roving start</Text>
          </View>
          <Caption>{`roving: ${rovingSel()} · focus ${rovingFocus()}`}</Caption>

          {/* Colors resolver probes — comp.navigationDrawer's per-state
              color rows (see the header's evidence boundary). */}
          <Caption>Item colors</Caption>
          <View style={{ flexDirection: 'column', rowGap: 8 }}>
          </View>
        </View>
      </Scroll>

      <Text testID="ev" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {events().length
          ? events().join('|')
          : 'no events'}
      </Text>

      {/* The modal surface, root-hosted as a SIBLING of the Scroll
          (tests/fixtures/search-view.tsx precedent): the overlay positions itself
          against the app root; the later sibling stacks over the Scroll
          while open. Item presses keep it open (the caller owns open —
          onDismiss is the ONLY close path here besides the toggle). */}
      <NavigationDrawer
        variant="modal"
        open={modalOpen()}
        onDismiss={() => {
          modalOpen.set(false)
          log('dismiss')
        }}
        items={MODAL_ITEMS}
        value={sel()}
        onChange={(id) => {
          sel.set(id)
          bump(`mx-${id}`)
        }}
        testID="mx"
      />
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <NavigationDrawerDemoApp />
  </BaselineTheme>
))
