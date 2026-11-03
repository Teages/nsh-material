/**
 * Test fixture for tests/components/list/list.test.tsx — mirrors the other playground
 * component fixtures: the rebuilt List/ListItem across the one/two/three-line
 * layouts, the icon-name slots, trailing text, the expressive selection +
 * disabled treatments, the segmented variant, the interaction machinery and
 * the expand group / long-press selection mode / swipe-to-dismiss rows.
 *
 * EVIDENCE BOUNDARY (same approach as playground/fixtures/navigation-bar.tsx
 *): the headless API reads TEXT spans only, and the rows' containers,
 * state layers and icons are Views/Canvas — every color assertion therefore runs
 * through resolver probes bound to the component's own `listItemColors`
 * RESOLVER — the fixture binds the `LIST_TOKENS` tree in its body and passes it
 * in, the same required parameter List/ListItem pass. That verifies the
 * resolver's VALUES and REACTIVITY, not that the
 * real nodes visually render those colors. The REAL text spans (headlines,
 * supporting, overline, trailing text) ARE readable — their color/size/weight
 * assertions run on the real components. Probes are queried as `id:<probeID> >>
 * text:<probeID>` (a bare top-level Text testID registers no span range — only
 * nested texts do) and carry every resolved value as the probe text's COLOR —
 * the headless engine does not populate span backgroundColor
 * (verified dead mechanism). Behavior (presses, selection, gating)
 * runs on the REAL components below. The sections sit in ONE outer vertical
 * Scroll (the navigation-drawer/search-view fixture precedent): the headless
 * 390×844 viewport resolves selectors only on screen or inside scrollable
 * content, and the probe wall + three lists exceed the fold. Nothing opens
 * upward, so the scroll-clip fixture rule does not apply.
 */

import type { AnimatedColor, ListTokenContract } from '@teages/native-shell-material'

import { List, LIST_TOKENS, listExpandColors, ListExpandGroup, ListItem, listItemColors, SwipeToDismiss, useCompTokens } from '@teages/native-shell-material'
import { mount, Scroll, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (see the header —
 * span backgroundColor is a dead mechanism headlessly). AnimatedColor: the
 * text/container leaves are the family's animated slots (a theme override
 * may hand the resolver an AnimatedNode).
 */
function Probe(props: { id: string, color: string | AnimatedColor }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: props.color }}>{props.id}</Text>
    </View>
  )
}

/**
 * The long-press selection mode (hub docs/foundations/interaction/
 * selection.md §Entering and exiting selection mode): a long press selects
 * the row AND enters the mode; in the mode a tap toggles rows, and the
 * mode exits through the toolbar action or by unselecting everything.
 */
function ModeDemo() {
  const mode = signal(false)
  const chosen = signal<string[]>([])
  const tapped = signal('none')

  const enterMode = (id: string) => {
    mode.set(true)
    chosen.update(all => (all.includes(id)
      ? all
      : [...all, id]))
  }
  const toggleInMode = (id: string) => {
    chosen.update(all =>
      all.includes(id)
        ? all.filter(other => other !== id)
        : [...all, id],
    )
    // "To exit a selection mode, tap each selected item until they're
    // unselected": an empty selection ends the mode.
    if (chosen().length === 0)
      mode.set(false)
  }
  const exitMode = () => {
    mode.set(false)
    chosen.set([])
  }

  const row = (id: string, headline: string, leading: 'mail' | 'star' | 'phone') => (
    <ListItem
      headline={headline}
      leading={leading}
      selected={mode() && chosen().includes(id)}
      trailing={mode() && chosen().includes(id)
        ? 'check-circle'
        : undefined}
      onPress={() => (mode()
        ? toggleInMode(id)
        : tapped.set(headline))}
      onLongPress={() => enterMode(id)}
      testID={`lp-${id}`}
    />
  )

  return (
    <View style={{ flexDirection: 'column', rowGap: 8 }}>
      <Text testID="status-mode" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`mode: ${mode()
          ? 'on'
          : 'off'} · picked: ${chosen().join(', ') || 'none'} · tapped: ${tapped()}`}
      </Text>
      <If when={mode()}>
        <View role="button" onPress={exitMode} testID="mode-exit" style={{ padding: 8 }}>
          <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            Exit selection
          </Text>
        </View>
      </If>
      <List testID="list-mode">
        {row('mail', 'Mail row', 'mail')}
        {row('star', 'Star row', 'star')}
        {row('phone', 'Phone row', 'phone')}
      </List>
    </View>
  )
}

/**
 * Swipe-to-dismiss rows (androidx SwipeToDismissBox): the background is
 * the caller slot (a plain Delete label here — the styling is the
 * caller's); a leftward fling dismisses, the direction-gated row blocks
 * it and springs back, and the freeze control disables the first row's
 * gesture. The "Read offsets" button drives each row's `offsetRef`
 * reader synchronously and renders the engine's REAL animated values —
 * the final-state displacement evidence (a drag step waits out the
 * settle spring, so between-step reads are always final-state).
 */
function SwipeDemo() {
  const rows = signal([
    { id: 'alpha', dir: 'either' as const },
    { id: 'bravo', dir: 'either' as const },
    { id: 'locked', dir: 'startToEnd' as const },
    { id: 'naked', dir: 'either' as const },
  ])
  const dismissed = signal('none')
  const dismissCount = signal(0)
  const taps = signal<Record<string, number>>({})
  const frozen = signal(false)
  const readback = signal('unread')
  const readers: Record<string, () => Promise<number>> = {}

  const readOffsets = () => {
    readback.set('reading')
    for (const [id, read] of Object.entries(readers)) {
      void Promise.resolve()
        .then(read)
        .then(value => readback.update(all => `${all};${id}=${Math.round(value)}`))
        .catch(() => readback.update(all => `${all};${id}=err`))
    }
  }

  return (
    <View style={{ flexDirection: 'column', rowGap: 8 }}>
      <Text testID="status-swipe" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`dismissed: ${dismissed()} · ${dismissCount()} dismissed · ${rows().length} left`}
      </Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View
          role="button"
          onPress={() => frozen.update(value => !value)}
          testID="sw-freeze"
          style={{ padding: 8 }}
        >
          <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            {frozen()
              ? 'Frozen: alpha'
              : 'Freeze: alpha'}
          </Text>
        </View>
        <View role="button" onPress={readOffsets} testID="sw-read" style={{ padding: 8 }}>
          <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Read offsets</Text>
        </View>
      </View>
      <List variant="segmented" testID="list-swipe">
        <Each of={rows()} key={row => row.id}>
          {row => (
            <View style={{ flexDirection: 'column', rowGap: 2 }}>
              <SwipeToDismiss
                testID={`sw-${row().id}`}
                direction={row().dir}
                disabled={row().id === 'alpha' && frozen()}
                offsetRef={(read) => {
                  readers[row().id] = read
                }}
                background={(
                  <Text testID={`sw-bg-${row().id}`} style={{ fontSize: 14, lineHeight: 20 }}>
                    Delete
                  </Text>
                )}
                onDismiss={(direction) => {
                  dismissed.set(`${row().id} ${direction}`)
                  dismissCount.update(n => n + 1)
                  delete readers[row().id]
                  rows.update(all => all.filter(other => other.id !== row().id))
                }}
              >
                <ListItem
                  headline={`Swipe ${row().id}`}
                  onPress={
                    row().id === 'naked'
                      ? undefined
                      : () => taps.update(all => ({ ...all, [row().id]: (all[row().id] ?? 0) + 1 }))
                  }
                  testID={`sw-row-${row().id}`}
                />
              </SwipeToDismiss>
              <Text
                testID={`sw-taps-${row().id}`}
                style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}
              >
                {`taps(${row().id}): ${taps()[row().id] ?? 0}`}
              </Text>
            </View>
          )}
        </Each>
      </List>
      <Text testID="status-swipe-read" style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}>
        {`read: ${readback()}`}
      </Text>
    </View>
  )
}

/**
 * The expand group (md.comp.list.expand): controlled here so the caption
 * tracks it; child presses report through the shared `picked`. The state
 * lives in THIS component's body — the ModeDemo/SwipeDemo precedent
 * (component-scoped signals stay live across the whole test).
 */
function ExpandDemo(props: { onPick?: (what: string) => void }) {
  const open = signal(false)

  return (
    <View style={{ flexDirection: 'column', rowGap: 8 }}>
      <Text testID="status-expand" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`expand: ${open()
          ? 'open'
          : 'closed'}`}
      </Text>
      <ListExpandGroup
        headline="Downloads"
        leading="download"
        expanded={open()}
        onExpandedChange={next => open.set(next)}
        testID="lx"
      >
        <ListItem headline="Documents" onPress={() => props.onPick?.('docs')} testID="lx-docs" />
        <ListItem headline="Movies" onPress={() => props.onPick?.('movies')} testID="lx-movies" />
      </ListExpandGroup>
    </View>
  )
}

function DemoApp() {
  // The component token tree the probes resolve through: bound here in the
  // body (a context read belongs in a component body) and passed to the
  // exported resolvers — exactly what List/ListItem/ListExpandGroup do.
  const tokens = useCompTokens<ListTokenContract>('list', LIST_TOKENS)
  const itemColors = (state: { selected?: boolean, disabled?: boolean }) =>
    listItemColors(state, tokens)
  const expandColors = (state: { expanded?: boolean }) => listExpandColors(state, tokens)
  const picked = signal('none')
  const sel = signal('b')

  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <Scroll style={{ flex: 1 }}>
        <View style={{ flexDirection: 'column', padding: 16, rowGap: 8 }}>
          {/* Behavior captions (press a row → the captions track it) */}
          <Text testID="status-picked" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            {`picked: ${picked()}`}
          </Text>
          <Text testID="status-sel" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            {`sel: ${sel()}`}
          </Text>

          {/* Resolver probes — the ENABLED unselected rows (see the header's
            evidence boundary): the hub's enabled color rows. */}
          <Probe id="probe-container" color={itemColors({ selected: false }).container} />
          <Probe id="probe-headline" color={itemColors({ selected: false }).headline} />
          <Probe id="probe-supporting" color={itemColors({ selected: false }).supporting} />
          <Probe id="probe-overline" color={itemColors({ selected: false }).overline} />
          <Probe id="probe-leading-icon" color={itemColors({ selected: false }).leadingIcon} />
          <Probe id="probe-trailing-icon" color={itemColors({ selected: false }).trailingIcon} />
          <Probe id="probe-trailing-text" color={itemColors({ selected: false }).trailingText} />
          <Probe id="probe-state-layer" color={itemColors({ selected: false }).stateLayer} />
          <Probe id="probe-ripple" color={itemColors({ selected: false }).ripple} />
          <Probe id="probe-hover" color={itemColors({ selected: false }).hoverBackground} />
          <Probe id="probe-focus" color={itemColors({ selected: false }).focusBackground} />

          {/* Resolver probes — the SELECTED rows (secondary-container fill,
            on-secondary-container content; the state layer stays
            on-surface for selected rows too). */}
          <Probe id="probe-sel-container" color={itemColors({ selected: true }).container} />
          <Probe id="probe-sel-headline" color={itemColors({ selected: true }).headline} />
          <Probe id="probe-sel-supporting" color={itemColors({ selected: true }).supporting} />
          <Probe id="probe-sel-leading-icon" color={itemColors({ selected: true }).leadingIcon} />
          <Probe id="probe-sel-trailing-icon" color={itemColors({ selected: true }).trailingIcon} />
          <Probe id="probe-sel-ripple" color={itemColors({ selected: true }).ripple} />
          <Probe id="probe-sel-hover" color={itemColors({ selected: true }).hoverBackground} />
          <Probe id="probe-sel-focus" color={itemColors({ selected: true }).focusBackground} />

          {/* Resolver probes — the DISABLED rows (content on-surface @0.38;
            a selected disabled row paints the translucent on-surface
            container; an unselected one keeps the surface container). */}
          <Probe
            id="probe-dis-headline"
            color={itemColors({ selected: false, disabled: true }).headline}
          />
          <Probe
            id="probe-dis-container"
            color={itemColors({ selected: false, disabled: true }).container}
          />
          <Probe
            id="probe-dis-sel-container"
            color={itemColors({ selected: true, disabled: true }).container}
          />
          <Probe
            id="probe-dis-sel-headline"
            color={itemColors({ selected: true, disabled: true }).headline}
          />

          {/* The REAL rows — one/two/three-line layouts, icon-name slots,
            trailing text, selection following presses. */}
          <List testID="list">
            <ListItem
              headline="Alpha"
              leading="star"
              onPress={() => {
                picked.set('alpha')
                sel.set('a')
              }}
              selected={sel() === 'a'}
              testID="li-a"
            />
            <ListItem
              headline="Bravo"
              supporting="Two-line supporting"
              leading="mail"
              trailingText="9:41"
              onPress={() => {
                picked.set('bravo')
                sel.set('b')
              }}
              selected={sel() === 'b'}
              testID="li-b"
            />
            <ListItem
              headline="Charlie"
              overline="Over"
              supporting="Three-line supporting"
              trailing="more-vert"
              onPress={() => picked.set('charlie')}
              testID="li-c"
            />
          </List>

          {/* Disabled treatment + the ENABLED positive control (checkbox
            false-pass precedent: an enabled row of the same list reports
            before any disabled assertion). */}
          <List testID="list2">
            <ListItem headline="Live" onPress={() => picked.set('live')} testID="li-live" />
            <ListItem
              headline="Frozen"
              supporting="Disabled row"
              onPress={() => picked.set('frozen')}
              disabled
              testID="li-frozen"
            />
            <ListItem
              headline="Kept"
              selected
              disabled
              onPress={() => picked.set('kept')}
              testID="li-kept"
            />
          </List>

          {/* The segmented variant + non-pressable rows (no ripple, no
            state layers — the androidx standard ListItem contract). */}
          <List variant="segmented" testID="list3">
            <ListItem headline="Segment A" testID="seg-a" />
            <ListItem headline="Segment B" trailingText="ALT" testID="seg-b" />
          </List>

          {/* ── Additive sections (the expand group, the long-press mode and
            swipe-to-dismiss; same evidence boundary — behavior runs on the
            REAL components, the expand chip colors through the resolver
            probes). */}

          {/* Resolver probes — the md.comp.list.expand chip (collapsed /
            expanded containers, icon, the group container). */}
          <Probe
            id="probe-exp-chip-collapsed"
            color={expandColors({ expanded: false }).chipContainer}
          />
          <Probe id="probe-exp-chip-icon" color={expandColors({ expanded: false }).chipIcon} />
          <Probe id="probe-exp-item" color={expandColors({ expanded: false }).itemContainer} />
          <Probe
            id="probe-exp-chip-expanded"
            color={expandColors({ expanded: true }).chipContainer}
          />

          {/* The expand group, the long-press selection mode, the
            swipe-to-dismiss rows. */}
          <ExpandDemo onPick={what => picked.set(what)} />
          <ModeDemo />
          <SwipeDemo />
        </View>
      </Scroll>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <DemoApp />
  </BaselineTheme>
))
