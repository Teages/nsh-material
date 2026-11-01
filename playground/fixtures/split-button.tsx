/**
 * Test fixture for tests/components/split-button/split-button.test.tsx — mirrors
 * playground/button.tsx: a screen exercising the rebuilt SplitButton across the
 * hub's four color configurations, five sizes, the menu behavior, the
 * leading-icon contract and the disabled state.
 *
 * EVIDENCE BOUNDARY (coordinator ruling; playground/icon-button.tsx precedent):
 * the headless API reads TEXT spans only. Color assertions run two ways — (a)
 * the action label span, which IS the real component's Text carrying the
 * resolved content color (queried on the real segment testIDs, e.g.
 * `id:sb-filled-action >> text:Save`), and (b) resolver probes bound to the
 * component's own `splitButtonColors` over the component TOKEN TREE this page
 * binds (`useCompTokens<ButtonTokenContract>("button", BUTTON_TOKENS)`, the
 * same
 * md.comp.button.* tree the component's color resolver reads one-way) — (b) verifies the
 * RESOLVER's values and reactivity, NOT that the real segment nodes visually
 * render those container/divider/outline colors. Probes are queried as `id:<probeID> >>
 * text:<probeID>` (a bare top-level Text testID registers no span range — only
 * nested texts do) and carry every resolved value as the probe text's COLOR —
 * the headless engine does not populate span backgroundColor
 * (coordinator-verified dead mechanism). A null resolver row (outlined
 * container) is not observable as a color either, so it is asserted through a
 * marker caption bound to the same resolver call.
 */

import { Scroll, mount, signal, Text, View } from "nsh";

import type { AnimatedColor } from "../../src";
import {
  BUTTON_TOKENS,
  useCompTokens,
  useMaterialTheme,
  SplitButton,
  splitButtonColors,
  type ButtonTokenContract,
  type SplitButtonSize,
  type SplitButtonVariant,
} from "../../src";

/** The attached menu's entries (IconNames used by the legacy fixture). */
const ITEMS = [
  { id: "draft", label: "Save as draft", icon: "edit" as const },
  { id: "offline", label: "Save offline", icon: "download" as const },
  { id: "scheduled", label: "Schedule save", icon: "event" as const },
];

/** A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (see the
 * header — span backgroundColor is a dead mechanism headlessly). */
function Probe(props: { id: string; color: string | AnimatedColor | null }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: props.color ?? undefined }}>
        {props.id}
      </Text>
    </View>
  );
}

/** One split button with its own action counter and menu-pick echo
 * (captions are prefixed with the id so assertions cannot cross rows). */
function Row(props: {
  id: string;
  label: string;
  variant?: SplitButtonVariant;
  size?: SplitButtonSize;
  disabled?: boolean;
}) {
  const count = signal(0);
  const pick = signal("none");
  return (
    <View style={{ flexDirection: "row", columnGap: 8, alignItems: "center" }}>
      <SplitButton
        label={props.label}
        variant={props.variant}
        size={props.size}
        disabled={props.disabled}
        items={ITEMS}
        testID={`sb-${props.id}`}
        onAction={() => count.update((c) => c + 1)}
        onChange={(id) => pick.set(id)}
      />
      <Text testID={`c-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
        {`${props.id}:${count()}`}
      </Text>
      <Text testID={`pick-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
        {`Pick: ${pick()}`}
      </Text>
    </View>
  );
}

function SplitButtonDemoApp() {
  const taps = signal(0);
  // The component token tree the probes resolve through (the component binds
  // the same tree in its own body — md.comp.split-button.*).
  // The hub's split-button Color section reuses md.comp.button.<variant>.* —
  // the resolver reads that tree one-way (no split-button color table).
  const tokens = useCompTokens<ButtonTokenContract>("button", BUTTON_TOKENS);
  const md = useMaterialTheme();
  const c = (variant: SplitButtonVariant, state: { disabled?: boolean } = {}) =>
    splitButtonColors(variant, state, tokens, md);

  return (
    <Scroll style={{ flex: 1, backgroundColor: "#ffffff" }}>
      <View style={{ flexDirection: "column", rowGap: 14, padding: 16 }}>
        {/* The hub's four color configurations (action presses + picks) */}
        <Row id="filled" label="Save" variant="filled" />
        <Row id="tonal" label="Share" variant="tonal" />
        <Row id="elevated" label="Create" variant="elevated" />
        <Row id="outlined" label="Open" variant="outlined" />

        {/* Sizes (labels double as spanStyle probes of the per-size
            typescale) */}
        <Row id="size-xs" label="SXS" variant="filled" size="xs" />
        <Row id="size-sm" label="SSM" variant="filled" size="sm" />
        <Row id="size-md" label="SMD" variant="filled" size="md" />
        <Row id="size-lg" label="SLG" variant="filled" size="lg" />
        <Row id="size-xl" label="SXL" variant="filled" size="xl" />

        {/* Leading-icon contract: a name (the component sizes + colors it) */}
        <View style={{ flexDirection: "row", columnGap: 8, alignItems: "center" }}>
          <SplitButton
            label="With icon"
            icon="add"
            items={ITEMS}
            testID="sb-icon"
            onAction={() => taps.update((n) => n + 1)}
          />
          <Text testID="c-icon" style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
            {taps()}
          </Text>
        </View>

        {/* Disabled: presses must be gated on both segments */}
        <Row id="disabled" label="Disabled" variant="filled" disabled />

        {/* Resolver probes — enabled rows (see the header's evidence
            boundary): every resolved value rides the probe text's COLOR. */}
        <Probe id="probe-filled-container" color={c("filled").container} />
        <Probe id="probe-tonal-container" color={c("tonal").container} />
        <Probe id="probe-elevated-container" color={c("elevated").container} />
        <Probe id="probe-filled-content" color={c("filled").content} />
        <Probe id="probe-tonal-content" color={c("tonal").content} />
        <Probe id="probe-elevated-content" color={c("elevated").content} />
        <Probe id="probe-outlined-content" color={c("outlined").content} />
        <Probe id="probe-filled-divider" color={c("filled").divider} />
        <Probe id="probe-tonal-divider" color={c("tonal").divider} />
        <Probe id="probe-elevated-divider" color={c("elevated").divider} />
        <Probe id="probe-outlined-divider" color={c("outlined").divider} />
        <Probe id="probe-outlined-outline" color={c("outlined").outline} />
        {/* The outlined variant's container row is NULL (no container
            token): a null color is not headlessly observable, so the same
            resolver call drives this marker caption instead. */}
        <Text testID="probe-outlined-container-marker" style={{ fontSize: 12, lineHeight: 16, color: "#000000" }}>
          {c("outlined").container === null ? "outlined container: null": "outlined container: set"}
        </Text>

        {/* Resolver probes — disabled rows (the disabled token set) */}
        <Probe
          id="probe-filled-disabled-container"
          color={c("filled", { disabled: true }).container}
        />
        <Probe id="probe-filled-disabled-content" color={c("filled", { disabled: true }).content} />
        <Probe
          id="probe-filled-disabled-divider"
          color={c("filled", { disabled: true }).divider}
        />
        <Probe
          id="probe-outlined-disabled-outline"
          color={c("outlined", { disabled: true }).outline}
        />
      </View>
    </Scroll>
  );
}

mount(SplitButtonDemoApp);
