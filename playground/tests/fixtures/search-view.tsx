/**
 * Test fixture for tests/components/search-view/search-view.test.tsx — mirrors
 * playground/fixtures/search-bar.tsx: a screen exercising the rebuilt search view across
 * the full-screen (default) and docked layouts, the divided (baseline) style,
 * the hub's focused-search flow (an entry SearchBar whose focus opens the view),
 * the explicit trailing element replacing the default clear affordance, submit +
 * the focus report, and probes bound to the search-view token nodes.
 *
 * ROOT-HOSTED SURFACES (library.tsx's overlay pattern): the
 * SearchView surfaces mount as SIBLINGS of the Scroll, directly under the app
 * root — the overlays position themselves against the app root/window, not
 * against a flow box (library.tsx "Overlay triggers … outside the Scroll"
 * precedent). The previous build hosted each surface inside a clipped preview
 * Box deep in the Scroll; headlessly, mounting that subtree inside a press-batch
 * signal write exceeded the engine's 2000 ms JS budget and the whole commit was
 * discarded (the caption echoes never flipped; /tmp/r7h-e1..e3 logs: query state
 * and the divided header only shift the margin, the host is the driver). The
 * same press-open mount commits at the root host — the library suite's
 * fx-searchview flows prove it green on the same engine. The in-flow rows keep
 * the captions + triggers; only the surface host moved, so every interactive
 * assertion is unchanged.
 *
 * The view hosts a REAL text input, so the live behavior rows are driven
 * directly (type / submit / press the back affordance, the clear and the scrim)
 * and pinned through caption texts. The COLOR assertions run through resolver
 * probes bound to the component's own token tree
 * (md.comp.search-view.*, useCompTokens): they verify the resolver's values
 * and reactivity, NOT the rendered visuals — container fills, the divider, the
 * scrim and the shapes are pending the CDP runtime verification wave
 *.
 */

import type { AnimatedColor, SearchViewTokenContract } from '@teages/native-shell-material'
import { Button, Icon, List, ListItem, SEARCH_VIEW_TOKENS, SearchBar, SearchView, useCompTokens, withAlpha } from '@teages/native-shell-material'
import { mount, Scroll, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (see the
 * header — span backgroundColor is a dead mechanism headlessly). The probe
 * Text's `color` is an animatable slot, so an AnimatedNode override flows
 * through the probe exactly as through the real views.
 */
function Probe(props: { id: string, color: AnimatedColor }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: props.color }}>{props.id}</Text>
    </View>
  )
}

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
function fullScreenState() {
  return {
    open: signal(false),
    q: signal(''),
    submitted: signal(''),
    focused: signal(false),
    picked: signal('none'),
  }
}
type FullScreenState = ReturnType<typeof fullScreenState>

function dockedState() {
  return {
    open: signal(false),
    q: signal(''),
    picked: signal('none'),
  }
}
type DockedState = ReturnType<typeof dockedState>

function dividedState() {
  return {
    open: signal(false),
    q: signal(''),
  }
}
type DividedState = ReturnType<typeof dividedState>

function pairingState() {
  return {
    open: signal(false),
    barFocused: signal(false),
    q: signal('Ceres'),
  }
}
type PairingState = ReturnType<typeof pairingState>

function trailingState() {
  return {
    open: signal(false),
    actions: signal(0),
  }
}
type TrailingState = ReturnType<typeof trailingState>

/**
 * The default full-screen view: open via the button, type to filter, the
 * results' items press, close via the back affordance or Escape.
 */
function FullScreenControls(props: { s: FullScreenState }) {
  const s = props.s
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <Caption
        id="caption-fs-open"
        text={`fs open:${s.open()
          ? 'yes'
          : 'no'}`}
      />
      <Caption id="caption-fs-query" text={`fs query:${s.q()}`} />
      <Caption id="caption-fs-submitted" text={`fs submitted:${s.submitted()}`} />
      <Caption
        id="caption-fs-focused"
        text={`fs focused:${s.focused()
          ? 'yes'
          : 'no'}`}
      />
      <Caption id="caption-fs-picked" text={`fs picked:${s.picked()}`} />
      <Button
        variant="tonal"
        label="Open full-screen"
        onPress={() => s.open.set(true)}
        testID="fs-open"
      />
    </View>
  )
}

/** The full-screen surface (root-hosted; see the header). */
function FullScreenSurface(props: { s: FullScreenState }) {
  const s = props.s
  return (
    <SearchView
      testID="fs"
      open={s.open()}
      onOpenChange={o => s.open.set(o)}
      query={s.q()}
      onChange={next => s.q.set(next)}
      placeholder="Search planets"
      onSubmit={query => s.submitted.set(query)}
      onFocusChange={f => s.focused.set(f)}
      results={(
        /* Static rows (fixture reduction): each-keyed row mounts
           inside the press-batch were implicated in the headless 2s
           budget aborts; presence + pressability is what the tests
           assert. */
        <List>
          <ListItem
            headline="Mars"
            onPress={() => s.picked.set('Mars')}
            testID="fs-item-mars"
          />
          <ListItem
            headline="Mercury"
            onPress={() => s.picked.set('Mercury')}
            testID="fs-item-mercury"
          />
        </List>
      )}
    />
  )
}

/**
 * The docked layout's in-flow controls: the popup column over the scrim;
 * scrim presses and the back affordance both close.
 */
function DockedControls(props: { s: DockedState }) {
  const s = props.s
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <Caption
        id="caption-dk-open"
        text={`dk open:${s.open()
          ? 'yes'
          : 'no'}`}
      />
      <Caption id="caption-dk-query" text={`dk query:${s.q()}`} />
      <Caption id="caption-dk-picked" text={`dk picked:${s.picked()}`} />
      <Button
        variant="tonal"
        label="Open docked"
        onPress={() => s.open.set(true)}
        testID="dk-open"
      />
    </View>
  )
}

/** The docked surface (root-hosted; see the header). */
function DockedSurface(props: { s: DockedState }) {
  const s = props.s
  return (
    <SearchView
      testID="dk"
      layout="docked"
      open={s.open()}
      onOpenChange={o => s.open.set(o)}
      query={s.q()}
      onChange={next => s.q.set(next)}
      placeholder="Docked planets"
      results={(
        <List>
          <ListItem
            headline="Venus"
            onPress={() => s.picked.set('Venus')}
            testID="dk-item-venus"
          />
        </List>
      )}
    />
  )
}

/**
 * The divided (baseline) style's in-flow controls: flat 72dp header
 * region + divider, live input rows otherwise identical.
 */
function DividedControls(props: { s: DividedState }) {
  const s = props.s
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <Caption
        id="caption-dv-open"
        text={`dv open:${s.open()
          ? 'yes'
          : 'no'}`}
      />
      <Caption id="caption-dv-query" text={`dv query:${s.q()}`} />
      <Button
        variant="tonal"
        label="Open divided"
        onPress={() => s.open.set(true)}
        testID="dv-open"
      />
    </View>
  )
}

/** The divided surface (root-hosted; see the header). */
function DividedSurface(props: { s: DividedState }) {
  const s = props.s
  return (
    <SearchView
      testID="dv"
      variant="divided"
      open={s.open()}
      onOpenChange={o => s.open.set(o)}
      query={s.q()}
      onChange={next => s.q.set(next)}
      placeholder="Divided planets"
    />
  )
}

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
      onChange={next => s.q.set(next)}
      placeholder="Paired search"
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
          <Icon name="star" size={22} color="#49454f" />
        </View>
      )}
    />
  )
}

function SearchViewDemoApp() {
  const tokens = useCompTokens<SearchViewTokenContract>('search-view', SEARCH_VIEW_TOKENS)
  // Per-row state: the in-flow controls and the root-hosted surfaces share
  // one record per mount (see the header's root-host ruling).
  const fs = fullScreenState()
  const dk = dockedState()
  const dv = dividedState()
  const pair = pairingState()
  const tx = trailingState()
  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <Scroll style={{ flex: 1 }}>
        <View style={{ flexDirection: 'column', rowGap: 18, padding: 16 }}>
          {/* Headless screen engine: scroll content ABOVE the content
              origin is clipped (nsh-testing screen.rs shown()) — the
              first row's controls must sit below the scroll origin
              (≥184dp of content above it; fab-menu precedent). */}
          <View style={{ height: 200 }} />

          <FullScreenControls s={fs} />
          <DockedControls s={dk} />
          <DividedControls s={dv} />
          <PairingControls s={pair} />
          <TrailingControls s={tx} />

          {/* Resolver probes — md.comp.search-view's color rows (see the
              header's evidence boundary): every resolved value rides the
              probe text's COLOR. */}
          <Probe id="probe-container" color={tokens.container.color()} />
          <Probe id="probe-background" color={tokens.contained.background.color()} />
          <Probe id="probe-divider" color={tokens.divider.color()} />
          <Probe id="probe-scrim" color={withAlpha(tokens.scrim.color(), tokens.scrim.opacity())} />
          <Probe id="probe-header-input" color={tokens.header.inputText.color()} />
          <Probe id="probe-header-supporting" color={tokens.header.supportingText.color()} />
          <Probe id="probe-header-leading" color={tokens.header.leadingIcon.color()} />
          <Probe id="probe-header-trailing" color={tokens.header.trailingIcon.color()} />
        </View>
      </Scroll>

      {/* The surfaces, root-hosted as SIBLINGS of the Scroll (library.tsx
          "Overlay triggers … outside the Scroll" precedent — the overlays
          position themselves against the app root/window). Closed, a
          surface renders nothing, so at most one absolute face exists;
          the later siblings stack over the Scroll (z-50). */}
      <FullScreenSurface s={fs} />
      <DockedSurface s={dk} />
      <DividedSurface s={dv} />
      <PairingSurface s={pair} />
      <TrailingSurface s={tx} />
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <SearchViewDemoApp />
  </BaselineTheme>
))
