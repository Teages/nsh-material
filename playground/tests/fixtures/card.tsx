/**
 * Test fixture for tests/components/card/card.test.tsx — mirrors playground/fixtures/radio.tsx: a
 * screen exercising the rebuilt Card (pressable cards with press counters,
 * static cards, disabled cards) and Divider (full + inset rules), plus the
 * container/outline/state-layer/disabled color rules through the exported
 * card token nodes (card colours + state-layer composites) and the divider
 * token node.
 *
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels stay with `tools/catalog-visual.mts`.
 */

import type {
  CardVariant,
} from '@teages/native-shell-material'

import { Card, Divider } from '@teages/native-shell-material'
import { mount, Scroll, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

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
