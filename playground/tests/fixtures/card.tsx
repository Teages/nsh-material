/**
 * Test fixture for tests/components/card/card.test.tsx — mirrors playground/fixtures/radio.tsx: a
 * screen exercising the rebuilt Card (pressable cards with press counters,
 * static cards, disabled cards) and Divider (full + inset rules), plus the
 * container/outline/state-layer/disabled color rules through the exported
 * card token nodes (card colours + state-layer composites) and the divider
 * token node.
 *
 * EVIDENCE BOUNDARY (same approach as playground/fixtures/radio.tsx): the
 * headless API reads TEXT spans only. The cards' containers, the divider rule
 * and all state layers are View-drawn — no span carries them — so color
 * assertions run through fixture probes bound to the component's own RESOLVERS
 * and verify the RESOLVER's values and reactivity, NOT the rendered visuals
 *. Probes
 * are queried as `id:<probeID> >> text:<probeID>` (a bare top-level Text testID
 * registers no span range — only nested texts do) and carry every resolved value
 * as the probe text's COLOR — the headless engine does not populate span
 * backgroundColor (verified dead mechanism). All sections are
 * in-flow (no upward-opening overlays — no scroll-clip risk).
 */

import type {
  CardVariant,
  CardVariantTokenContract,
  ComponentDefaults,
  DividerTokenContract,
} from '@teages/native-shell-material'
import type { TextStyle } from 'nsh'

import { blend, Card, CARD_TOKEN_NAMES, CARD_TOKENS, Divider, DIVIDER_TOKENS, useCompTokens, withAlpha } from '@teages/native-shell-material'
import { mount, Scroll, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (see the header —
 * span backgroundColor is a dead mechanism headlessly). A null color renders
 * without one, so the span's color reads undefined.
 */
function Probe(props: { id: string, color: TextStyle['color'] | null }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: props.color ?? undefined }}>
        {props.id}
      </Text>
    </View>
  )
}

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
  // The components' own token trees, bound in this fixture body exactly as the
  // components bind them (the probes then read the same resolved values).
  const cardTokens = {
    elevated: useCompTokens<CardVariantTokenContract>(CARD_TOKEN_NAMES.elevated, CARD_TOKENS.elevated as ComponentDefaults<CardVariantTokenContract>),
    filled: useCompTokens<CardVariantTokenContract>(CARD_TOKEN_NAMES.filled, CARD_TOKENS.filled as ComponentDefaults<CardVariantTokenContract>),
    outlined: useCompTokens<CardVariantTokenContract>(CARD_TOKEN_NAMES.outlined, CARD_TOKENS.outlined as ComponentDefaults<CardVariantTokenContract>),
  }
  const dividerTokens = useCompTokens<DividerTokenContract>('divider', DIVIDER_TOKENS)
  const layer = (variant: CardVariant, kind: 'hover' | 'focus') => {
    const t = cardTokens[variant][kind]
    return blend(cardTokens[variant].container.color(), t.stateLayer.color(), t.stateLayer.opacity())
  }
  const disabledContainer = (t: typeof cardTokens.filled) => {
    const row = t.disabled.container
    return row.color() === null
      ? t.container.color()
      : withAlpha(row.color() as string, row.opacity())
  }
  const disabledOutline = (t: typeof cardTokens.filled) => {
    const row = t.disabled.outline
    return row.color() === null
      ? undefined
      : withAlpha(row.color() as string, row.opacity())
  }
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
        <Probe id="probe-filled-container" color={cardTokens.filled.container.color()} />
        <Probe id="probe-elevated-container" color={cardTokens.elevated.container.color()} />
        <Probe id="probe-outlined-container" color={cardTokens.outlined.container.color()} />
        <Probe id="probe-outlined-outline" color={cardTokens.outlined.outline.color() ?? undefined} />
        <Probe id="probe-outlined-focus-outline" color={cardTokens.outlined.focus.outline.color() ?? undefined} />
        <Probe id="probe-filled-hover-layer" color={layer('filled', 'hover')} />
        <Probe id="probe-filled-focus-layer" color={layer('filled', 'focus')} />
        <Probe id="probe-elevated-hover-layer" color={layer('elevated', 'hover')} />
        <Probe id="probe-pressed-base" color={cardTokens.filled.pressed.stateLayer.color()} />
        <Probe id="probe-pressed-ripple" color={withAlpha(cardTokens.filled.pressed.stateLayer.color(), cardTokens.filled.pressed.stateLayer.opacity())} />
        <Probe id="probe-disabled-elevated-container" color={disabledContainer(cardTokens.elevated)} />
        <Probe id="probe-disabled-outlined-outline" color={disabledOutline(cardTokens.outlined)} />
        <Probe id="probe-disabled-outlined-container" color={disabledContainer(cardTokens.outlined)} />
        {/* Filled's exact disabled row: surfaceVariant @0.38 (the
            themeGap RESOLVED 2026-10-30; the whole-card-opacity fallback
            is retired). */}
        <Probe id="probe-disabled-filled-container" color={disabledContainer(cardTokens.filled)} />
        <Probe id="probe-divider-color" color={dividerTokens.color()} />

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
