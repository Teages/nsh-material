/**
 * Test fixture for tests/components/search-view/search-view.test.tsx — what a
 * playground cannot hold: the hub's focused-search flow (an entry `SearchBar`
 * whose focus opens the view — two components and the caller's own flow), the
 * caller's `trailing` element (a JSX slot with its own handlers), and the
 * native modal focus scope's background probe. The view's prop combinations —
 * the closed→open mount, the controlled query, the focus pass, the close paths,
 * the result rows and slots, the layouts and the platform branches — are driven
 * through `playgrounds/search/`
 * (`tests/components/search-view/search-view-playground.test.tsx`).
 *
 * ROOT-HOSTED SURFACES (library.tsx's overlay pattern): the SearchView surfaces
 * mount as SIBLINGS of the Scroll, directly under the app root — the overlays
 * position themselves against the app root/window, not against a flow box.
 *
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels are `tools/screenshots/`'s to show, not asserted.
 */

import type { ViewRef } from 'nsh'

import { mount, Scroll, signal, Text, View } from 'nsh'
import { Button, SearchBar, SearchView } from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

const STAR_ICON = testIcon('star')

/** A caption line (exact-match friendly: no trailing spaces). */
function Caption(props: { id: string, text: string }) {
  return (
    <Text testID={props.id} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
      {props.text}
    </Text>
  )
}

/**
 * State shared between a row's in-flow controls (captions + trigger) and
 * its root-hosted surface — one record per mount, created in the app
 * body (the body runs once; the JSX expressions re-read the signals).
 */
function pairingState() {
  return {
    open: signal(false),
    barFocused: signal(false),
    fieldFocused: signal(false),
    q: signal('Ceres'),
  }
}
type PairingState = ReturnType<typeof pairingState>

function trailingState() {
  return {
    open: signal(false),
    actions: signal(0),
    trigger: undefined as ViewRef | undefined,
  }
}
type TrailingState = ReturnType<typeof trailingState>

function dockedState() {
  return {
    open: signal(false),
    trigger: undefined as ViewRef | undefined,
  }
}
type DockedState = ReturnType<typeof dockedState>

/**
 * The divided docked view: its header row (`<id>-bar`) is the field's press target; the caption
 * echoes the field's focus so a press on the row's padding is seen to focus it.
 */
function dividedState() {
  return {
    open: signal(false),
    fieldFocused: signal(false),
    q: signal(''),
    trigger: undefined as ViewRef | undefined,
  }
}
type DividedState = ReturnType<typeof dividedState>

/**
 * The hub's focused-search flow, in-flow part: an entry SearchBar whose
 * focus opens the view ("selecting the entry point opens focused
 * search"); the view's back affordance closes it ("releases focus…
 * returns the search bar to its original state").
 */
function PairingControls(props: { s: PairingState }) {
  const s = props.s
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <Caption
        id="caption-pair-open"
        text={`pair open:${s.open()
          ? 'yes'
          : 'no'}`}
      />
      <Caption
        id="caption-pair-focused"
        text={`pair bar focused:${s.barFocused()
          ? 'yes'
          : 'no'}`}
      />
      <Caption
        id="caption-pair-field"
        text={`pair field:${s.fieldFocused()
          ? 'yes'
          : 'no'}`}
      />
      <View style={{ padding: 8 }}>
        <SearchBar
          testID="pair-bar"
          value={s.q()}
          placeholder="Entry point"
          onFocusChange={(f) => {
            s.barFocused.set(f)
            if (f)
              s.open.set(true)
          }}
        />
      </View>
    </View>
  )
}

/** The paired surface (root-hosted; see the header). */
function PairingSurface(props: { s: PairingState }) {
  const s = props.s
  return (
    <SearchView
      testID="pair"
      open={s.open()}
      onOpenChange={o => s.open.set(o)}
      query={s.q()}
      onChange={({ value }) => s.q.set(value)}
      placeholder="Paired search"
      onFocusChange={f => s.fieldFocused.set(f)}
    />
  )
}

/**
 * The explicit trailing element's in-flow controls: replaces the default
 * clear affordance (no clear button ever mounts) and owns its own press.
 */
function TrailingControls(props: { s: TrailingState }) {
  const s = props.s
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <Caption
        id="caption-tx-open"
        text={`tx open:${s.open()
          ? 'yes'
          : 'no'}`}
      />
      <Caption id="caption-tx-actions" text={`tx actions:${s.actions()}`} />
      <Button
        ref={node => (s.trigger = node)}
        variant="tonal"
        label="Open trailing"
        onPress={() => s.open.set(true)}
        testID="tx-open"
      />
    </View>
  )
}

/** The trailing surface (root-hosted; see the header). */
function TrailingSurface(props: { s: TrailingState }) {
  const s = props.s
  return (
    <SearchView
      testID="tx"
      open={s.open()}
      onOpenChange={o => s.open.set(o)}
      returnFocus={() => s.trigger?.focus()}
      query=""
      placeholder="Voice search"
      trailing={(
        <View
          role="button"
          accessibilityLabel="Filter results"
          onPress={() => s.actions.set(s.actions() + 1)}
          testID="tx-mic"
          style={{
            width: 32,
            height: 32,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <STAR_ICON size={22} color="#49454f" />
        </View>
      )}
    />
  )
}

/** A docked surface row: its trigger and the scrim dismissal path. */
function DockedControls(props: { s: DockedState }) {
  const s = props.s
  return (
    <Button
      ref={node => (s.trigger = node)}
      variant="tonal"
      label="Open docked search"
      onPress={() => s.open.set(true)}
      testID="dk-open"
    />
  )
}

/** The divided docked view's in-flow trigger and focus caption. */
function DividedControls(props: { s: DividedState }) {
  const s = props.s
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <Button
        ref={node => (s.trigger = node)}
        variant="tonal"
        label="Open divided docked search"
        onPress={() => s.open.set(true)}
        testID="dv-open"
      />
      <Caption
        id="caption-dv-field"
        text={`dv field:${s.fieldFocused()
          ? 'yes'
          : 'no'}`}
      />
    </View>
  )
}

function DockedSurface(props: { s: DockedState }) {
  const s = props.s
  return (
    <SearchView
      testID="dk"
      open={s.open()}
      onOpenChange={o => s.open.set(o)}
      returnFocus={() => s.trigger?.focus()}
      layout="docked"
      query=""
      placeholder="Docked search"
    />
  )
}

/** The divided docked surface (root-hosted; see the header): the flat header row over a divider. */
function DividedSurface(props: { s: DividedState }) {
  const s = props.s
  return (
    <SearchView
      testID="dv"
      open={s.open()}
      onOpenChange={o => s.open.set(o)}
      returnFocus={() => s.trigger?.focus()}
      layout="docked"
      variant="divided"
      query={s.q()}
      onChange={({ value }) => s.q.set(value)}
      onFocusChange={f => s.fieldFocused.set(f)}
      placeholder="Divided docked search"
    />
  )
}

function SearchViewDemoApp() {
  // Per-row state: the in-flow controls and the root-hosted surfaces share
  // one record per mount (see the header's root-host ruling).
  const pair = pairingState()
  const tx = trailingState()
  const dk = dockedState()
  const dv = dividedState()
  // The native modal focus scope probe: a background Tab stop that must
  // never gain focus while a surface is open.
  const bgFocused = signal(false)
  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <Scroll style={{ flex: 1 }}>
        <View style={{ flexDirection: 'column', rowGap: 18, padding: 16 }}>
          {/* Headless screen engine: scroll content ABOVE the content
              origin is clipped (nsh-testing screen.rs shown()) — the
              first row's controls must sit below the scroll origin
              (fab-menu precedent). */}
          <View style={{ height: 200 }} />

          <PairingControls s={pair} />
          <TrailingControls s={tx} />
          <DockedControls s={dk} />
          <DividedControls s={dv} />

          {/* The focus-scope probe (a background control outside any modal). */}
          <View
            role="button"
            focusable
            accessibilityLabel="Background probe"
            testID="bg-probe"
            onFocus={() => bgFocused.set(true)}
            onBlur={() => bgFocused.set(false)}
            style={{ padding: 8, backgroundColor: '#eeeeee' }}
          >
            <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
              Background probe
            </Text>
          </View>
          <Caption
            id="caption-bg-focus"
            text={`bg-focus:${bgFocused()
              ? 'yes'
              : 'no'}`}
          />
        </View>
      </Scroll>

      {/* The surfaces, root-hosted as SIBLINGS of the Scroll (library.tsx
          "Overlay triggers … outside the Scroll" precedent — the overlays
          position themselves against the app root/window). Closed, a
          surface renders nothing, so at most one absolute face exists;
          the later siblings stack over the Scroll (z-50). */}
      <PairingSurface s={pair} />
      <TrailingSurface s={tx} />
      <DockedSurface s={dk} />
      <DividedSurface s={dv} />
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <SearchViewDemoApp />
  </BaselineTheme>
))
