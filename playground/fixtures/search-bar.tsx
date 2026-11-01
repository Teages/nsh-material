/**
 * Test fixture for tests/components/search-bar/search-bar.test.tsx — mirrors
 * playground/progress.tsx: a screen exercising the rebuilt search bar across the
 * contained (default) and divided styles, the leading/trailing/avatar slots, the
 * default clear affordance, submit and the focus report, plus the exported
 * search-bar token nodes (the hover fill is the real blend).
 *
 * Unlike the drawing-only components (slider/progress), the search bar hosts a
 * REAL text input, so the live behavior rows are driven directly (type / submit
 * / press the clear) and pinned through caption texts. The COLOR assertions
 * still run through resolver probes bound to the component's own
 * the search-bar token nodes (fixture precedent)
 * (md.comp.search-bar.*, useCompTokens): they verify the resolver's values
 * and reactivity, NOT the rendered visuals — container fills, state layers and
 * the margin morph are pending the CDP runtime verification wave
 *.
 *
 * Plain rows in flow — no upward overlays, so the R3a scroll-clip ruling needs
 * no spacer.
 */

import {
  useCompTokens,
  Icon,
  SearchBar,
  type SearchBarTokenContract,
  SEARCH_BAR_TOKENS,
  blend,
} from "../../src";
import type { AnimatedColor } from "../../src";
import { Scroll, Text, View, mount, signal } from "nsh";

/** A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (see the header —
 * span backgroundColor is a dead mechanism headlessly). The probe Text's
 * `color` is an animatable slot, so an AnimatedNode override flows through
 * the probe exactly as through the real bar. */
function Probe(props: { id: string; color: AnimatedColor }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: props.color }}>{props.id}</Text>
    </View>
  );
}

/** A caption line (exact-match friendly: no trailing spaces). */
function Caption(props: { id: string; text: string }) {
  return (
    <Text testID={props.id} style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
      {props.text}
    </Text>
  );
}

/** The main row: the default contained bar wired to signals — typing
 * updates the query caption, the trailing clear increments its counter,
 * the return key reports submit, focus flips the focus caption. */
function MainRow() {
  const q = signal("");
  const clears = signal(0);
  const submitted = signal("");
  const focused = signal(false);
  return (
    <View style={{ flexDirection: "column", rowGap: 6 }}>
      <SearchBar
        testID="bar"
        value={q()}
        placeholder="Search messages"
        onChange={(next) => {
          if (next === "") clears.set(clears() + 1);
          q.set(next);
        }}
        onSubmit={(text) => submitted.set(text)}
        onFocusChange={(f) => focused.set(f)}
      />
      <Caption id="caption-query" text={`query:${q()}`} />
      <Caption id="caption-clears" text={`clears:${clears()}`} />
      <Caption id="caption-submitted" text={`submitted:${submitted()}`} />
      <Caption id="caption-focused" text={`focused:${focused() ? "yes": "no"}`} />
    </View>
  );
}

/** The explicit trailing icon: replaces the auto-clear (no clear button
 * ever mounts) and reports presses to its counter. */
function TrailingRow() {
  const q = signal("");
  const actions = signal(0);
  return (
    <View style={{ flexDirection: "column", rowGap: 6 }}>
      <SearchBar
        testID="bar-trailing"
        value={q()}
        placeholder="Voice search"
        trailingIcon="more-vert"
        onTrailingIconPress={() => actions.set(actions() + 1)}
        onChange={(next) => q.set(next)}
      />
      <Caption id="caption-trailing-query" text={`trailing-query:${q()}`} />
      <Caption id="caption-actions" text={`actions:${actions()}`} />
    </View>
  );
}

/** The avatar slot: a 30dp round stage with the person icon (the element
 * owns its look; the component stages it in the 48dp target). */
function AvatarRow() {
  const q = signal("");
  return (
    <View style={{ flexDirection: "column", rowGap: 6 }}>
      <SearchBar
        testID="bar-avatar"
        value={q()}
        placeholder="Search contacts"
        trailingIcon={null}
        avatar={
          <View
            style={{
              width: "100%",
              height: "100%",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "#e8def8",
            }}
          >
            <Icon name="person" size={18} color="#1d192b" />
          </View>
        }
        onChange={(next) => q.set(next)}
      />
      <Caption id="caption-avatar-query" text={`avatar-query:${q()}`} />
    </View>
  );
}

/** The divided (baseline) style: 16dp spacing, no margins, no morph. */
function DividedRow() {
  const q = signal("");
  return (
    <View style={{ flexDirection: "column", rowGap: 6 }}>
      <SearchBar
        testID="bar-divided"
        variant="divided"
        value={q()}
        placeholder="Divided baseline"
        onChange={(next) => q.set(next)}
      />
      <Caption id="caption-divided-query" text={`divided-query:${q()}`} />
    </View>
  );
}

/** The legacy `hint` flag: renders identically (one level3 elevation row
 * in both states) and must keep accepting the API. */
function LegacyHintRow() {
  const q = signal("");
  return (
    <View style={{ flexDirection: "column", rowGap: 6 }}>
      <SearchBar
        testID="bar-hint"
        hint={true}
        value={q()}
        placeholder="Legacy hint"
        onChange={(next) => q.set(next)}
      />
      <Caption id="caption-hint-query" text={`hint-query:${q()}`} />
    </View>
  );
}

function SearchBarDemoApp() {
  const tokens = useCompTokens<SearchBarTokenContract>("search-bar", SEARCH_BAR_TOKENS);
  return (
    <Scroll style={{ flex: 1, backgroundColor: "#ffffff" }}>
      <View style={{ flexDirection: "column", rowGap: 18, padding: 16 }}>
        <MainRow />
        <TrailingRow />
        <AvatarRow />
        <DividedRow />
        <LegacyHintRow />

        {/* Resolver probes — md.comp.search-bar's color rows (the hover
            state layer pre-composited into the fill; the focus-indicator
            color is the transcribed token, not applied — see the JSON). */}
        <Probe id="probe-container" color={tokens.container.color()} />
        <Probe
          id="probe-container-hover"
          color={blend(
            tokens.container.color(),
            tokens.hover.stateLayer.color(),
            tokens.hover.stateLayer.opacity(),
          )}
        />
        <Probe id="probe-leading" color={tokens.leadingIcon.color()} />
        <Probe id="probe-trailing" color={tokens.trailingIcon.color()} />
        <Probe id="probe-input" color={tokens.inputText.color()} />
        <Probe id="probe-placeholder" color={tokens.supportingText.color()} />
        <Probe id="probe-focus-indicator" color={tokens.focus.indicator.color()} />
      </View>
    </Scroll>
  );
}

mount(SearchBarDemoApp);
