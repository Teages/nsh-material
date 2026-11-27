/**
 * Test fixture for tests/components/card/card.test.tsx — mirrors tests/fixtures/radio.tsx: a
 * screen exercising the rebuilt Card (pressable cards with press counters,
 * static cards, disabled cards) and Divider (full + inset rules).
 *
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels are `screenshots/`'s to show, not asserted.
 */

import type {
  CardVariant,
} from '../../src/index'

import { mount, Scroll, signal, Text, View } from 'nsh'
import { Card, Divider } from '../../src/index'
import { BaselineTheme } from './test-theme'

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (see the header —
 * span backgroundColor is a dead mechanism headlessly). A null color renders
 * without one, so the span's color reads undefined.
 */
/**
 * A pressable card with a press COUNTER — the enabled-reports-first
 * evidence (the counter must move on every real press).
 */
function PressCard(props: { id: string, variant: CardVariant, disabled?: boolean }) {
  const presses = signal(0)
  return (
    <View style={{ flexDirection: 'column', rowGap: 4 }}>
      <Card
        variant={props.variant}
        disabled={props.disabled}
        onPress={() => presses.update(n => n + 1)}
        testID={`card-${props.id}`}
      >
        <Text style={{ fontSize: 14, lineHeight: 20, color: '#1d1b20' }}>
          {`${props.id} card`}
        </Text>
      </Card>
      <Text testID={`presses-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`${props.id} presses: ${presses()}`}
      </Text>
    </View>
  )
}

/**
 * The single-pointer alternative's channels (cards/accessibility.md
 * §Dragging and dismissing): a long press that must NOT fire the primary
 * press, and the caller's custom accessibility actions (no headless query
 * channel — see the spec).
 */
function LongPressCard(props: { id: string, disabled?: boolean }) {
  const presses = signal(0)
  const longs = signal(0)
  const actions = signal(0)
  return (
    <View style={{ flexDirection: 'column', rowGap: 4 }}>
      <Card
        disabled={props.disabled}
        onPress={() => presses.update(n => n + 1)}
        onLongPress={() => longs.update(n => n + 1)}
        // The caller's own move/delete-style alternatives, reachable from
        // assistive tech without any drag.
        actions={[
          {
            name: 'moveUp',
            label: 'Move up',
            onPress: () => actions.update(n => n + 100),
          },
          {
            name: 'moveDown',
            label: 'Move down',
            onPress: () => actions.update(n => n + 200),
          },
        ]}
        testID={`card-long-${props.id}`}
      >
        <Text style={{ fontSize: 14, lineHeight: 20, color: '#1d1b20' }}>
          {`${props.id} long-press card`}
        </Text>
      </Card>
      <Text testID={`long-presses-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`${props.id} presses: ${presses()} longs: ${longs()} actions: ${actions()}`}
      </Text>
    </View>
  )
}

/** A static (non-actionable) card — no onPress, no role, no ripple. */
function StaticCard(props: { id: string, variant: CardVariant }) {
  return (
    <Card variant={props.variant} testID={`card-static-${props.variant}`}>
      <Text style={{ fontSize: 14, lineHeight: 20, color: '#1d1b20' }}>
        {`static ${props.id}`}
      </Text>
    </Card>
  )
}

function CardDemoApp() {
  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 14, padding: 16 }}>
        {/* Pressable cards: every variant wired to its own counter
            (enabled-reports-first), then a disabled one whose counter
            must stay at zero. */}
        <PressCard id="elevated" variant="elevated" />
        <PressCard id="filled" variant="filled" />
        <PressCard id="outlined" variant="outlined" />
        <PressCard id="disabled" variant="elevated" disabled />

        {/* The single-pointer alternative's channels: an enabled and a
            disabled long-press card (the long press must not fire onPress). */}
        <LongPressCard id="on" />
        <LongPressCard id="off" disabled />

        {/* Static cards: presses must reject (non-actionable cards
            don't ripple). */}
        <StaticCard id="filled" variant="filled" />
        <StaticCard id="outlined" variant="outlined" />

        {/* Resolver probes — the containers/outlines/state layers
            (see the header's evidence boundary): every resolved value
            rides the probe text's COLOR. */}
        {/* Filled's exact disabled row: surfaceVariant @0.38 (the
            themeGap RESOLVED 2026-10-30; the whole-card-opacity fallback
            is retired). */}

        {/* Dividers: full width, then the three inset modes (the
            margins themselves are pinned through the pure
            dividerInsetMargins() helper in the tests). */}
        <Divider testID="divider-full" />
        <Divider inset="start" testID="divider-start" />
        <Divider inset="end" testID="divider-end" />
        <Divider inset="both" testID="divider-both" />
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <CardDemoApp />
  </BaselineTheme>
))
