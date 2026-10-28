/**
 * Test fixture for src/md3/search-view.test.tsx — mirrors
 * search-bar.demo.tsx (at the repo root so the bundler applies the app's
 * nsh.json theme when tests open it): a screen exercising the rebuilt
 * search view across the full-screen (default) and docked layouts, the
 * divided (baseline) style, the hub's focused-search flow (an entry
 * SearchBar whose focus opens the view), the explicit trailing element
 * replacing the default clear affordance, submit + the focus report, and
 * the exported `searchViewColors` resolver.
 *
 * The view hosts a REAL text input, so the live behavior rows are driven
 * directly (type / submit / press the back affordance, the clear and the
 * scrim) and pinned through caption texts. The COLOR assertions run
 * through resolver probes bound to the component's own `searchViewColors`
 * (fixture precedent): they verify the resolver's values and reactivity,
 * NOT the rendered visuals — container fills, the divider, the scrim and
 * the shapes are pending the CDP runtime verification wave
 * (docs/tokens.md; the headless engine exposes no bounds reads, so
 * geometry pins are data assertions in the test).
 *
 * Each view mounts inside its own relative, clipped box (the showcase
 * page's preview pattern) so the absolute surfaces anchor to the box, and
 * the SCROLL-CLIP ruling's ≥184dp top spacer keeps the first box's content
 * below the scroll origin (fab-menu precedent).
 */

import { Button } from "./src/md3/button";
import { Icon } from "./src/md3/icon";
import { SearchBar } from "./src/md3/search-bar";
import { List, ListItem } from "./src/md3/list";
import { SearchView, searchViewColors } from "./src/md3/search-view";
import type { JSX } from "nsh";
import { Scroll, Text, View, mount, signal } from "nsh";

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

/** A caption line (exact-match friendly: no trailing spaces). */
function Caption(props: { id: string; text: string }) {
  return (
    <Text testID={props.id} style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
      {props.text}
    </Text>
  );
}

/** The clipped preview box the absolute surfaces anchor to (the showcase
 * page's Search-view section pattern). */
function Box(props: { children?: JSX.Element }) {
  return (
    <View
      class="relative h-96 self-stretch overflow-hidden rounded-md-md border border-md-outline-variant"
      style={{ backgroundColor: "#ffffff" }}
    >
      {props.children}
    </View>
  );
}

/** The default full-screen view: open via the button, type to filter, the
 * results' items press, close via the back affordance or Escape. */
function FullScreenRow() {
  const open = signal(false);
  const q = signal("");
  const submitted = signal("");
  const focused = signal(false);
  const picked = signal("none");
  const matches = () =>
    [
      { id: "mars", name: "Mars" },
      { id: "mercury", name: "Mercury" },
    ].filter((p) => p.name.toLowerCase().includes(q().toLowerCase()));
  return (
    <View style={{ flexDirection: "column", rowGap: 6 }}>
      <Caption id="caption-fs-open" text={`fs open:${open() ? "yes" : "no"}`} />
      <Caption id="caption-fs-query" text={`fs query:${q()}`} />
      <Caption id="caption-fs-submitted" text={`fs submitted:${submitted()}`} />
      <Caption id="caption-fs-focused" text={`fs focused:${focused() ? "yes" : "no"}`} />
      <Caption id="caption-fs-picked" text={`fs picked:${picked()}`} />
      <Button
        variant="tonal"
        label="Open full-screen"
        onPress={() => open.set(true)}
        testID="fs-open"
      />
      <Box>
        <SearchView
          testID="fs"
          open={open()}
          onOpenChange={(o) => open.set(o)}
          query={q()}
          onChange={(next) => q.set(next)}
          placeholder="Search planets"
          onSubmit={(query) => submitted.set(query)}
          onFocusChange={(f) => focused.set(f)}
          results={
            <List>
              <Each of={matches()} key={(p) => p.id}>
                {(p) => (
                  <ListItem
                    headline={p().name}
                    onPress={() => picked.set(p().name)}
                    testID={`fs-item-${p().id}`}
                  />
                )}
              </Each>
            </List>
          }
        />
      </Box>
    </View>
  );
}

/** The docked layout: the popup column over the scrim; scrim presses and
 * the back affordance both close. */
function DockedRow() {
  const open = signal(false);
  const q = signal("");
  const picked = signal("none");
  return (
    <View style={{ flexDirection: "column", rowGap: 6 }}>
      <Caption id="caption-dk-open" text={`dk open:${open() ? "yes" : "no"}`} />
      <Caption id="caption-dk-query" text={`dk query:${q()}`} />
      <Caption id="caption-dk-picked" text={`dk picked:${picked()}`} />
      <Button
        variant="tonal"
        label="Open docked"
        onPress={() => open.set(true)}
        testID="dk-open"
      />
      <Box>
        <SearchView
          testID="dk"
          layout="docked"
          open={open()}
          onOpenChange={(o) => open.set(o)}
          query={q()}
          onChange={(next) => q.set(next)}
          placeholder="Docked planets"
          results={
            <List>
              <ListItem
                headline="Venus"
                onPress={() => picked.set("Venus")}
                testID="dk-item-venus"
              />
            </List>
          }
        />
      </Box>
    </View>
  );
}

/** The divided (baseline) style: flat 72dp header region + divider, live
 * input rows otherwise identical. */
function DividedRow() {
  const open = signal(false);
  const q = signal("");
  return (
    <View style={{ flexDirection: "column", rowGap: 6 }}>
      <Caption id="caption-dv-open" text={`dv open:${open() ? "yes" : "no"}`} />
      <Caption id="caption-dv-query" text={`dv query:${q()}`} />
      <Button
        variant="tonal"
        label="Open divided"
        onPress={() => open.set(true)}
        testID="dv-open"
      />
      <Box>
        <SearchView
          testID="dv"
          variant="divided"
          open={open()}
          onOpenChange={(o) => open.set(o)}
          query={q()}
          onChange={(next) => q.set(next)}
          placeholder="Divided planets"
        />
      </Box>
    </View>
  );
}

/** The hub's focused-search flow: an entry SearchBar whose focus opens
 * the view ("selecting the entry point opens focused search"); the view's
 * back affordance closes it ("releases focus… returns the search bar to
 * its original state"). */
function PairingRow() {
  const open = signal(false);
  const barFocused = signal(false);
  const q = signal("Ceres");
  return (
    <View style={{ flexDirection: "column", rowGap: 6 }}>
      <Caption id="caption-pair-open" text={`pair open:${open() ? "yes" : "no"}`} />
      <Caption
        id="caption-pair-focused"
        text={`pair bar focused:${barFocused() ? "yes" : "no"}`}
      />
      <Box>
        <View style={{ padding: 8 }}>
          <SearchBar
            testID="pair-bar"
            value={q()}
            placeholder="Entry point"
            onFocusChange={(f) => {
              barFocused.set(f);
              if (f) open.set(true);
            }}
          />
        </View>
        <SearchView
          testID="pair"
          open={open()}
          onOpenChange={(o) => open.set(o)}
          query={q()}
          onChange={(next) => q.set(next)}
          placeholder="Paired search"
        />
      </Box>
    </View>
  );
}

/** The explicit trailing element: replaces the default clear affordance
 * (no clear button ever mounts) and owns its own press. */
function TrailingRow() {
  const open = signal(false);
  const actions = signal(0);
  return (
    <View style={{ flexDirection: "column", rowGap: 6 }}>
      <Caption id="caption-tx-open" text={`tx open:${open() ? "yes" : "no"}`} />
      <Caption id="caption-tx-actions" text={`tx actions:${actions()}`} />
      <Button
        variant="tonal"
        label="Open trailing"
        onPress={() => open.set(true)}
        testID="tx-open"
      />
      <Box>
        <SearchView
          testID="tx"
          open={open()}
          onOpenChange={(o) => open.set(o)}
          query=""
          placeholder="Voice search"
          trailing={
            <View
              role="button"
              accessibilityLabel="Filter results"
              onPress={() => actions.set(actions() + 1)}
              testID="tx-mic"
              style={{ width: 32, height: 32, alignItems: "center", justifyContent: "center" }}
            >
              <Icon name="star" size={22} color="#49454f" />
            </View>
          }
        />
      </Box>
    </View>
  );
}

function SearchViewDemoApp() {
  const c = searchViewColors;
  return (
    <Scroll style={{ flex: 1, backgroundColor: "#ffffff" }}>
      <View style={{ flexDirection: "column", rowGap: 18, padding: 16 }}>
        {/* Headless screen engine: scroll content ABOVE the content origin
            is clipped (nsh-testing screen.rs shown()) — the surfaces open
            upward from boxes low in the flow, so the fixtures keep ≥184dp
            of content above the first box (16 padding + this spacer;
            fab-menu precedent). */}
        <View style={{ height: 200 }} />

        <FullScreenRow />
        <DockedRow />
        <DividedRow />
        <PairingRow />
        <TrailingRow />

        {/* Resolver probes — md.comp.search-view's color rows (see the
            header's evidence boundary): every resolved value rides the
            probe text's COLOR. */}
        <Probe id="probe-container" color={c().container} />
        <Probe id="probe-background" color={c().background} />
        <Probe id="probe-divider" color={c().divider} />
        <Probe id="probe-scrim" color={c().scrim} />
        <Probe id="probe-header-input" color={c().headerInput} />
        <Probe id="probe-header-supporting" color={c().headerSupporting} />
        <Probe id="probe-header-leading" color={c().headerLeading} />
        <Probe id="probe-header-trailing" color={c().headerTrailing} />
      </View>
    </Scroll>
  );
}

mount(SearchViewDemoApp);
