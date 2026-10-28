/**
 * Test fixture for the icon-button cases in src/md3/button.test.tsx —
 * mirrors button.demo.tsx (at the repo root so the bundler applies the
 * app's nsh.json theme when tests open it).
 *
 * COLOR PROBES — EVIDENCE BOUNDARY (coordinator ruling): the probes call
 * the component's own `iconButtonColors` resolver, so they verify the
 * RESOLVER's values and reactivity only — NOT that the real IconButton
 * nodes visually update (selected/disabled/theme). Component visuals are
 * pending the Actions showcase / CDP runtime verification wave
 * (docs/tokens.md). One probe (`probe-toggle-content`) is additionally
 * bound to the same `selected` signal the toggle IconButton displays —
 * still a resolver read, not the component's node.
 *
 * MECHANICS: spanStyle reads TEXT spans, and a bare top-level
 * `<Text testID>` registers no span range (only NESTED texts do), so each
 * probe is a View carrying the testID around a Text whose literal content
 * is the probe id — queried as `id:<id> >> text:<id>` (the button tests'
 * proven `id:b-filled >> text:filled` mechanism).
 *
 * CONTAINER PROBES ARE COLOR-ENCODED (coordinator ruling): this engine
 * build does not populate spanStyle().backgroundColor from a nested
 * Text's backgroundColor style, so EVERY probe encodes its value in the
 * span's `color`: content probes carry the resolved content/icon color,
 * container probes carry the resolved CONTAINER color (same IDs). Tests
 * assert `.color` only. Rendered container/hover/selected visuals are
 * pending the R3c showcase / CDP runtime verification wave.
 */

import { Scroll, mount, signal, Text, View } from "nsh";

import { IconButton, iconButtonColors, type IconButtonVariant } from "./src/md3/button";

/** A text probe for one resolved color, ENCODED IN THE SPAN's `color`
 * (spanStyle reads it via `id:<id> >> text:<id>`; this engine build does
 * not surface a span backgroundColor — see the header). */
function Probe(props: { id: string; color: string }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: props.color }}>
        {props.id}
      </Text>
    </View>
  );
}

/** A static (non-toggle) icon button with a named icon and testID. */
function Row(props: {
  id: string;
  variant: IconButtonVariant;
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
}) {
  return (
    <IconButton
      variant={props.variant}
      selected={props.selected}
      disabled={props.disabled}
      icon="favorite"
      testID={props.id}
      onPress={props.onPress}
    />
  );
}

function IconButtonDemoApp() {
  const taps = signal(0);
  const selected = signal(false);
  const bump = () => taps.update((c) => c + 1);
  const colors = (v: IconButtonVariant, state?: { selected?: boolean; disabled?: boolean }) =>
    iconButtonColors(v, state ?? {});

  return (
    <Scroll style={{ flex: 1, backgroundColor: "#ffffff" }}>
      <View style={{ flexDirection: "column", rowGap: 12, padding: 16 }}>
        {/* Static variant buttons: unselected + selected (named icons —
            the component sizes and colors them). */}
        <View style={{ flexDirection: "row", columnGap: 8 }}>
          <Row id="ib-standard" variant="standard" onPress={bump} />
          <Row id="ib-filled" variant="filled" onPress={bump} />
          <Row id="ib-tonal" variant="tonal" onPress={bump} />
          <Row id="ib-outlined" variant="outlined" onPress={bump} />
          <Row id="ib-standard-selected" variant="standard" selected onPress={bump} />
          <Row id="ib-filled-selected" variant="filled" selected onPress={bump} />
          <Row id="ib-tonal-selected" variant="tonal" selected onPress={bump} />
          <Row id="ib-outlined-selected" variant="outlined" selected onPress={bump} />
        </View>

        {/* Toggle: the caller flips `selected` from onPress (controlled,
            like Button's contract); the caption echoes it. */}
        <View style={{ flexDirection: "row", columnGap: 8, alignItems: "center" }}>
          <IconButton
            variant="filled"
            icon="favorite"
            selected={selected()}
            accessibilityLabel="Add to favorites"
            testID="ib-toggle"
            onPress={() => selected.update((s) => !s)}
          />
          <Text testID="c-selected" style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
            {selected() ? "Selected: yes" : "Selected: no"}
          </Text>
          {/* Bound to the same `selected` signal the toggle displays: the
              resolver's colors must flip with it (resolver reactivity —
              not the IconButton's own node, see the header). */}
          <Probe
            id="probe-toggle-content"
            color={colors("filled", { selected: selected() }).content}
          />
        </View>

        {/* Disabled (unselected + selected): presses must be gated. */}
        <View style={{ flexDirection: "row", columnGap: 8 }}>
          <Row id="ib-disabled" variant="filled" disabled onPress={bump} />
          <Row id="ib-disabled-selected" variant="outlined" selected disabled onPress={bump} />
        </View>

        {/* Press counter shared by every pressable icon button. */}
        <Text testID="c-taps" style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
          {`Taps: ${taps()}`}
        </Text>

        {/* Content probes (color = the icon color) — unselected and
            selected per variant. The transparent states' null containers
            are proven by the pure resolver test in button.test.tsx. */}
        <View style={{ flexDirection: "row", columnGap: 8 }}>
          <Probe id="probe-standard-content" color={colors("standard").content} />
          <Probe id="probe-filled-content" color={colors("filled").content} />
          <Probe id="probe-tonal-content" color={colors("tonal").content} />
          <Probe id="probe-outlined-content" color={colors("outlined").content} />
          <Probe id="probe-standard-sel-content" color={colors("standard", { selected: true }).content} />
          <Probe id="probe-filled-sel-content" color={colors("filled", { selected: true }).content} />
          <Probe id="probe-tonal-sel-content" color={colors("tonal", { selected: true }).content} />
          <Probe id="probe-outlined-sel-content" color={colors("outlined", { selected: true }).content} />
        </View>

        {/* Container probes — the resolved CONTAINER color encoded in
            the span's `color` (see the header; these states all have a
            container per the token data). */}
        <View style={{ flexDirection: "row", columnGap: 8 }}>
          <Probe id="probe-filled-container" color={colors("filled").container ?? ""} />
          <Probe id="probe-tonal-container" color={colors("tonal").container ?? ""} />
          <Probe id="probe-filled-sel-container" color={colors("filled", { selected: true }).container ?? ""} />
          <Probe id="probe-tonal-sel-container" color={colors("tonal", { selected: true }).container ?? ""} />
          <Probe id="probe-outlined-sel-container" color={colors("outlined", { selected: true }).container ?? ""} />
        </View>

        {/* Disabled probes: filled (content + container), the standard
            variant's disabled container (hub states caption; see the
            JSON's standard.sourceNote), and the outlined toggle's
            selected disabled container — all color-encoded. */}
        <View style={{ flexDirection: "row", columnGap: 8 }}>
          <Probe
            id="probe-filled-disabled-content"
            color={colors("filled", { disabled: true }).content}
          />
          <Probe
            id="probe-filled-disabled-container"
            color={colors("filled", { disabled: true }).container ?? ""}
          />
          <Probe
            id="probe-standard-disabled-container"
            color={colors("standard", { disabled: true }).container ?? ""}
          />
          <Probe
            id="probe-outlined-sel-disabled-container"
            color={colors("outlined", { selected: true, disabled: true }).container ?? ""}
          />
        </View>
      </View>
    </Scroll>
  );
}

mount(IconButtonDemoApp);
