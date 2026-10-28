/**
 * Test fixture for src/md3/navigation-rail.test.tsx — a screen exercising
 * the rebuilt navigation rail across collapsed (narrow/wide, header,
 * center alignment, label fade) and expanded (standard/modal) variants,
 * plus probe Texts bound to navigationRailItemColors (icons and
 * indicators draw on Canvas/Views, unreadable by spanStyle). Lives at the
 * repo root (like fab.demo.tsx) so the bundler applies the app's nsh.json
 * theme when tests open it.
 */

import { Scroll, Text, View, mount, signal } from "nsh";
import type { JSX } from "nsh";

import { Fab } from "./src/md3/fab";
import {
  NavigationRail,
  navigationRailItemColors,
  type NavigationRailItem,
  type NavigationRailOrientation,
} from "./src/md3/navigation-rail";

const ITEMS: NavigationRailItem[] = [
  // activeIcon exercises the filled/outlined pair fallback (no filled
  // variants exist in the procedural stroke set — check-circle stands in).
  { id: "inbox", label: "Inbox", icon: "mail" },
  { id: "starred", label: "Starred", icon: "star", activeIcon: "check-circle" },
  { id: "settings", label: "Settings", icon: "settings" },
];
const IDS = ITEMS.map((i) => i.id);

function Caption(props: { children: string }) {
  return <Text style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>{props.children}</Text>;
}

/** Press counter Text for one destination of one section. */
function Count(props: { id: string; counts: () => Record<string, number> }) {
  return (
    <Text testID={`c-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
      {props.counts()[props.id] ?? 0}
    </Text>
  );
}

/** Probe Texts bound to the colors resolver (light-scheme pins; the real
 * rail spans cover the reactive theme-switch assertions). */
function ProbeRow(props: { id: string; selected: boolean; orientation: NavigationRailOrientation }) {
  const c = () =>
    navigationRailItemColors({ selected: props.selected, orientation: props.orientation });
  const probe = (slot: string, color: () => string): JSX.Element => (
    <View testID={`p-${props.id}-${slot}`}>
      <Text style={{ fontSize: 14, lineHeight: 20, color: color() }}>
        {`p-${props.id}-${slot}`}
      </Text>
    </View>
  );
  return (
    <View style={{ flexDirection: "row", columnGap: 8 }}>
      {probe("icon", () => c().icon)}
      {probe("label", () => c().label)}
      {probe("indicator", () => c().indicator)}
      {probe("state", () => c().stateLayer)}
    </View>
  );
}

function NavigationRailDemoApp() {
  const v1 = signal("inbox");
  const v2 = signal("starred");
  const v3 = signal("inbox");
  const v5 = signal("inbox");
  const counts = signal<Record<string, number>>({});
  const fabCount = signal(0);
  const bump = (id: string) => counts.update((c) => ({ ...c, [id]: (c[id] ?? 0) + 1 }));

  return (
    <Scroll style={{ flex: 1, backgroundColor: "#ffffff" }}>
      <View style={{ flexDirection: "column", rowGap: 24, padding: 16 }}>
        {/* 1 — collapsed narrow (default): press counters + selection colors */}
        <Caption>Collapsed narrow (default)</Caption>
        <View style={{ flexDirection: "row", height: 300, columnGap: 16 }}>
          <NavigationRail
            items={ITEMS}
            value={v1()}
            onChange={(id) => {
              v1.set(id);
              bump(`s1-${id}`);
            }}
            testID="r1"
          />
          <View style={{ flexDirection: "column", rowGap: 8 }}>
            <Each of={IDS} key={(id) => id}>
              {(id) => <Count id={`s1-${id()}`} counts={() => counts()} />}
            </Each>
          </View>
        </View>

        {/* 2 — collapsed wide (96) with a header FAB slot. Row height 400:
            44 top space + 40 FAB + 40 header gap + 3×64 items + 2×4 gaps
            + 4 bottom must fit, or headless shown() clips the last label. */}
        <Caption>Collapsed wide + header FAB</Caption>
        <View style={{ flexDirection: "row", height: 400, columnGap: 16 }}>
          <NavigationRail
            items={ITEMS}
            value={v2()}
            onChange={(id) => {
              v2.set(id);
              bump(`s2-${id}`);
            }}
            width="wide"
            header={
              <Fab
                size="small"
                icon="add"
                accessibilityLabel="Compose"
                testID="r2-fab"
                onPress={() => fabCount.update((n) => n + 1)}
              />
            }
            testID="r2"
          />
          <View style={{ flexDirection: "column", rowGap: 8 }}>
            <Text testID="c-fab" style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
              {fabCount()}
            </Text>
          </View>
        </View>

        {/* 3 — expanded (standard): side-by-side items, label-large */}
        <Caption>Expanded standard</Caption>
        <View style={{ flexDirection: "row", height: 300, columnGap: 16 }}>
          <NavigationRail
            items={ITEMS}
            value={v3()}
            onChange={(id) => {
              v3.set(id);
              bump(`s3-${id}`);
            }}
            variant="expanded"
            testID="r3"
          />
          <View style={{ flexDirection: "column", rowGap: 8 }}>
            <Each of={IDS} key={(id) => id}>
              {(id) => <Count id={`s3-${id()}`} counts={() => counts()} />}
            </Each>
          </View>
        </View>

        {/* 4 — expanded modal styling (the caller hosts the overlay) */}
        <Caption>Expanded modal</Caption>
        <View style={{ flexDirection: "row", height: 300, columnGap: 16 }}>
          <NavigationRail items={ITEMS} value={v3()} variant="expanded" modal testID="r4" />
        </View>

        {/* 5 — center-aligned destination group */}
        <Caption>Center aligned</Caption>
        <View style={{ flexDirection: "row", height: 360, columnGap: 16 }}>
          <NavigationRail
            items={ITEMS}
            value={v5()}
            onChange={(id) => {
              v5.set(id);
              bump(`s5-${id}`);
            }}
            alignment="center"
            testID="r5"
          />
        </View>

        {/* 6 — labels hidden on unselected items */}
        <Caption>Labels only on selection</Caption>
        <View style={{ flexDirection: "row", height: 300, columnGap: 16 }}>
          <NavigationRail items={ITEMS} value={v1()} alwaysShowLabel={false} testID="r6" />
        </View>

        {/* Colors resolver probes (icon/indicator/state ride these, not the
            Canvas icons; labels also come from the real rail spans) */}
        <Caption>Item colors</Caption>
        <View style={{ flexDirection: "column", rowGap: 8 }}>
          <ProbeRow id="vs" selected orientation="vertical" />
          <ProbeRow id="vi" selected={false} orientation="vertical" />
          <ProbeRow id="hs" selected orientation="horizontal" />
          <ProbeRow id="hi" selected={false} orientation="horizontal" />
        </View>
      </View>
    </Scroll>
  );
}

mount(NavigationRailDemoApp);
