/**
 * Test fixture for tests/components/list/list.test.tsx — the screens the lists
 * PLAYGROUND cannot hold: the roving keyboard walk (it needs the first Tab
 * stop), the caller-owned long-press selection mode, and the swipe rows the
 * caller drives (a non-pressable row, the `offsetRef` reader, the freeze
 * toggle). The prop combinations themselves are
 * `tests/components/list/list-playground.test.tsx`'s.
 *
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels are `tools/screenshots/`'s to show, not asserted.
 */

import { mount, Scroll, signal, Text, View } from 'nsh'
import { List, ListItem, SwipeToDismiss } from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

const MAIL_ICON = testIcon('mail')
const STAR_ICON = testIcon('star')
const PHONE_ICON = testIcon('phone')
const CHECK_CIRCLE_ICON = testIcon('check-circle')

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

  const row = (id: string, headline: string, leading: ReturnType<typeof testIcon>) => (
    <ListItem
      headline={headline}
      leading={leading}
      selected={mode() && chosen().includes(id)}
      trailing={mode() && chosen().includes(id)
        ? CHECK_CIRCLE_ICON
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
        {row('mail', 'Mail row', MAIL_ICON)}
        {row('star', 'Star row', STAR_ICON)}
        {row('phone', 'Phone row', PHONE_ICON)}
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
 * The NAMED selection containers (hub accessibility §Platform-specific labels:
 * the container label "describes the type of selection"). The accessibility
 * label is an accessibility-only prop, so no playground knob carries it; the
 * rows' roles and presses are the playground's.
 */
function SelectionDemo() {
  return (
    <View style={{ flexDirection: 'column', rowGap: 8 }}>
      <List testID="ls-single" selectionMode="single" accessibilityLabel="Choose a plan">
        <ListItem headline="Basic" selected />
      </List>
      <List testID="ls-multi" selectionMode="multiple" accessibilityLabel="Choose extras">
        <ListItem headline="Extra cheese" selected />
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

  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <Scroll style={{ flex: 1 }}>
        <View style={{ flexDirection: 'column', padding: 16, rowGap: 8 }}>
          {/* The press caption the keyboard walk reads. */}
          <Text testID="status-picked" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            {`picked: ${picked()}`}
          </Text>

          {/* The roving-focus walk (the fixture's FIRST pressable group, so the
              keyboard suite's first Tab lands in it). */}
          <RovingDemo onPick={what => picked.set(what)} />

          {/* The named selection containers (roles and presses: the playground). */}
          <SelectionDemo />

          {/* The caller-owned long-press selection mode. */}
          <ModeDemo />

          {/* The caller-driven swipe rows. */}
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
