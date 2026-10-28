/**
 * Test fixture for src/md3/navigation-bar.test.tsx — mirrors the other
 * root-level component demos (at the repo root so the bundler applies
 * the app's nsh.json theme when tests open it): the rebuilt NavigationBar
 * across selection, the active icon pair, labels, badges, per-item
 * disabled/alwaysShowLabel and the interaction machinery.
 *
 * EVIDENCE BOUNDARY (coordinator ruling; checkbox.demo.tsx precedent):
 * the headless API reads TEXT spans only, and the bar's pill, container
 * and icons are Views/Canvas — every color assertion therefore runs
 * through resolver probes bound to the component's own
 * `navigationBarItemColors` RESOLVER. That verifies the resolver's VALUES
 * and REACTIVITY, not that the real nodes visually render those colors
 * (pending the showcase / CDP runtime verification wave, docs/tokens.md).
 * The LABEL spans of the real bars ARE readable — their color/size/weight
 * assertions run on the real components. Probes are queried as
 * `id:<probeID> >> text:<probeID>` (a bare top-level Text testID
 * registers no span range — only nested texts do) and carry every
 * resolved value as the probe text's COLOR — the headless engine does not
 * populate span backgroundColor (coordinator-verified dead mechanism).
 * Behavior (selection, gating, label visibility) runs on the REAL
 * components below. No Scroll anywhere — nothing opens upward, so the
 * scroll-clip fixture rule does not apply.
 */

import { mount, signal, Text, View } from "nsh";

import { Badge } from "./src/md3/badge";
import { NavigationBar, navigationBarItemColors } from "./src/md3/navigation-bar";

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
  const value = signal("home");
  const five = signal("one");

  return (
    <View style={{ flex: 1, backgroundColor: "#ffffff" }}>
      <View style={{ flex: 1, justifyContent: "center", padding: 16, rowGap: 8 }}>
        {/* Behavior captions (press an item → the caption tracks it) */}
        <Text testID="status-main" style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
          {`main: ${value()}`}
        </Text>
        <Text testID="status-five" style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
          {`five: ${five()}`}
        </Text>

        {/* Resolver probes — enabled states (see the header's evidence
            boundary): the flexible set's colors. */}
        <Probe id="probe-active-indicator" color={navigationBarItemColors({ selected: true }).indicator} />
        <Probe id="probe-active-icon" color={navigationBarItemColors({ selected: true }).icon} />
        <Probe id="probe-active-label" color={navigationBarItemColors({ selected: true }).label} />
        <Probe id="probe-inactive-icon" color={navigationBarItemColors({ selected: false }).icon} />
        <Probe id="probe-inactive-label" color={navigationBarItemColors({ selected: false }).label} />
        <Probe id="probe-state-layer" color={navigationBarItemColors({ selected: true }).stateLayer} />
        <Probe id="probe-ripple" color={navigationBarItemColors({ selected: true }).ripple} />
        <Probe
          id="probe-hover-background"
          color={navigationBarItemColors({ selected: true }).hoverBackground}
        />
        <Probe
          id="probe-focus-background"
          color={navigationBarItemColors({ selected: true }).focusBackground}
        />

        {/* Resolver probes — the disabled treatment (androidx: the
            inactive content colors at 0.38, indicator undimmed even on a
            selected disabled item) */}
        <Probe id="probe-disabled-icon" color={navigationBarItemColors({ selected: false, disabled: true }).icon} />
        <Probe id="probe-disabled-label" color={navigationBarItemColors({ selected: false, disabled: true }).label} />
        <Probe
          id="probe-disabled-selected-indicator"
          color={navigationBarItemColors({ selected: true, disabled: true }).indicator}
        />
        <Probe
          id="probe-disabled-selected-icon"
          color={navigationBarItemColors({ selected: true, disabled: true }).icon}
        />
      </View>

      {/* The primary fixture: 4 destinations, the active icon pair on
          "Favorites", real selection */}
      <NavigationBar
        items={[
          { id: "home", label: "Home", icon: "home" },
          { id: "search", label: "Search", icon: "search" },
          { id: "favorites", label: "Favorites", icon: "favorite", activeIcon: "star" },
          { id: "alerts", label: "Alerts", icon: "bell" },
        ]}
        value={value()}
        onChange={(id) => value.set(id)}
        testID="nb"
      />

      {/* Five destinations (the hub's maximum): a badge slot, an
          alwaysShowLabel=false item and a disabled item. */}
      <NavigationBar
        items={[
          { id: "one", label: "One", icon: "home" },
          { id: "two", label: "Two", icon: "search" },
          { id: "three", label: "Three", icon: "mail", badge: <Badge count={3} /> },
          { id: "four", label: "Four", icon: "star", alwaysShowLabel: false },
          { id: "five", label: "Five", icon: "settings", disabled: true },
        ]}
        value={five()}
        onChange={(id) => five.set(id)}
        testID="nb5"
      />
    </View>
  );
}

mount(DemoApp);
