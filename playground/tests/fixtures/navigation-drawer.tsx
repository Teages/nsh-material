/**
 * Test fixture for tests/components/navigation-drawer/navigation-drawer.test.tsx — a screen exercising the
 * rebuilt navigation drawer across the modal (scrim overlay + slide-in sheet),
 * dismissible (open-gated dock) and standard (permanent dock) variants, the
 * divider/sectionLabel entries, the headline row, the icon name|element + badge
 * slots, plus probe Texts bound to navigationDrawerItemColors (icons and pills
 * draw on Canvas/Views, unreadable by spanStyle). Lives in playground/.
 *
 * ROOT-HOSTED MODAL (same approach as playground/fixtures/search-view.tsx): the
 * modal drawer mounts as a SIBLING of the Scroll, directly under the app root —
 * press-open mounts of deep-in-Scroll overlay subtrees have blown the engine's
 * JS budget before; the trigger button lives in the Scroll, the surface lives at
 * the root. The docks are in-flow (no per-press mount cost beyond their own
 * subtree).
 */

import type { NavigationDrawerEntry, NavigationDrawerTokenContract } from '@teages/native-shell-material'
import type { JSX, TextStyle } from 'nsh'
import { Badge, Button, NAVIGATION_DRAWER_TOKEN_NAME, NAVIGATION_DRAWER_TOKENS, NavigationDrawer, navigationDrawerItemColors, useCompTokens } from '@teages/native-shell-material'
import { mount, Scroll, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

/** Modal destinations: presses bump per-id counters (positive control). */
const MODAL_ITEMS: NavigationDrawerEntry[] = [
  { id: 'inbox', label: 'Inbox', icon: 'mail' },
  { id: 'starred', label: 'Starred', icon: 'star' },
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

/**
 * Probe Texts bound to the colors resolver (light-scheme pins; the real
 * drawer spans cover the reactive theme-switch assertions).
 */
function ProbeRow(props: { id: string, selected: boolean, state?: 'hover' | 'focus' | 'pressed' }) {
  // The drawer's own token tree, bound as the drawer binds it.
  const tokens = useCompTokens<NavigationDrawerTokenContract>(
    NAVIGATION_DRAWER_TOKEN_NAME,
    NAVIGATION_DRAWER_TOKENS,
  )
  const c = () =>
    navigationDrawerItemColors({ selected: props.selected, state: props.state }, tokens)
  const probe = (slot: string, color: () => TextStyle['color']): JSX.Element => (
    <View testID={`p-${props.id}-${slot}`}>
      <Text style={{
        fontSize: 14,
        lineHeight: 20,
        color: color(),
      }}
      >{`p-${props.id}-${slot}`}
      </Text>
    </View>
  )
  return (
    <View style={{ flexDirection: 'row', columnGap: 8 }}>
      {probe('icon', () => c().icon)}
      {probe('label', () => c().label)}
      {probe('indicator', () => c().indicator)}
      {probe('hover', () => c().hover)}
      {probe('focus', () => c().focus)}
      {probe('pressed', () => c().pressed)}
    </View>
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

          {/* Colors resolver probes — comp.navigationDrawer's per-state
              color rows (see the header's evidence boundary). */}
          <Caption>Item colors</Caption>
          <View style={{ flexDirection: 'column', rowGap: 8 }}>
            <ProbeRow id="s" selected />
            <ProbeRow id="u" selected={false} />
            <ProbeRow id="u-hover" selected={false} state="hover" />
            <ProbeRow id="u-focus" selected={false} state="focus" />
            <ProbeRow id="u-pressed" selected={false} state="pressed" />
          </View>
        </View>
      </Scroll>

      <Text testID="ev" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {events().length
          ? events().join('|')
          : 'no events'}
      </Text>

      {/* The modal surface, root-hosted as a SIBLING of the Scroll
          (playground/fixtures/search-view.tsx precedent): the overlay positions itself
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
