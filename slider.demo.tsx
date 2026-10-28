/**
 * Test fixture for src/md3/slider.test.tsx — mirrors radio.demo.tsx (at
 * the repo root so the bundler applies the app's nsh.json theme when
 * tests open it): a screen exercising the rebuilt Slider — drag/seek
 * value cycles with change COUNTERS, step-grid snapping (including the
 * non-divisible-range top), range mode with slot-crossing, disabled
 * gating, the labeled value indicator, the five Expressive sizes, the
 * stops configuration, the inset icon, and the resolver probes.
 *
 * EVIDENCE BOUNDARY (coordinator ruling; radio.demo.tsx precedent):
 * the headless API reads TEXT spans only, and the slider's track,
 * handle, stops and gap segments are View-drawn — no span carries them —
 * so color assertions run through fixture probes bound to the
 * component's own `sliderColors` RESOLVER and verify the RESOLVER's
 * values and reactivity, NOT the rendered visuals (pending the showcase
 * / CDP runtime verification wave, docs/tokens.md). Probes are queried
 * as `id:<probeID> >> text:<probeID>` (a bare top-level Text testID
 * registers no span range — only nested texts do) and carry every
 * resolved value as the probe text's COLOR — the headless engine does
 * not populate spanStyle().backgroundColor (coordinator-verified dead
 * mechanism).
 *
 * GEOMETRY NOTE: every drag assertion uses clamping drags (±400/800pt,
 * far past the track) or the center tap-seek, so the asserted values are
 * exact regardless of the headless screen width; the one directional
 * drag (+30pt from center) asserts a window (51..60) that holds for any
 * plausible fixture width ≥ 300pt.
 */

import { Scroll, Text, View, mount, signal } from "nsh";

import { Slider, sliderColors, type SliderSize } from "./src/md3/slider";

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

/** One caption line (plain black — the value under test is the STRING,
 * never the style). */
function Caption(props: { id: string; text: string }) {
  return (
    <Text testID={props.id} style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
      {props.text}
    </Text>
  );
}

/** A single-value slider with a caption + a change COUNTER (the counter
 * pins the continuous reporting: a multi-frame drag must report many
 * times, a single seek tap exactly once). */
function ValueRow(props: {
  id: string;
  min?: number;
  max?: number;
  step?: number;
  initial: number;
  labeled?: boolean;
  stops?: boolean;
  size?: SliderSize;
  insetIcon?: Parameters<typeof Slider>[0]["insetIcon"];
  disabled?: boolean;
}) {
  const value = signal(props.initial);
  const picks = signal(0);
  return (
    <View style={{ flexDirection: "column", rowGap: 4 }}>
      <Slider
        value={value()}
        min={props.min}
        max={props.max}
        step={props.step}
        onChange={(next) => {
          value.set(next);
          picks.update((n) => n + 1);
        }}
        labeled={props.labeled}
        stops={props.stops}
        size={props.size}
        insetIcon={props.insetIcon}
        disabled={props.disabled}
        accessibilityLabel={`row ${props.id}`}
        testID={`slider-${props.id}`}
      />
      <Caption id={`value-${props.id}`} text={`${props.id} value: ${value()}`} />
      <Caption id={`picks-${props.id}`} text={`${props.id} picks: ${picks()}`} />
    </View>
  );
}

/** A range slider (value + value2) reporting through onChangeRange. */
function RangeRow(props: { id: string; initial: [number, number] }) {
  const range = signal(props.initial);
  const picks = signal(0);
  return (
    <View style={{ flexDirection: "column", rowGap: 4 }}>
      <Slider
        value={range()[0]}
        value2={range()[1]}
        min={0}
        max={100}
        onChangeRange={(next) => {
          range.set(next);
          picks.update((n) => n + 1);
        }}
        accessibilityLabel={`row ${props.id}`}
        testID={`slider-${props.id}`}
      />
      <Caption id={`value-${props.id}`} text={`${props.id} range: ${range()[0]}..${range()[1]}`} />
      <Caption id={`picks-${props.id}`} text={`${props.id} picks: ${picks()}`} />
    </View>
  );
}

function SliderDemoApp() {
  // The resolver is called inside the JSX attribute expressions below (a
  // body-level `const c = sliderColors()` would freeze at mount —
  // reactivity.md: bodies run once); the theme-switch test relies on it.
  const sc = sliderColors;
  return (
    <Scroll style={{ flex: 1, backgroundColor: "#ffffff" }}>
      <View style={{ flexDirection: "column", rowGap: 14, padding: 16 }}>
        {/* Drag/seek cycles: clamp-drags land exact values; the counter
            pins continuous reporting. Initial 10 → center tap seeks 50. */}
        <ValueRow id="main" initial={10} />

        {/* Step-grid snapping on a NON-DIVISIBLE range: min 0 max 10
            step 3 tops out at 9, never 10 (clampStep's grid rule). */}
        <ValueRow id="step" min={0} max={10} step={3} initial={3} />

        {/* Range mode: both handles MOUNTED on one value (80..80) — a
            grab anywhere ties nearestEnd exactly and takes slot 0, which
            then crosses slot 1; the next gesture picks the strictly
            nearest end. Reports stay in slot order. */}
        <RangeRow id="range" initial={[80, 80]} />

        {/* Disabled: takes no presses, keeps its value. */}
        <ValueRow id="off" initial={40} disabled />

        {/* The labeled value indicator (visual: the bubble shows while a
            drag is in flight). */}
        <ValueRow id="labeled" initial={30} labeled />

        {/* The five Expressive sizes (xs default … xl). */}
        <ValueRow id="size-xs" initial={50} size="xs" />
        <ValueRow id="size-s" initial={50} size="s" />
        <ValueRow id="size-m" initial={50} size="m" />
        <ValueRow id="size-l" initial={50} size="l" />
        <ValueRow id="size-xl" initial={50} size="xl" />

        {/* The stops configuration (a dot per step-grid value). */}
        <ValueRow id="stops" min={0} max={100} step={10} initial={50} stops />

        {/* The inset icon (standard sliders, sizes m+). */}
        <ValueRow id="icon" initial={50} size="l" insetIcon="add" />

        {/* Resolver probes — enabled and disabled rows (see the header's
            evidence boundary): every resolved value rides the probe
            text's COLOR. */}
        <Probe id="probe-en-activeTrack" color={sc().activeTrack} />
        <Probe id="probe-en-inactiveTrack" color={sc().inactiveTrack} />
        <Probe id="probe-en-handle" color={sc().handle} />
        <Probe id="probe-en-stopActive" color={sc().stopActive} />
        <Probe id="probe-en-stopInactive" color={sc().stopInactive} />
        <Probe id="probe-en-indicatorContainer" color={sc().valueIndicatorContainer} />
        <Probe id="probe-en-indicatorText" color={sc().valueIndicatorText} />
        <Probe id="probe-off-activeTrack" color={sc({ disabled: true }).activeTrack} />
        <Probe id="probe-off-inactiveTrack" color={sc({ disabled: true }).inactiveTrack} />
        <Probe id="probe-off-handle" color={sc({ disabled: true }).handle} />
        <Probe id="probe-off-stopActive" color={sc({ disabled: true }).stopActive} />
        <Probe id="probe-off-stopInactive" color={sc({ disabled: true }).stopInactive} />
      </View>
    </Scroll>
  );
}

mount(SliderDemoApp);
