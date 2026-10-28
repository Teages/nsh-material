/**
 * Test fixture for src/md3/switch.test.tsx — mirrors fab-menu.demo.tsx
 * (at the repo root so the bundler applies the app's nsh.json theme when
 * tests open it): a screen exercising the rebuilt Switch across the
 * checked/unchecked/disabled states, the icons configuration, the toggle
 * gating and the exported switchColors resolver.
 *
 * EVIDENCE BOUNDARY (coordinator ruling; fab-menu.demo.tsx precedent):
 * the headless API reads TEXT spans only and the switch renders none
 * (its glyphs are Canvas icons) — color assertions run through resolver
 * probes bound to the component's own `switchColors`, which verify the
 * RESOLVER's values and reactivity, NOT that the real nodes visually
 * render those colors (pending the showcase / CDP runtime verification
 * wave, docs/tokens.md). Probes are queried as
 * `id:<probeID> >> text:<probeID>` (a bare top-level Text testID
 * registers no span range — only nested texts do) and carry every
 * resolved value as the probe text's COLOR — the headless engine does
 * not populate span backgroundColor (coordinator-verified dead
 * mechanism). No upward-opening overlays exist here, so the R3a
 * scroll-clip ruling needs no spacer (plain rows in flow).
 */

import { Scroll, Text, View, mount, signal } from "nsh";

import { Switch, switchColors, type SwitchColorState } from "./src/md3/switch";

/** A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (see the
 * header — span backgroundColor is a dead mechanism headlessly). */
function Probe(props: { id: string; color: string }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: props.color }}>{props.id}</Text>
    </View>
  );
}

/** One switch wired to its own signal, with a prefixed state caption so
 * assertions cannot cross rows. */
function Row(props: {
  id: string;
  initial?: boolean;
  icons?: boolean;
  disabled?: boolean;
}) {
  const on = signal(!!props.initial);
  return (
    <View style={{ flexDirection: "row", columnGap: 12, alignItems: "center" }}>
      <Switch
        checked={on()}
        onChange={(next) => on.set(next)}
        icons={props.icons}
        disabled={props.disabled}
        accessibilityLabel={props.id}
        testID={`sw-${props.id}`}
      />
      <Text testID={`caption-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
        {`${props.id}: ${on() ? "on" : "off"}`}
      </Text>
    </View>
  );
}

/** Probe color shorthand: the resolver's read of one state (the JSX
 * expression re-evaluates on theme switches — the reactivity test rides
 * these). `trackOutline` is non-null only on unselected tracks (the
 * selected no-outline null is pinned in the JSON data test) — every
 * trackOutline probe below reads an unselected state. */
function probe(
  id: string,
  state: SwitchColorState,
  key: "track" | "trackOutline" | "handle" | "icon" | "stateLayer",
) {
  return <Probe id={id} color={switchColors(state)[key]!} />;
}

function SwitchDemoApp() {
  return (
    <Scroll style={{ flex: 1, backgroundColor: "#ffffff" }}>
      <View style={{ flexDirection: "column", rowGap: 14, padding: 16 }}>
        {/* Interactive rows (real press machinery) */}
        <Row id="plain" />
        <Row id="preset" initial />
        <Row id="icons" icons />
        <Row id="preset-icons" initial icons />
        <Row id="locked" disabled initial />

        {/* Resolver probes — enabled rest states (track/outline/handle/
            icon/state-layer per the set's rows) */}
        {probe("probe-on-track", { checked: true }, "track")}
        {probe("probe-on-handle", { checked: true }, "handle")}
        {probe("probe-on-icon", { checked: true }, "icon")}
        {probe("probe-on-state-layer", { checked: true }, "stateLayer")}
        {probe("probe-off-track", { checked: false }, "track")}
        {/* The unselected outline is a real color (the selected one is null
            — no probe carries it; pinned in the JSON data test). */}
        <Probe
          id="probe-off-outline"
          color={switchColors({ checked: false }).trackOutline ?? ""}
        />
        {probe("probe-off-handle", { checked: false }, "handle")}
        {probe("probe-off-icon", { checked: false }, "icon")}
        {probe("probe-off-state-layer", { checked: false }, "stateLayer")}

        {/* Resolver probes — disabled (selected + unselected) */}
        {probe("probe-disabled-on-track", { checked: true, disabled: true }, "track")}
        {probe("probe-disabled-on-handle", { checked: true, disabled: true }, "handle")}
        {probe("probe-disabled-on-icon", { checked: true, disabled: true }, "icon")}
        {probe("probe-disabled-off-track", { checked: false, disabled: true }, "track")}
        {probe("probe-disabled-off-outline", { checked: false, disabled: true }, "trackOutline")}
        {probe("probe-disabled-off-handle", { checked: false, disabled: true }, "handle")}
        {probe("probe-disabled-off-icon", { checked: false, disabled: true }, "icon")}

        {/* Resolver probes — interaction states (hover/focus/pressed
            handle colors; the pressed state-layer colors per state) */}
        {probe("probe-hover-on-handle", { checked: true, hovered: true }, "handle")}
        {probe("probe-hover-off-handle", { checked: false, hovered: true }, "handle")}
        {probe("probe-focus-on-handle", { checked: true, focused: true }, "handle")}
        {probe("probe-pressed-on-handle", { checked: true, pressed: true }, "handle")}
        {probe("probe-pressed-off-handle", { checked: false, pressed: true }, "handle")}
        {probe("probe-pressed-on-state-layer", { checked: true, pressed: true }, "stateLayer")}
        {probe("probe-pressed-off-state-layer", { checked: false, pressed: true }, "stateLayer")}
      </View>
    </Scroll>
  );
}

mount(SwitchDemoApp);
