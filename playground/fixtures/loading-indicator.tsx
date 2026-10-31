/**
 * Test fixture for src/loading-indicator.test.tsx — mirrors
 * playground/switch.tsx / playground/slider.tsx: a screen exercising the rebuilt
 * LoadingIndicator across the plain/contained variant flip, the footprint cycle
 * (with out-of-range requests for the clamp), the a11y label, the exported
 * loadingIndicatorColors resolver, and (additive) the determinate rows —
 * the optional `progress` prop's static Circle → SoftBurst impl plus the
 * mode flip on one shared slot.
 *
 * EVIDENCE BOUNDARY (coordinator ruling; switch/slider demo precedent): the
 * headless API reads TEXT spans only and the indicator renders none (the morph
 * is Canvas) — color assertions run through resolver probes bound to the
 * component's own `loadingIndicatorColors`, which verify the RESOLVER's values
 * and reactivity, NOT the rendered visuals (pending the showcase / CDP runtime
 * verification wave, docs/tokens.md). Probes are queried as `id:<probeID> >>
 * text:<probeID>` (a bare top-level Text testID registers no span range — only
 * nested texts do) and carry every resolved value as the probe text's COLOR —
 * the headless engine does not populate span backgroundColor
 * (coordinator-verified dead mechanism). The ANIMATION (morph interval, spin)
 * and the geometry (canvas sizes, clamp) are engine-side values no span carries
 * — pinned through the token DATA (JSON assertions, field-wise) + inspection,
 * stated per test (fab-menu precedent). Plain rows in flow — no upward-opening
 * overlays, so the R3a scroll-clip ruling needs no spacer.
 */

import { Scroll, Text, View, mount, signal } from "nsh";
import type { TextStyle } from "nsh";

import {
  useCompTokens,
  ContainedLoadingIndicator,
  LoadingIndicator,
  loadingIndicatorColors,
  LOADING_INDICATOR_TOKENS,
} from "../../src";
import type { LoadingIndicatorTokenContract } from "../../src";

/** A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (see the header —
 * span backgroundColor is a dead mechanism headlessly). The prop is the
 * consuming `TextStyle["color"]` slot, so a resolved token that carries an
 * AnimatedNode binds unchanged. */
function Probe(props: { id: string; color: TextStyle["color"] }) {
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

/** The footprint cycle, ending OUT of the guidelines' 24–240 range both
 * ways: the captions report the REQUESTED size; the applied clamp
 * (24..240) is engine-side geometry, pinned through the JSON data test +
 * inspection (see the header's evidence boundary). */
const SIZE_CYCLE = [48, 96, 24, 300, 8];

function LoadingIndicatorDemoApp() {
  // The variant flip (plain ⇄ contained) and the footprint cycle, both
  // driven by presses so the headless test exercises prop changes
  // re-resolving the render (the reactive rule: bodies run once).
  const contained = signal(false);
  const sizeStep = signal(0);
  // Determinate rows (additive — the androidx determinate overload): the
  // shared progress signal steps 0.4 → 0.6 → 0.8 → 1 → 0.1; the mode
  // signal flips ONE slot between progress-given (determinate impl) and
  // undefined (the looping impl) so the test exercises the JSX-expression
  // mode branch (bodies run once — the reactive rule).
  const progress = signal(0.4);
  const modeDeterminate = signal(true);
  // The resolver takes the component token tree as a REQUIRED parameter: the
  // fixture binds the same tree the component binds in its body, and the
  // leaves are read inside the JSX attribute expressions below (a body-level
  // resolved color would freeze at mount — reactivity.md: bodies run once);
  // the theme-switch test rides these.
  const tokens = useCompTokens<LoadingIndicatorTokenContract>(LOADING_INDICATOR_TOKENS, "loading-indicator");
  const lc = (state: { contained?: boolean } = {}) => loadingIndicatorColors(state, tokens);
  return (
    <Scroll style={{ flex: 1, backgroundColor: "#ffffff" }}>
      <View style={{ flexDirection: "column", rowGap: 14, padding: 16 }}>
        {/* The variant flip: one press toggles plain ⇄ contained (the
            indicator testID persists across the flip so `shows` pins the
            remount). */}
        <View
          role="button"
          testID="variant-toggle"
          onPress={() => contained.set(!contained())}
          style={{ padding: 8 }}
        >
          <Text style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
            {`flip variant (now: ${contained() ? "contained": "plain"})`}
          </Text>
        </View>
        <Caption id="caption-variant" text={`variant: ${contained() ? "contained": "plain"}`} />
        <View testID="indicator-slot">
          {contained() ? (
            <ContainedLoadingIndicator
              size={SIZE_CYCLE[sizeStep()]}
              accessibilityLabel="loading demo data"
              testID="demo-indicator"
            />
          ): (
            <LoadingIndicator
              size={SIZE_CYCLE[sizeStep()]}
              accessibilityLabel="loading demo data"
              testID="demo-indicator"
            />
          )}
        </View>

        {/* The footprint cycle: each press advances 48 → 96 → 24 → 300 →
            8 → 48 (the last two request outside the 24–240 range; the
            component clamps — see the header). */}
        <View
          role="button"
          testID="size-step"
          onPress={() => sizeStep.update((n) => (n + 1) % SIZE_CYCLE.length)}
          style={{ padding: 8 }}
        >
          <Text style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
            step size
          </Text>
        </View>
        <Caption id="caption-size" text={`size: ${SIZE_CYCLE[sizeStep()]}`} />

        {/* A contained row with the legacy opt-in track ring (renders —
            presence only, headlessly; the ring color is a caller color,
            never a token, so it carries no resolver probe). */}
        <ContainedLoadingIndicator size={48} trackColor="#808080" testID="demo-tracked" />
        <Caption id="caption-tracked" text="tracked: present" />

        {/* Resolver probes — the two containment sets (see the header's
            evidence boundary): every resolved value rides the probe
            text's COLOR. `track` resolves to null in both sets (no
            hub row exists) — pinned in the JSON data test, no probe. */}
        <Probe id="probe-indicator" color={lc().indicator} />
        <Probe id="probe-contained-indicator" color={lc({ contained: true }).indicator} />
        <Probe id="probe-contained-container" color={lc({ contained: true }).container!} />

        {/* Determinate rows (the androidx determinate overload — the
            optional `progress` prop): the morph freezes AT the value (no
            timeline runs in that mode); the frozen Circle → SoftBurst
            geometry and the −180°·progress rotation are pinned through
            the exported pure helpers (see the header — spans only). The
            a11y VALUE (clamp01 → 0..100) rides the same policy. */}
        <View
          role="button"
          testID="progress-step"
          onPress={() => progress.update((v) => (v >= 0.95 ? 0.1 : Math.round((v + 0.2) * 100) / 100))}
          style={{ padding: 8 }}
        >
          <Text style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>step progress</Text>
        </View>
        <Caption id="caption-progress" text={`progress: ${progress()}`} />
        <LoadingIndicator progress={progress()} testID="demo-determinate" />
        <ContainedLoadingIndicator progress={progress()} testID="demo-determinate-contained" />

        {/* The mode flip on ONE shared slot: progress given → the static
            determinate impl; undefined → the looping impl remounts. */}
        <View
          role="button"
          testID="mode-toggle"
          onPress={() => modeDeterminate.set(!modeDeterminate())}
          style={{ padding: 8 }}
        >
          <Text style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
            {`flip mode (now: ${modeDeterminate() ? "determinate" : "indeterminate"})`}
          </Text>
        </View>
        <Caption id="caption-mode" text={`mode: ${modeDeterminate() ? "determinate" : "indeterminate"}`} />
        {modeDeterminate() ? (
          <LoadingIndicator progress={0.5} testID="demo-mode" />
        ) : (
          <LoadingIndicator testID="demo-mode" />
        )}
      </View>
    </Scroll>
  );
}

mount(LoadingIndicatorDemoApp);
