/**
 * Test fixture for src/md3/floating-toolbar.test.tsx — a screen
 * exercising the rebuilt FloatingToolbar: the controlled expand/collapse
 * cycle, item presses (onChange + onItemPress), selection pills, the
 * disabled gate, the vertical direction, the icon contract and presses.
 * Lives at the repo root (like button-group.demo.tsx) so the bundler
 * applies the app's nsh.json theme when tests open it.
 *
 * COLOR PROBES — EVIDENCE BOUNDARY + DEAD MECHANISM (coordinator ruling):
 * the probe Texts bind `floatingToolbarColors` — the component's own
 * resolver — so they verify the RESOLVER's values and reactivity only,
 * NOT the real item containers' rendered visuals. The headless engine
 * NEVER populates span backgroundColor (dead mechanism), so EVERY probed
 * color — content AND container — is encoded as a probe Text COLOR,
 * queried as `id:<id> >> text:<id>`. The item LABELS are real Text spans
 * of the real component (while expanded): spanStyle assertions against
 * `id:<item> >> text:<label>` DO read the rendered component. Container
 * pixels, the layout frames (64dp container, 48dp items, between-space)
 * and the animated morph remain pending the CDP runtime verification
 * wave (docs/tokens.md).
 *
 * The expand morph (LayoutAnimation) has no headless observation point
 * (the test API exposes no bounds/layout reads): the cycle below is
 * exercised END-TO-END through the controlled prop (labels enter/leave
 * the tree), and the spring projection is pinned from
 * floating-toolbar.json by the data test.
 */

import { Scroll, Text, View, mount, signal } from "nsh";

import { Icon } from "./src/md3/icon";
import {
  FloatingToolbar,
  floatingToolbarColors,
  type FloatingToolbarItem,
} from "./src/md3/floating-toolbar";

/** A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`). Container colors are carried as the TEXT
 * color (the dead-mechanism rule: span backgroundColor is never
 * populated headlessly). The `?? "#000000"` guard sits on the nullable
 * row shape; every probed container row here resolves to a fill by data
 * (pinned by the data test), so the fallback never renders. */
function Probe(props: { id: string; color: string }) {
  return (
    <View testID={props.id}>
      <Text
        style={{
          fontSize: 12,
          lineHeight: 16,
          color: props.color,
        }}
      >
        {props.id}
      </Text>
    </View>
  );
}

function FloatingToolbarDemoApp() {
  // The controlled expanded flag — the demo toggle flips it (the same
  // path a scroll-direction signal would drive).
  const expanded = signal(false);
  // Single-select reporting: the echo shows the last-pressed id.
  const selected = signal("share");
  // Momentary-action counting (onItemPress fires on EVERY enabled press).
  const presses = signal(0);
  // The vertical-direction toolbar.
  const vSelected = signal("like");
  // Disabled gating: "copy" ignores presses; the counter proves it.
  const disabledPresses = signal(0);
  // Named + element icons.
  const view = signal("day");

  const mainItems: FloatingToolbarItem[] = [
    { id: "share", label: "Share", icon: "share" },
    { id: "edit", label: "Edit", icon: "edit" },
    { id: "fav", label: "Save", icon: "favorite" },
    { id: "del", label: "Delete", icon: "delete" },
  ];

  return (
    <Scroll style={{ flex: 1, backgroundColor: "#ffffff" }}>
      <View style={{ flexDirection: "column", rowGap: 12, padding: 16 }}>
        {/* The expand/collapse toggle (caller-controlled `expanded`). */}
        <View
          role="button"
          testID="ft-expand"
          onPress={() => expanded.set(!expanded())}
          style={{ padding: 8, backgroundColor: "#eeeeee" }}
        >
          <Text testID="ft-expand-label" style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
            {expanded() ? "Collapse toolbar" : "Expand toolbar"}
          </Text>
        </View>
        <Text testID="c-expanded" style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
          {`Expanded: ${expanded()}`}
        </Text>

        {/* The main horizontal toolbar: labels appear while expanded,
            presses report through onChange AND onItemPress. */}
        <FloatingToolbar
          items={mainItems}
          expanded={expanded()}
          value={selected()}
          onChange={(id) => selected.set(id)}
          onItemPress={() => presses.update((n) => n + 1)}
          testID="ft-main"
        />
        <Text testID="c-selected" style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
          {`Selected: ${selected()}`}
        </Text>
        <Text testID="c-presses" style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
          {`Presses: ${presses()}`}
        </Text>

        {/* Vertical direction (VerticalFloatingToolbar). */}
        <FloatingToolbar
          items={[
            { id: "like", label: "Like", icon: "favorite" },
            { id: "star", label: "Star", icon: "star" },
          ]}
          expanded={expanded()}
          value={vSelected()}
          onChange={(id) => vSelected.set(id)}
          direction="vertical"
          testID="ft-v"
        />
        <Text testID="c-v-selected" style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
          {`V: ${vSelected()}`}
        </Text>

        {/* Disabled gating: "copy" ignores presses (its content draws
            the disabled tokens); the others still report. */}
        <FloatingToolbar
          items={[
            { id: "cut", label: "Cut", icon: "edit" },
            { id: "copy", label: "Copy", icon: "share" },
            { id: "select", label: "Select", icon: "check" },
          ]}
          expanded={expanded()}
          value="cut"
          disabledIds={["copy"]}
          onChange={(id) => disabledPresses.update((n) => n + 1)}
          testID="ft-disabled"
        />
        <Text testID="c-disabled-presses" style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
          {`Disabled presses: ${disabledPresses()}`}
        </Text>

        {/* Icon contract: named icons (component-sized/colored) plus one
            ELEMENT icon (the escape hatch — caller owns size and color). */}
        <FloatingToolbar
          items={[
            { id: "day", label: "Day", icon: "light-mode" },
            { id: "night", label: "Night", icon: "dark-mode" },
            {
              id: "custom",
              label: "Custom",
              icon: <Icon name="star" size={20} color="#7c4dff" />,
            },
          ]}
          expanded={expanded()}
          value={view()}
          onChange={(id) => view.set(id)}
          testID="ft-icon"
        />
        <Text testID="c-view" style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
          {`View: ${view()}`}
        </Text>

        {/* Resolver probes (see the header): content colors AND container
            fills, each as a probe Text COLOR. All reads are inline JSX
            expressions so the probes stay reactive across theme switches. */}
        <View style={{ flexDirection: "row", columnGap: 8 }}>
          <Probe
            id="probe-sel-content"
            color={floatingToolbarColors({ selected: true }).content}
          />
          <Probe
            id="probe-sel-container"
            color={floatingToolbarColors({ selected: true }).container ?? "#000000"}
          />
          <Probe id="probe-unsel-content" color={floatingToolbarColors({}).content} />
          <Probe
            id="probe-unsel-container"
            color={floatingToolbarColors({}).container ?? "#000000"}
          />
        </View>
        <View style={{ flexDirection: "row", columnGap: 8 }}>
          <Probe
            id="probe-sel-disabled-content"
            color={floatingToolbarColors({ selected: true, disabled: true }).content}
          />
          <Probe
            id="probe-unsel-disabled-content"
            color={floatingToolbarColors({ disabled: true }).content}
          />
          <Probe
            id="probe-sel-disabled-container"
            color={
              floatingToolbarColors({ selected: true, disabled: true }).container ?? "#000000"
            }
          />
          <Probe
            id="probe-unsel-disabled-container"
            color={floatingToolbarColors({ disabled: true }).container ?? "#000000"}
          />
          <Probe
            id="probe-unsel-state-layer"
            color={floatingToolbarColors({}).stateLayer}
          />
        </View>
      </View>
    </Scroll>
  );
}

mount(FloatingToolbarDemoApp);
