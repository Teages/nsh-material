/**
 * Test fixture for tests/components/list/list.test.tsx — mirrors the other
 * component fixtures: the rebuilt List/ListItem across the one/two/three-line
 * layouts, the icon-name slots, trailing text, the expressive selection +
 * disabled treatments, the segmented variant, the interaction machinery and
 * the expand group / long-press selection mode / swipe-to-dismiss rows.
 *
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels are `screenshots/`'s to show, not asserted.
 */

import { mount, Scroll, signal, Text, View } from 'nsh'
import { List, ListExpandGroup, ListItem, SwipeToDismiss } from '../../src/index'
import { BaselineTheme } from './test-theme'

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (see the header —
 * span backgroundColor is a dead mechanism headlessly). AnimatedColor: the
 * text/container leaves are the family's animated slots (a theme override
 * may hand the resolver an AnimatedNode).
 */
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

/** The selection-mode rows (hub list selection modes). */
const PLAN_ITEMS = [
  { id: 'basic', label: 'Basic' },
  { id: 'pro', label: 'Pro' },
  { id: 'team', label: 'Team' },
] as const
const EXTRA_ITEMS = [
  { id: 'cheese', label: 'Extra cheese' },
  { id: 'olives', label: 'Olives' },
] as const

/**
 * The selection models (hub accessibility §Platform-specific labels): a
 * single-select list (rows are radios in a named radiogroup) and a
 * multi-select one (rows are checkboxes in a named group), plus the BASELINE
 * visual set (square rows, corner.large only while selected).
 */
function SelectionDemo() {
  const plan = signal('basic')
  const extras = signal<string[]>(['cheese'])
  const size = signal('m')
  return (
    <View style={{ flexDirection: 'column', rowGap: 8 }}>
      <Text testID="status-plan" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`plan: ${plan()}`}
      </Text>
      <List testID="ls-single" selectionMode="single" accessibilityLabel="Choose a plan">
        <Each of={PLAN_ITEMS} key={item => item.id}>
          {item => (
            <ListItem
              headline={item().label}
              selected={plan() === item().id}
              onPress={() => plan.set(item().id)}
              testID={`ls-single-${item().id}`}
            />
          )}
        </Each>
      </List>
      <Text testID="status-extras" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`extras: ${extras().length}`}
      </Text>
      <List testID="ls-multi" selectionMode="multiple" accessibilityLabel="Choose extras">
        <Each of={EXTRA_ITEMS} key={item => item.id}>
          {item => (
            <ListItem
              headline={item().label}
              selected={extras().includes(item().id)}
              onPress={() => extras.update(all => all.includes(item().id)
                ? all.filter(id => id !== item().id)
                : [...all, item().id])}
              testID={`ls-multi-${item().id}`}
            />
          )}
        </Each>
      </List>
      <Text testID="status-size" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`size: ${size()}`}
      </Text>
      <List testID="ls-baseline" variant="baseline" selectionMode="single" accessibilityLabel="Choose a size">
        <ListItem headline="Small" selected={size() === 's'} onPress={() => size.set('s')} testID="ls-baseline-s" />
        <ListItem headline="Medium" selected={size() === 'm'} onPress={() => size.set('m')} testID="ls-baseline-m" />
      </List>
    </View>
  )
}

/**
 * The multi-action row (hub §Multi-action lists) inside a swiping row: the
 * trailing actions are visible labelled buttons — the alternative the hub's
 * §Swipe rule asks for — while the swipe only carries a hidden archive.
 */
function MultiActionDemo(props: { onPick?: (what: string) => void }) {
  return (
    <View style={{ flexDirection: 'column', rowGap: 8 }}>
      <List testID="ma">
        <SwipeToDismiss
          testID="ma-swipe"
          background={(
            <Text style={{ fontSize: 14, lineHeight: 20 }}>Swipe archive</Text>
          )}
          onDismiss={() => props.onPick?.('swipe-archive')}
        >
          <ListItem
            headline="Quarterly report"
            supporting="Draft · 2 MB"
            onPress={() => props.onPick?.('primary')}
            actions={[
              {
                accessibilityLabel: 'Archive report',
                content: 'download',
                onPress: () => props.onPick?.('archive'),
              },
              {
                accessibilityLabel: 'Delete report',
                content: 'delete',
                onPress: () => props.onPick?.('delete'),
              },
              { accessibilityLabel: 'Share report', content: 'share', disabled: true },
            ]}
            testID="ma-row"
          />
        </SwipeToDismiss>
      </List>
    </View>
  )
}

/** The roving-focus walk: three rows, the middle one disabled. */
function RovingDemo(props: { onPick?: (what: string) => void }) {
  return (
    <List testID="ls-roving">
      <ListItem headline="Roam one" onPress={() => props.onPick?.('roam1')} testID="roam-1" />
      <ListItem headline="Roam two" disabled onPress={() => props.onPick?.('roam2')} testID="roam-2" />
      <ListItem headline="Roam three" onPress={() => props.onPick?.('roam3')} testID="roam-3" />
    </List>
  )
}

function DemoApp() {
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

          {/* Resolver probes — the SELECTED rows (secondary-container fill,
            on-secondary-container content; the state layer stays
            on-surface for selected rows too). */}

          {/* Resolver probes — the DISABLED rows (content on-surface @0.38;
            a selected disabled row paints the translucent on-surface
            container; an unselected one keeps the surface container). */}

          {/* The roving-focus walk (the fixture's first pressable rows). */}
          <RovingDemo onPick={what => picked.set(what)} />

          {/* Selection models + the baseline set. */}
          <SelectionDemo />

          {/* A multi-action row with visible actions inside a swiping row. */}
          <MultiActionDemo onPick={what => picked.set(what)} />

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
