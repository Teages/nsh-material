/**
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels are `screenshots/`'s to show, not asserted.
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
 * The family-owned `resultItems` demo (`si`) exercises the one-Tab-stop
 * result rows and the arrow walk; the divided surface records the initial
 * field focus; a background probe checks the native modal focus scope.
 *
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels are `screenshots/`'s to show, not asserted.
 */

import { mount, Scroll, signal, Text, View } from 'nsh'
import { Button, Icon, List, ListItem, SearchBar, SearchView } from '../../src/index'
import { BaselineTheme } from './test-theme'

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (see the
 * header — span backgroundColor is a dead mechanism headlessly). The probe
 * Text's `color` is an animatable slot, so an AnimatedNode override flows
 * through the probe exactly as through the real views.
 */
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
    fieldFocused: signal(false),
  }
}
type DividedState = ReturnType<typeof dividedState>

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
  }
}
type TrailingState = ReturnType<typeof trailingState>

function resultItemsState() {
  return {
    open: signal(false),
    q: signal(''),
    picked: signal('none'),
  }
}
type ResultItemsState = ReturnType<typeof resultItemsState>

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
      onChange={({ value }) => s.q.set(value)}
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
      onChange={({ value }) => s.q.set(value)}
      placeholder="Docked planets"
      // Autosuggest: the results appear once the user types. An always-on
      // list would cover the scrim's center with a pressable row before any
      // query, which is not the docked search flow (and hid the backdrop).
      results={s.q() === ''
        ? undefined
        : (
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
      <Caption
        id="caption-dv-field"
        text={`dv field:${s.fieldFocused()
          ? 'yes'
          : 'no'}`}
      />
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
      onChange={({ value }) => s.q.set(value)}
      placeholder="Divided planets"
      onFocusChange={f => s.fieldFocused.set(f)}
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

/** The family-owned result rows' in-flow controls. */
function ResultItemsControls(props: { s: ResultItemsState }) {
  const s = props.s
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <Caption
        id="caption-si-open"
        text={`si open:${s.open()
          ? 'yes'
          : 'no'}`}
      />
      <Caption
        id="caption-si-picked"
        text={`si picked:${s.picked()}`}
      />
      <Button
        variant="tonal"
        label="Open result items"
        onPress={() => s.open.set(true)}
        testID="si-open"
      />
    </View>
  )
}

/** The `resultItems` surface: family-rendered rows, one Tab stop, arrows. */
function ResultItemsSurface(props: { s: ResultItemsState }) {
  const s = props.s
  return (
    <SearchView
      testID="si"
      open={s.open()}
      onOpenChange={o => s.open.set(o)}
      query={s.q()}
      onChange={({ value }) => s.q.set(value)}
      placeholder="Search result items"
      resultItems={[
        {
          id: 'mars',
          label: 'Mars',
          onPress: () => s.picked.set('Mars'),
        },
        {
          id: 'mercury',
          label: 'Mercury',
          onPress: () => s.picked.set('Mercury'),
        },
        {
          id: 'venus',
          label: 'Venus',
          onPress: () => s.picked.set('Venus'),
        },
      ]}
    />
  )
}

function SearchViewDemoApp() {
  // Per-row state: the in-flow controls and the root-hosted surfaces share
  // one record per mount (see the header's root-host ruling).
  const fs = fullScreenState()
  const dk = dockedState()
  const dv = dividedState()
  const pair = pairingState()
  const tx = trailingState()
  const si = resultItemsState()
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
              (≥184dp of content above it; fab-menu precedent). */}
          <View style={{ height: 200 }} />

          <FullScreenControls s={fs} />
          <DockedControls s={dk} />
          <DividedControls s={dv} />
          <PairingControls s={pair} />
          <TrailingControls s={tx} />
          <ResultItemsControls s={si} />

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

          {/* Resolver probes — md.comp.search-view's color rows (see the
              header's evidence boundary): every resolved value rides the
              probe text's COLOR. */}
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
      <ResultItemsSurface s={si} />
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <SearchViewDemoApp />
  </BaselineTheme>
))
