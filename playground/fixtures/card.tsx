/**
 * Test fixture for src/card.test.tsx — mirrors playground/radio.tsx: a
 * screen exercising the rebuilt Card (pressable cards with press counters,
 * static cards, disabled cards) and Divider (full + inset rules), plus the
 * container/outline/state-layer/disabled color rules through the exported
 * card token nodes (card colours + state-layer composites) and the divider
 * token node.
 *
 * EVIDENCE BOUNDARY (coordinator ruling; playground/radio.tsx precedent): the
 * headless API reads TEXT spans only. The cards' containers, the divider rule
 * and all state layers are View-drawn — no span carries them — so color
 * assertions run through fixture probes bound to the component's own RESOLVERS
 * and verify the RESOLVER's values and reactivity, NOT the rendered visuals
 * (pending the showcase / CDP runtime verification wave, docs/tokens.md). Probes
 * are queried as `id:<probeID> >> text:<probeID>` (a bare top-level Text testID
 * registers no span range — only nested texts do) and carry every resolved value
 * as the probe text's COLOR — the headless engine does not populate span
 * backgroundColor (coordinator-verified dead mechanism). All sections are
 * in-flow (no upward-opening overlays — no scroll-clip risk).
 */

import { Scroll, Text, View, mount, signal } from "nsh";
import type { TextStyle } from "nsh";

import {
  Card,
  type CardVariant,
  CARD_TOKENS,
  useCompTokens,
  Divider,
  DIVIDER_TOKENS,
  blend,
  withAlpha,
  STATE_LAYER_OPACITY,
} from "../../src";
import type { CardTokenContract, DividerTokenContract } from "../../src";

/** A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (see the header —
 * span backgroundColor is a dead mechanism headlessly). A null color renders
 * without one, so the span's color reads undefined. */
function Probe(props: { id: string; color: TextStyle["color"] | null }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: props.color ?? undefined }}>
        {props.id}
      </Text>
    </View>
  );
}

/** A pressable card with a press COUNTER — the enabled-reports-first
 * evidence (the counter must move on every real press). */
function PressCard(props: { id: string; variant: CardVariant; disabled?: boolean }) {
  const presses = signal(0);
  return (
    <View style={{ flexDirection: "column", rowGap: 4 }}>
      <Card
        variant={props.variant}
        disabled={props.disabled}
        onPress={() => presses.update((n) => n + 1)}
        testID={`card-${props.id}`}
      >
        <Text style={{ fontSize: 14, lineHeight: 20, color: "#1d1b20" }}>
          {`${props.id} card`}
        </Text>
      </Card>
      <Text testID={`presses-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
        {`${props.id} presses: ${presses()}`}
      </Text>
    </View>
  );
}

/** A static (non-actionable) card — no onPress, no role, no ripple. */
function StaticCard(props: { id: string; variant: CardVariant }) {
  return (
    <Card variant={props.variant} testID={`card-static-${props.variant}`}>
      <Text style={{ fontSize: 14, lineHeight: 20, color: "#1d1b20" }}>
        {`static ${props.id}`}
      </Text>
    </Card>
  );
}

function CardDemoApp() {
  // The components' own token trees, bound in this fixture body exactly as the
  // components bind them (the probes then read the same resolved values).
  const cardTokens = useCompTokens<CardTokenContract>("card", CARD_TOKENS);
  const dividerTokens = useCompTokens<DividerTokenContract>("divider", DIVIDER_TOKENS);
  const layer = (variant: CardVariant, alpha: number) =>
    blend(cardTokens[variant].container(), cardTokens[variant].stateLayer(), alpha);
  return (
    <Scroll style={{ flex: 1, backgroundColor: "#ffffff" }}>
      <View style={{ flexDirection: "column", rowGap: 14, padding: 16 }}>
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
        <Probe id="probe-filled-container" color={cardTokens.filled.container()} />
        <Probe id="probe-elevated-container" color={cardTokens.elevated.container()} />
        <Probe id="probe-outlined-container" color={cardTokens.outlined.container()} />
        <Probe id="probe-outlined-outline" color={cardTokens.outlined.outline()} />
        <Probe id="probe-outlined-focus-outline" color={cardTokens.outlined.focusOutline()} />
        <Probe id="probe-filled-hover-layer" color={layer("filled", STATE_LAYER_OPACITY.hover)} />
        <Probe id="probe-filled-focus-layer" color={layer("filled", STATE_LAYER_OPACITY.focus)} />
        <Probe id="probe-elevated-hover-layer" color={layer("elevated", STATE_LAYER_OPACITY.hover)} />
        <Probe id="probe-pressed-base" color={cardTokens.filled.stateLayer()} />
        <Probe id="probe-pressed-ripple" color={withAlpha(cardTokens.filled.stateLayer(), STATE_LAYER_OPACITY.pressed)} />
        <Probe id="probe-disabled-elevated-container" color={cardTokens.elevated.disabled.container()} />
        <Probe id="probe-disabled-outlined-outline" color={cardTokens.outlined.disabled.outline()} />
        <Probe id="probe-disabled-outlined-container" color={cardTokens.outlined.disabled.container() ?? cardTokens.outlined.container()} />
        {/* Filled's exact disabled row: surfaceVariant @0.38 (the
            themeGap RESOLVED 2026-10-30; the whole-card-opacity fallback
            is retired). */}
        <Probe id="probe-disabled-filled-container" color={cardTokens.filled.disabled.container()} />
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
  );
}

mount(CardDemoApp);
