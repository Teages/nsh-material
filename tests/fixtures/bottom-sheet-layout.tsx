/**
 * Test fixture for tests/components/bottom-sheet/bottom-sheet-layout.test.tsx — the card's
 * LAYOUT options: the skipped partial anchor (`skipPartiallyExpanded`), the pinned `header` /
 * `footer` slots (fixed, and removed at runtime), the non-scrolling body (`scrollable={false}`) and
 * the `maxHeight` cap, on the modal surface and on the standard dock. Lives in tests/fixtures/.
 *
 * ROOT-HOSTED MODALS (the tests/fixtures/bottom-sheet.tsx precedent): the modal sheets mount as
 * SIBLINGS of the page content, directly under the app root; the trigger buttons live in the
 * page, the surfaces live at the root. The page is a plain View (no Scroll): nothing here
 * needs one, and the headless screen clips content above a Scroll's origin.
 *
 * The sheet derives `<testID>-header` / `-footer` for the slots it renders around the caller's
 * elements, so the elements here carry other ids (`-title`, `-actions`): two views must never
 * share a test id.
 *
 * THE ANCHOR OBSERVABLE is the content's PAGE position, read with `measure()` from the row of
 * `TopProbe` buttons (the card is bottom-anchored, so a taller anchor moves the content up;
 * `shows` counts scrollable content as on screen, so it cannot read the anchor).
 */

import type { ViewRef } from 'nsh'

import { mount, signal, Text, View } from 'nsh'
import { BottomSheet, Button } from '../../src/index'
import { BaselineTheme } from './test-theme'

function Caption(props: { children: string }) {
  return <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>{props.children}</Text>
}

/** A 1pt view whose page position the Measure button beside it reports as `top-<id>:<y>`. */
function TopProbe(props: { id: string }) {
  const top = signal(-1)
  let node: ViewRef | undefined
  const measure = () => {
    void node?.measure().then((m) => {
      if (m !== null)
        top.set(Math.round(m.pagePosition.y))
    })
  }
  return (
    <View style={{ flexDirection: 'column', rowGap: 4 }}>
      <View
        style={{ height: 1 }}
        ref={(n) => {
          node = n
        }}
        onLayout={measure}
      />
      <Button
        variant="text"
        testID={`${props.id}-measure`}
        label="Measure"
        onPress={measure}
      />
      <Text testID={`${props.id}-top`} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`top-${props.id}:${top()}`}
      </Text>
    </View>
  )
}

/** Content taller than the house cap: the body keeps a real scroll range in every card. */
function TallBody(props: { id: string }) {
  return (
    <>
      <Text style={{ fontSize: 16, lineHeight: 24, color: '#000000' }}>First row</Text>
      <View style={{ height: 760 }} />
      <Text testID={`${props.id}-last`} style={{ fontSize: 16, lineHeight: 24, color: '#000000' }}>
        Last row
      </Text>
    </>
  )
}

function SheetText(props: { id: string, children: string }) {
  return (
    <Text testID={props.id} style={{ fontSize: 16, lineHeight: 24, color: '#000000' }}>
      {props.children}
    </Text>
  )
}

function BottomSheetLayoutApp() {
  const skipOpen = signal(false)
  const tallOpen = signal(false)
  const pinnedOpen = signal(false)
  const plainOpen = signal(false)
  const cappedOpen = signal(false)
  // The dock whose pinned slots come and go while it stays mounted.
  const liveSlots = signal({ header: true, footer: true })
  const events = signal<string[]>([])
  const log = (msg: string) => events.update(all => [...all, msg])

  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ padding: 16, rowGap: 8 }}>
        <Button
          testID="dx-skip"
          label="Open skipping sheet"
          onPress={() => skipOpen.set(true)}
        />
        <Button
          testID="dx-tall"
          label="Open anchored sheet"
          onPress={() => tallOpen.set(true)}
        />
        <Button
          testID="dx-pinned"
          label="Open pinned sheet"
          onPress={() => pinnedOpen.set(true)}
        />
        <Button
          testID="dx-plain"
          label="Open fixed body"
          onPress={() => plainOpen.set(true)}
        />
        <Button
          testID="dx-capped"
          label="Open capped sheet"
          onPress={() => cappedOpen.set(true)}
        />
        <Caption>Standard docks</Caption>
        {/* The anchored dock with both pinned slots: the expanded height must count them. */}
        <BottomSheet
          variant="standard"
          open={false}
          peekHeight={56}
          accessibilityLabel="Pinned dock handle"
          header={<SheetText id="sd-pinned-title">Dock header</SheetText>}
          footer={<SheetText id="sd-pinned-actions">Dock footer</SheetText>}
          testID="sd-pinned"
        >
          <SheetText id="sd-pinned-first">Dock first row</SheetText>
          {/* Both docks stay on screen once expanded, one under the other. */}
          <View style={{ height: 120 }} />
          <SheetText id="sd-pinned-tail">Dock tail row</SheetText>
        </BottomSheet>
        {/* The anchored dock whose body does not scroll. */}
        <BottomSheet
          variant="standard"
          open={false}
          peekHeight={56}
          scrollable={false}
          accessibilityLabel="Fixed dock handle"
          testID="sd-plain"
        >
          <SheetText id="sd-plain-first">Fixed first row</SheetText>
          <View style={{ height: 120 }} />
          <SheetText id="sd-plain-tail">Fixed tail row</SheetText>
        </BottomSheet>
        {/* The anchored dock whose pinned slots the caller removes and brings back at runtime:
            the one that left must stop counting toward the expanded height. */}
        <BottomSheet
          variant="standard"
          open={false}
          peekHeight={56}
          accessibilityLabel="Live slots handle"
          header={liveSlots().header
            ? <SheetText id="sd-live-title">Live header</SheetText>
            : undefined}
          footer={liveSlots().footer
            ? <SheetText id="sd-live-actions">Live footer</SheetText>
            : undefined}
          testID="sd-live"
        >
          <SheetText id="sd-live-first">Live first row</SheetText>
          <View style={{ height: 120 }} />
          <SheetText id="sd-live-tail">Live tail row</SheetText>
        </BottomSheet>
        <Button
          variant="text"
          testID="dx-live-header"
          label="Toggle live header"
          onPress={() => liveSlots.update(slots => ({ ...slots, header: !slots.header }))}
        />
        <Button
          variant="text"
          testID="dx-live-footer"
          label="Toggle live footer"
          onPress={() => liveSlots.update(slots => ({ ...slots, footer: !slots.footer }))}
        />
      </View>

      <Text testID="ev" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {events().length
          ? events().join('|')
          : 'no events'}
      </Text>

      {/* The skipping modal: the same tall content as the anchored one, no partial anchor. */}
      <BottomSheet
        open={skipOpen()}
        skipPartiallyExpanded
        onDismiss={() => {
          skipOpen.set(false)
          log('dismiss-skip')
        }}
        testID="skip"
      >
        <TopProbe id="skip" />
        <TallBody id="skip" />
      </BottomSheet>

      {/* The anchored modal: the positive control — the same content, the house half anchor. */}
      <BottomSheet
        open={tallOpen()}
        onDismiss={() => {
          tallOpen.set(false)
          log('dismiss-tall')
        }}
        testID="tall"
      >
        <TopProbe id="tall" />
        <TallBody id="tall" />
      </BottomSheet>

      {/* The pinned modal: header and footer around an overflowing body. */}
      <BottomSheet
        open={pinnedOpen()}
        header={<SheetText id="pin-title">Pinned header</SheetText>}
        footer={<SheetText id="pin-actions">Pinned footer</SheetText>}
        onDismiss={() => {
          pinnedOpen.set(false)
          log('dismiss-pin')
        }}
        testID="pin"
      >
        <TallBody id="pin" />
      </BottomSheet>

      {/* The fixed-body modal: no scroll view around the content. */}
      <BottomSheet
        open={plainOpen()}
        scrollable={false}
        maxHeight={300}
        onDismiss={() => {
          plainOpen.set(false)
          log('dismiss-plain')
        }}
        testID="plain"
      >
        <TallBody id="plain" />
      </BottomSheet>

      {/* The capped modal: a numeric maxHeight under the content's height. */}
      <BottomSheet
        open={cappedOpen()}
        maxHeight={300}
        onDismiss={() => {
          cappedOpen.set(false)
          log('dismiss-capped')
        }}
        testID="capped"
      >
        <TallBody id="capped" />
      </BottomSheet>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <BottomSheetLayoutApp />
  </BaselineTheme>
))
