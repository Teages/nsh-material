/**
 * Test fixture for tests/components/bottom-sheet/bottom-sheet.test.tsx — a screen exercising the
 * rebuilt bottom sheet across the modal (scrim overlay + docked sheet) and
 * standard (inline dock, open ignored) variants, the drag handle (labeled
 * button, default close on modal), the dismissal paths (scrim / Escape / drag /
 * handle) and the dragHandle={false} anatomy. The sheet's colours are
 * DECLARED in its `tokens.ts` and resolved by the token suite; painted
 * pixels stay with `tools/catalog-visual.mts`. Lives in tests/fixtures/.
 *
 * ROOT-HOSTED MODAL (same approach as tests/fixtures/navigation-drawer.tsx):
 * the modal sheets mount as SIBLINGS of the Scroll, directly under the app root
 * — press-open mounts of deep-in-Scroll overlay subtrees have blown the engine's
 * JS budget before; the trigger buttons live in the Scroll, the surfaces live at
 * the root. The standard dock is in-flow (no mount machinery at all).
 */

import type { ViewRef } from 'nsh'

import { mount, Scroll, signal, Text, View } from 'nsh'
import { BottomSheet, Button } from '../../src/index'
import { BaselineTheme } from './test-theme'

function Caption(props: { children: string }) {
  return <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>{props.children}</Text>
}

/** Press counter Text (positive control for the sheet's content rows). */
function Count(props: { id: string, counts: () => Record<string, number> }) {
  return (
    <Text testID={`c-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
      {props.counts()[props.id] ?? 0}
    </Text>
  )
}

/**
 * The anchor observable: `measure()` reports the sheet content's PAGE position —
 * the card is bottom-anchored, so a taller anchor moves the content up (the
 * headless tree's `shows` counts any scrollable content as on screen, so the
 * anchor cannot be read from visibility). The Measure button re-measures after
 * the handle or a body scroll moved things.
 */
function ContentTopProbe() {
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
      <View style={{ flexDirection: 'row', columnGap: 8, alignItems: 'center' }}>
        <Button testID="tall-measure" label="Measure" onPress={measure} />
        <Text testID="tall-top" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`top:${top()}`}
        </Text>
      </View>
    </View>
  )
}

function BottomSheetDemoApp() {
  const modalOpen = signal(false)
  const noHandleOpen = signal(false)
  const tallOpen = signal(false)
  // The anchored standard dock's reported anchor (R27 row B).
  const anchoredExpanded = signal(false)
  const stubbornOpen = signal(false)
  const counts = signal<Record<string, number>>({})
  const events = signal<string[]>([])
  const bump = (id: string) => counts.update(c => ({ ...c, [id]: (c[id] ?? 0) + 1 }))
  const log = (msg: string) => events.update(e => [...e, msg])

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
          <Caption>Modal sheet (root-hosted overlay)</Caption>
          <View style={{ flexDirection: 'row', columnGap: 16, alignItems: 'center' }}>
            <Button
              testID="dx-open"
              label="Open sheet"
              onPress={() => {
                modalOpen.set(true)
                log('open')
              }}
            />
            <View style={{ flexDirection: 'row', columnGap: 8 }}>
              <Count id="share" counts={() => counts()} />
              <Count id="del" counts={() => counts()} />
            </View>
          </View>

          {/* 2 — standard dock: inline, `open` ignored, no dismissal
              machinery; the handle speaks only through onHandlePress */}
          <Caption>Standard dock (open ignored)</Caption>
          <View style={{ flexDirection: 'column', rowGap: 8 }}>
            <BottomSheet
              variant="standard"
              open={false}
              accessibilityLabel="Dock handle"
              onHandlePress={() => log('std-handle')}
              testID="sd"
            >
              <View style={{ flexDirection: 'row', columnGap: 12, alignItems: 'center' }}>
                <Button
                  testID="sd-act"
                  label="Standard action"
                  onPress={() => bump('sd')}
                />
                <Count id="sd" counts={() => counts()} />
              </View>
            </BottomSheet>
          </View>

          {/* 2b — the ANCHORED standard dock (R27 row B): peekHeight gives the
              dock androidx BottomSheetScaffold's collapsed/expanded anchors;
              the handle press and a drag toggle them, and the tail row is the
              anchor observable (clipped while collapsed). */}
          <Caption>Standard dock (peek anchors)</Caption>
          <View style={{ flexDirection: 'column', rowGap: 8 }}>
            <BottomSheet
              variant="standard"
              open={false}
              peekHeight={56}
              accessibilityLabel="Anchored dock handle"
              onExpandedChange={expanded => anchoredExpanded.set(expanded)}
              testID="sd-anchored"
            >
              <Text style={{ fontSize: 16, lineHeight: 24, color: '#000000' }}>Anchored dock</Text>
              <View style={{ height: 200 }} />
              <Text testID="sd-anchored-tail" style={{ fontSize: 16, lineHeight: 24, color: '#000000' }}>
                Anchored dock tail
              </Text>
            </BottomSheet>
          </View>
          <Text testID="c-sd-anchored" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            {`anchored: ${anchoredExpanded()
              ? 'expanded'
              : 'collapsed'}`}
          </Text>

          {/* 3 — no-handle modal trigger */}
          <Caption>No-handle modal</Caption>
          <Button
            testID="dx-open-nohandle"
            label="Open no-handle sheet"
            onPress={() => {
              noHandleOpen.set(true)
              log('open-nohandle')
            }}
          />

          {/* 4 — a TALL sheet (content beyond the partial anchor) and a
              sheet whose caller refuses every dismissal. */}
          <Caption>Tall sheet (anchors + internal scroll)</Caption>
          <View style={{ flexDirection: 'row', columnGap: 16 }}>
            <Button
              testID="dx-open-tall"
              label="Open tall sheet"
              onPress={() => {
                tallOpen.set(true)
                log('open-tall')
              }}
            />
            <Button
              testID="dx-open-stub"
              label="Open undismissable sheet"
              onPress={() => {
                stubbornOpen.set(true)
                log('open-stub')
              }}
            />
          </View>

          {/* Colors resolver probes — md.comp.sheet.bottom's color rows
              (see the header's evidence boundary). */}
          <Caption>Sheet colors</Caption>
          <View style={{ flexDirection: 'row', columnGap: 24 }}>
            <View style={{ flexDirection: 'column', rowGap: 8 }}>
              <Caption>modal</Caption>
            </View>
            <View style={{ flexDirection: 'column', rowGap: 8 }}>
              <Caption>standard</Caption>
            </View>
          </View>
        </View>
      </Scroll>

      <Text testID="ev" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {events().length
          ? events().join('|')
          : 'no events'}
      </Text>

      {/* The modal surface, root-hosted as a SIBLING of the Scroll
          (tests/fixtures/navigation-drawer.tsx precedent): the overlay positions
          itself against the app root; the later sibling stacks over the
          Scroll while open. Content presses keep it open (the caller
          owns open — the counters bump, nothing dismisses). */}
      <BottomSheet
        open={modalOpen()}
        onDismiss={() => {
          modalOpen.set(false)
          log('dismiss')
        }}
        testID="mx"
      >
        <Text style={{ fontSize: 16, lineHeight: 24, color: '#000000' }}>Sheet actions</Text>
        <View style={{ flexDirection: 'row', columnGap: 12, paddingTop: 8 }}>
          <Button
            testID="mx-act-share"
            label="Share"
            onPress={() => bump('share')}
          />
          <Button
            testID="mx-act-del"
            label="Delete"
            onPress={() => bump('del')}
          />
        </View>
        {/* Filler: keeps the card ≈220dp tall so the drag test's 100pt
            downward drag starts at the card middle AND stays on screen
            (a bottom-anchored card's middle + drag must clear the bottom
            edge; it also puts the drag past the 0.4×height distance
            threshold on the real measured height). */}
        <View style={{ height: 80 }} />
      </BottomSheet>

      {/* The no-handle modal: dragHandle={false} drops the handle row
          entirely (hub: the handle is optional anatomy); dismissal rides
          the scrim/Escape only. */}
      <BottomSheet
        open={noHandleOpen()}
        onDismiss={() => {
          noHandleOpen.set(false)
          log('dismiss-nohandle')
        }}
        dragHandle={false}
        testID="mn"
      >
        <Text style={{
          fontSize: 16,
          lineHeight: 24,
          color: '#000000',
          paddingBottom: 16,
        }}
        >
          No handle here
        </Text>
      </BottomSheet>

      {/* The TALL sheet: its natural content height exceeds the partial anchor
          (50% of the 844pt headless window), so it has TWO anchors — the handle
          cycles partial ↔ expanded (hub §Expansion) — and the body scrolls
          inside the anchored height (§Behavior). The tail row is the anchor
          observable: clipped at partial, visible once expanded or scrolled. */}
      <BottomSheet
        open={tallOpen()}
        onDismiss={() => {
          tallOpen.set(false)
          log('dismiss-tall')
        }}
        testID="tall"
      >
        <ContentTopProbe />
        <Text style={{ fontSize: 16, lineHeight: 24, color: '#000000' }}>Tall sheet</Text>
        {/* Taller than the house 80% cap, so the body keeps a real scroll
            range inside the natural-height card (the offset model fills the
            card with content; the sheet is translated, not shortened). */}
        <View style={{ height: 760 }} />
        <Text testID="tall-last" style={{ fontSize: 16, lineHeight: 24, color: '#000000' }}>
          Last row
        </Text>
      </BottomSheet>

      {/* A sheet whose caller passes NO onDismiss: every dismissal attempt is
          refused and the surface stays (the caller's gate). */}
      <BottomSheet open={stubbornOpen()} testID="stub">
        <Text style={{ fontSize: 16, lineHeight: 24, color: '#000000' }}>Stubborn sheet</Text>
      </BottomSheet>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <BottomSheetDemoApp />
  </BaselineTheme>
))
