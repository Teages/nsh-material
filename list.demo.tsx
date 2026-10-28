/**
 * Test fixture for src/md3/list.test.tsx — mirrors the other root-level
 * component demos (at the repo root so the bundler applies the app's
 * nsh.json theme when tests open it): the rebuilt List/ListItem across the
 * one/two/three-line layouts, the icon-name slots, trailing text, the
 * expressive selection + disabled treatments, the segmented variant and the
 * interaction machinery.
 *
 * EVIDENCE BOUNDARY (coordinator ruling; navigation-bar.demo.tsx
 * precedent): the headless API reads TEXT spans only, and the rows'
 * containers, state layers and icons are Views/Canvas — every color
 * assertion therefore runs through resolver probes bound to the
 * component's own `listItemColors` RESOLVER. That verifies the resolver's
 * VALUES and REACTIVITY, not that the real nodes visually render those
 * colors (pending the showcase / CDP runtime verification wave,
 * docs/tokens.md). The REAL text spans (headlines, supporting, overline,
 * trailing text) ARE readable — their color/size/weight assertions run on
 * the real components. Probes are queried as `id:<probeID> >> text:<probeID>`
 * (a bare top-level Text testID registers no span range — only nested
 * texts do) and carry every resolved value as the probe text's COLOR — the
 * headless engine does not populate span backgroundColor
 * (coordinator-verified dead mechanism). Behavior (presses, selection,
 * gating) runs on the REAL components below. The sections sit in ONE
 * outer vertical Scroll (the navigation-drawer/search-view fixture
 * precedent): the headless 390×844 viewport resolves selectors only on
 * screen or inside scrollable content, and the probe wall + three lists
 * exceed the fold. Nothing opens upward, so the scroll-clip fixture rule
 * does not apply.
 */

import { mount, signal, Scroll, Text, View } from "nsh";

import { List, ListItem, listItemColors } from "./src/md3/list";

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

function DemoApp() {
  const picked = signal("none");
  const sel = signal("b");

  return (
    <View style={{ flex: 1, backgroundColor: "#ffffff" }}>
      <Scroll style={{ flex: 1 }}>
        <View style={{ flexDirection: "column", padding: 16, rowGap: 8 }}>
        {/* Behavior captions (press a row → the captions track it) */}
        <Text testID="status-picked" style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
          {`picked: ${picked()}`}
        </Text>
        <Text testID="status-sel" style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
          {`sel: ${sel()}`}
        </Text>

        {/* Resolver probes — the ENABLED unselected rows (see the header's
            evidence boundary): the hub's enabled color rows. */}
        <Probe id="probe-container" color={listItemColors({ selected: false }).container} />
        <Probe id="probe-headline" color={listItemColors({ selected: false }).headline} />
        <Probe id="probe-supporting" color={listItemColors({ selected: false }).supporting} />
        <Probe id="probe-overline" color={listItemColors({ selected: false }).overline} />
        <Probe id="probe-leading-icon" color={listItemColors({ selected: false }).leadingIcon} />
        <Probe id="probe-trailing-icon" color={listItemColors({ selected: false }).trailingIcon} />
        <Probe id="probe-trailing-text" color={listItemColors({ selected: false }).trailingText} />
        <Probe id="probe-state-layer" color={listItemColors({ selected: false }).stateLayer} />
        <Probe id="probe-ripple" color={listItemColors({ selected: false }).ripple} />
        <Probe id="probe-hover" color={listItemColors({ selected: false }).hoverBackground} />
        <Probe id="probe-focus" color={listItemColors({ selected: false }).focusBackground} />

        {/* Resolver probes — the SELECTED rows (secondary-container fill,
            on-secondary-container content; the state layer stays
            on-surface for selected rows too). */}
        <Probe id="probe-sel-container" color={listItemColors({ selected: true }).container} />
        <Probe id="probe-sel-headline" color={listItemColors({ selected: true }).headline} />
        <Probe id="probe-sel-supporting" color={listItemColors({ selected: true }).supporting} />
        <Probe id="probe-sel-leading-icon" color={listItemColors({ selected: true }).leadingIcon} />
        <Probe id="probe-sel-trailing-icon" color={listItemColors({ selected: true }).trailingIcon} />
        <Probe id="probe-sel-ripple" color={listItemColors({ selected: true }).ripple} />
        <Probe id="probe-sel-hover" color={listItemColors({ selected: true }).hoverBackground} />
        <Probe id="probe-sel-focus" color={listItemColors({ selected: true }).focusBackground} />

        {/* Resolver probes — the DISABLED rows (content on-surface @0.38;
            a selected disabled row paints the translucent on-surface
            container; an unselected one keeps the surface container). */}
        <Probe
          id="probe-dis-headline"
          color={listItemColors({ selected: false, disabled: true }).headline}
        />
        <Probe
          id="probe-dis-container"
          color={listItemColors({ selected: false, disabled: true }).container}
        />
        <Probe
          id="probe-dis-sel-container"
          color={listItemColors({ selected: true, disabled: true }).container}
        />
        <Probe
          id="probe-dis-sel-headline"
          color={listItemColors({ selected: true, disabled: true }).headline}
        />

        {/* The REAL rows — one/two/three-line layouts, icon-name slots,
            trailing text, selection following presses. */}
        <List testID="list">
          <ListItem
            headline="Alpha"
            leading="star"
            onPress={() => {
              picked.set("alpha");
              sel.set("a");
            }}
            selected={sel() === "a"}
            testID="li-a"
          />
          <ListItem
            headline="Bravo"
            supporting="Two-line supporting"
            leading="mail"
            trailingText="9:41"
            onPress={() => {
              picked.set("bravo");
              sel.set("b");
            }}
            selected={sel() === "b"}
            testID="li-b"
          />
          <ListItem
            headline="Charlie"
            overline="Over"
            supporting="Three-line supporting"
            trailing="more-vert"
            onPress={() => picked.set("charlie")}
            testID="li-c"
          />
        </List>

        {/* Disabled treatment + the ENABLED positive control (checkbox
            false-pass precedent: an enabled row of the same list reports
            before any disabled assertion). */}
        <List testID="list2">
          <ListItem headline="Live" onPress={() => picked.set("live")} testID="li-live" />
          <ListItem
            headline="Frozen"
            supporting="Disabled row"
            onPress={() => picked.set("frozen")}
            disabled
            testID="li-frozen"
          />
          <ListItem
            headline="Kept"
            selected
            disabled
            onPress={() => picked.set("kept")}
            testID="li-kept"
          />
        </List>

        {/* The segmented variant + non-pressable rows (no ripple, no
            state layers — the androidx standard ListItem contract). */}
        <List variant="segmented" testID="list3">
          <ListItem headline="Segment A" testID="seg-a" />
          <ListItem headline="Segment B" trailingText="ALT" testID="seg-b" />
        </List>
        </View>
      </Scroll>
    </View>
  );
}

mount(DemoApp);
