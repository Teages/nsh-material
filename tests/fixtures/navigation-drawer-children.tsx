/**
 * Test fixture for tests/components/navigation-drawer/navigation-drawer-children.test.tsx — the
 * composable drawer: the caller's `children` in place of `items`, on the standard dock and on the
 * modal, with the body's own scroller on and off. Lives in tests/fixtures/.
 *
 * ROOT-HOSTED MODAL (tests/fixtures/navigation-drawer.tsx precedent): the modal drawer mounts as a
 * SIBLING of the page content, directly under the app root; the trigger button lives in the page,
 * the surface lives at the root. The page is a plain View (no Scroll): nothing here needs one, and
 * the headless screen clips content above a Scroll's origin.
 *
 * The body rows carry their own ids: the drawer derives `<testID>-scrim` and `<testID>-item-<id>`
 * from its own, so two views must never share one.
 */

import { mount, signal, Text, View } from 'nsh'
import { Button, NavigationDrawer } from '../../src/index'
import { BaselineTheme } from './test-theme'

const ROW_TEXT = { fontSize: 14, lineHeight: 20, color: '#000000' }

function Caption(props: { children: string }) {
  return <Text style={ROW_TEXT}>{props.children}</Text>
}

/**
 * A pressable body row: its label says `· pressed` once pressed (readable where the row is, even
 * under the modal scrim), and the press logs `pressed-<id>`.
 */
function BodyRow(props: { id: string, label: string, log: (msg: string) => void }) {
  const pressed = signal(false)
  return (
    <View
      role="button"
      testID={props.id}
      onPress={() => {
        pressed.set(true)
        props.log(`pressed-${props.id}`)
      }}
      style={{ padding: 12 }}
    >
      <Text style={ROW_TEXT}>
        {pressed()
          ? `${props.label} · pressed`
          : props.label}
      </Text>
    </View>
  )
}

/**
 * A body taller than its dock (a row, a 400pt spacer and a row): in a scrolling body the last row
 * is within the scroll's reach; in a plain one it is past the dock's box, off screen.
 */
function TallBody(props: { id: string, log: (msg: string) => void }) {
  return (
    <View style={{ flexDirection: 'column' }}>
      <BodyRow id={`${props.id}-first`} label={`${props.id} first`} log={props.log} />
      <View style={{ height: 400 }} />
      <BodyRow id={`${props.id}-tail`} label={`${props.id} tail`} log={props.log} />
    </View>
  )
}

function NavigationDrawerChildrenApp() {
  const modalOpen = signal(false)
  const events = signal<string[]>([])
  const log = (msg: string) => events.update(all => [...all, msg])

  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      {/* The docks sit left of the modal sheet's 360dp, so the page stays reachable while it is
          open; everything here sits below the status-bar-free top edge. */}
      <View style={{ padding: 16, rowGap: 12 }}>
        {/* 1 — the standard dock with a `children` body, scrolling (the default) */}
        <Caption>Standard dock · children</Caption>
        <View style={{ flexDirection: 'row', height: 300, columnGap: 16 }}>
          <NavigationDrawer variant="standard" headline="Projects" testID="cx-std">
            <TallBody id="cx-std" log={log} />
          </NavigationDrawer>
          <Button
            testID="dx-open"
            label="Open drawer"
            onPress={() => {
              modalOpen.set(true)
              log('open')
            }}
          />
        </View>

        {/* 2 — the standard dock whose body does not scroll */}
        <Caption>Standard dock · scrollable off</Caption>
        <View style={{ flexDirection: 'row', height: 300 }}>
          <NavigationDrawer variant="standard" scrollable={false} testID="cx-fixed">
            <TallBody id="cx-fixed" log={log} />
          </NavigationDrawer>
        </View>
      </View>

      <Text testID="ev" style={ROW_TEXT}>
        {events().length
          ? events().join('|')
          : 'no events'}
      </Text>

      {/* 3 — the modal drawer with a `children` body (root-hosted) */}
      <NavigationDrawer
        open={modalOpen()}
        onDismiss={() => {
          modalOpen.set(false)
          log('dismiss')
        }}
        footer={<BodyRow id="cx-modal-footer" label="Settings" log={log} />}
        testID="cx-modal"
      >
        {/* Clear of the panel's top edge, as a sheet's first row sits below its handle. */}
        <View style={{ height: 24 }} />
        <BodyRow id="cx-modal-account" label="Account" log={log} />
        <BodyRow id="cx-modal-switch" label="Switch workspace" log={log} />
      </NavigationDrawer>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <NavigationDrawerChildrenApp />
  </BaselineTheme>
))
