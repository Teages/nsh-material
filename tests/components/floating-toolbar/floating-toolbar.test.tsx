/**
 * Targeted validation for the token-stack FloatingToolbar rebuild: the
 * controlled expand/collapse cycle (labels enter/leave the tree), item
 * presses reported through onChange AND onItemPress, the selected pill's
 * real label colors, disabled gating, the vertical direction branch, the
 * icon contract (named + element), hub geometry/motion pinned from
 * floating-toolbar.json, the md.comp.floating-toolbar.* token DEFINITIONS
 * pinned shape-wise in ./floating-toolbar/tokens.ts, colors through the
 * component's own `floatingToolbarColors` resolver (probe fixtures, tree
 * passed in), and theme-switch reactivity.
 *
 * EVIDENCE BOUNDARY + DEAD MECHANISM (coordinator ruling): headless
 * color probes bound to the resolver verify the RESOLVER and its
 * reactivity, not the real item containers' rendered visuals — spanStyle
 * reads TEXT spans only, and the headless engine NEVER populates span
 * backgroundColor, so every probed color (content AND container) is
 * encoded as a probe Text COLOR and asserted via .color (zero
 * .backgroundColor reads in this file). The item LABELS are real
 * component spans while expanded, so the label-color and typescale
 * assertions below DO read the rendered component; container pixels and
 * the LAYOUT frames (64dp container, 48dp items, 4dp between-space, the
 * animated morph) remain pending the CDP runtime verification wave
 *. Theme values asserted here come from src/foundation/tokens/color.json —
 * the test fails if either the data pipeline or the baseline color data drifts.
 */

import { expect, open, test } from "nsh/test";

import ftData from "../../../src/components/floating-toolbar/tokens.json";
import { cornerRadius, typeStyle } from "../../../src/foundation/theme";
import { floatingToolbarColors, floatingToolbarOverflowCapacity } from "../../../src/components/floating-toolbar/index";
import {
  FLOATING_TOOLBAR_DISABLED_OPACITY,
  FLOATING_TOOLBAR_TOKENS,
} from "../../../src/components/floating-toolbar/tokens";

/** baseline data (src/foundation/tokens/color.json) light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; the baseline data stores 6-digit hex the engine
 * normalizes). */
const LIGHT = {
  surfaceContainer: "#f3edf7ff",
  onSurfaceVariant: "#49454fff",
  onSecondaryContainer: "#1d192bff",
  secondaryContainer: "#e8def8ff",
  // on-surface at the disabled content opacity 0.38:
  disabledContent: "#1d1b2061",
};
const DARK = {
  onSurfaceVariant: "#cac4d0ff",
  onSecondaryContainer: "#e8def8ff",
};

test("expand/collapse cycle: controlled prop reveals and removes the labels", async () => {
  const app = await open("../../../playground/fixtures/floating-toolbar.tsx");
  // Collapsed: the icons-only pill — no label spans in the tree.
  expect(app.texts()).toContain("Expanded: false");
  expect(app.texts()).not.toContain("Share");
  await app.press("id:ft-expand");
  await app.waitFor("text:Expanded: true");
  await app.waitFor("text:Share");
  expect(app.texts()).toContain("Edit");
  expect(app.texts()).toContain("Save");
  expect(app.texts()).toContain("Delete");
  // Collapse again: the labels leave the tree.
  await app.press("id:ft-expand");
  await app.waitFor("text:Expanded: false");
  await app.waitUntil(() => !app.texts().includes("Share"));
  expect(app.texts()).not.toContain("Delete");
});

test("item presses report through onChange (selection) and onItemPress (count)", async () => {
  const app = await open("../../../playground/fixtures/floating-toolbar.tsx");
  expect(app.texts()).toContain("Selected: share");
  expect(app.texts()).toContain("Presses: 0");
  await app.press("id:ft-main-edit");
  await app.waitFor("text:Selected: edit");
  await app.waitFor("text:Presses: 1");
  // Pressing the CURRENT one re-fires the action (momentary semantics):
  // the selection is idempotent but the press still counts.
  await app.press("id:ft-main-edit");
  await app.waitFor("text:Presses: 2");
  expect(app.texts()).toContain("Selected: edit");
});

test("selected pill: real labels re-color per the standard set", async () => {
  const app = await open("../../../playground/fixtures/floating-toolbar.tsx");
  await app.press("id:ft-expand");
  await app.waitFor("text:Share");
  // The selected item's label is on-secondary-container, the others
  // on-surface-variant (real spans of the real component, expanded).
  expect(app.spanStyle("id:ft-main-share >> text:Share").color).toBe(
    LIGHT.onSecondaryContainer,
  );
  expect(app.spanStyle("id:ft-main-edit >> text:Edit").color).toBe(
    LIGHT.onSurfaceVariant,
  );
  await app.press("id:ft-main-del");
  await app.waitFor("text:Selected: del");
  expect(app.spanStyle("id:ft-main-del >> text:Delete").color).toBe(
    LIGHT.onSecondaryContainer,
  );
  expect(app.spanStyle("id:ft-main-share >> text:Share").color).toBe(
    LIGHT.onSurfaceVariant,
  );
});

test("disabled gating: presses are swallowed and the disabled tokens show", async () => {
  const app = await open("../../../playground/fixtures/floating-toolbar.tsx");
  await app.press("id:ft-expand");
  await app.waitFor("text:Copy");
  // The disabled item is not pressable...
  expect(app.enabled("id:ft-disabled-copy")).toBe(false);
  await expect(() => app.press("id:ft-disabled-copy")).rejects.toThrow();
  expect(app.texts()).toContain("Disabled presses: 0");
  // ...and its label carries the disabled content color (on-surface
  // @0.38 — the standard set's disabled rows) while the enabled
  // selected one keeps the selected content color.
  expect(app.spanStyle("id:ft-disabled-copy >> text:Copy").color).toBe(
    LIGHT.disabledContent,
  );
  expect(app.spanStyle("id:ft-disabled-cut >> text:Cut").color).toBe(
    LIGHT.onSecondaryContainer,
  );
  // Enabled items of the disabled group still report.
  await app.press("id:ft-disabled-select");
  await app.waitFor("text:Disabled presses: 1");
});

test("vertical direction: presses land and selection reports", async () => {
  const app = await open("../../../playground/fixtures/floating-toolbar.tsx");
  expect(app.texts()).toContain("V: like");
  await app.press("id:ft-v-star");
  await app.waitFor("text:V: star");
  // The vertical toolbar's labels follow the same controlled expanded
  // flag (shared by every toolbar in the fixture).
  await app.press("id:ft-expand");
  await app.waitFor("text:Star");
});

test("resolver probes: selected/unselected/disabled colors per floating-toolbar.json", async () => {
  const app = await open("../../../playground/fixtures/floating-toolbar.tsx");
  // EVIDENCE BOUNDARY + DEAD MECHANISM: these probes read the
  // component's own `floatingToolbarColors` resolver — the resolver +
  // data, not the real item nodes (see the fixture header) — and every
  // color is encoded as a probe Text COLOR (span backgroundColor is
  // never populated headlessly).
  expect(app.spanStyle("id:probe-sel-content >> text:probe-sel-content").color).toBe(
    LIGHT.onSecondaryContainer,
  );
  // The selected container fill (secondary-container) and the unselected
  // container fill (surface-container — the standard set applies the
  // toolbar's own role to unselected buttons), carried by probe COLORS.
  expect(app.spanStyle("id:probe-sel-container >> text:probe-sel-container").color).toBe(
    LIGHT.secondaryContainer,
  );
  expect(app.spanStyle("id:probe-unsel-container >> text:probe-unsel-container").color).toBe(
    LIGHT.surfaceContainer,
  );
  expect(app.spanStyle("id:probe-unsel-content >> text:probe-unsel-content").color).toBe(
    LIGHT.onSurfaceVariant,
  );
  // Disabled content is on-surface @0.38 in BOTH selection states; the
  // container keeps its per-state fill (no disabled container row), so
  // the disabled container probes read the same fills as their
  // selection states.
  expect(
    app.spanStyle("id:probe-sel-disabled-content >> text:probe-sel-disabled-content")
      .color,
  ).toBe(LIGHT.disabledContent);
  expect(
    app.spanStyle("id:probe-unsel-disabled-content >> text:probe-unsel-disabled-content")
      .color,
  ).toBe(LIGHT.disabledContent);
  expect(
    app.spanStyle("id:probe-sel-disabled-container >> text:probe-sel-disabled-container")
      .color,
  ).toBe(LIGHT.secondaryContainer);
  expect(
    app.spanStyle("id:probe-unsel-disabled-container >> text:probe-unsel-disabled-container")
      .color,
  ).toBe(LIGHT.surfaceContainer);
  // The state layer rides the content color (on-surface-variant
  // unselected — the corrected layer color, see the JSON's sourceNote).
  expect(app.spanStyle("id:probe-unsel-state-layer >> text:probe-unsel-state-layer").color).toBe(
    LIGHT.onSurfaceVariant,
  );
});

test("theme switching: the resolver is reactive to the system appearance", async () => {
  const app = await open("../../../playground/fixtures/floating-toolbar.tsx");
  expect(app.spanStyle("id:probe-sel-content >> text:probe-sel-content").color).toBe(
    LIGHT.onSecondaryContainer,
  );
  expect(app.spanStyle("id:probe-unsel-content >> text:probe-unsel-content").color).toBe(
    LIGHT.onSurfaceVariant,
  );
  await app.setColorScheme("dark");
  await app.waitUntil(
    () =>
      app.spanStyle("id:probe-sel-content >> text:probe-sel-content").color ===
      DARK.onSecondaryContainer,
  );
  await app.waitUntil(
    () =>
      app.spanStyle("id:probe-unsel-content >> text:probe-unsel-content").color ===
      DARK.onSurfaceVariant,
  );
  await app.setColorScheme("light");
  await app.waitUntil(
    () =>
      app.spanStyle("id:probe-sel-content >> text:probe-sel-content").color ===
      LIGHT.onSecondaryContainer,
  );
});

test("icon contract: named + element icons render (Canvas) and presses land", async () => {
  const app = await open("../../../playground/fixtures/floating-toolbar.tsx");
  // Icon slots draw on Canvas (unreadable by spanStyle) — the contract
  // check is that they render (named AND the caller-built element) and
  // presses still land.
  await app.press("id:ft-icon-night");
  await app.waitFor("text:View: night");
  await app.press("id:ft-icon-custom");
  await app.waitFor("text:View: custom");
  await app.press("id:ft-icon-day");
  await app.waitFor("text:View: day");
});

test("label typescale: expanded labels render label-md (12/500)", async () => {
  const app = await open("../../../playground/fixtures/floating-toolbar.tsx");
  await app.press("id:ft-expand");
  await app.waitFor("text:Share");
  const s = app.spanStyle("id:ft-main-share >> text:Share");
  expect(s.fontSize).toBe(typeStyle("labelMedium").fontSize);
  expect(s.fontSize).toBe(12);
  expect(s.fontWeight).toBe(500);
});

test("data: floating-toolbar.json pins the non-color hub tokens (geometry, motion, notExposed)", () => {
  const container = ftData.container as unknown as {
    crossSize: number;
    contentPadding: number;
    betweenSpace: number;
    shape: string;
    elevation: string;
    externalSpace: { horizontal: number; vertical: number };
  };
  // md.comp.toolbar.floating: 64dp cross-size, 8dp content padding
  // (androidx ContentPadding), 4dp between-space, corner-full, level3.
  expect(container.crossSize).toBe(64);
  expect(container.contentPadding).toBe(8);
  expect(container.betweenSpace).toBe(4);
  expect(container.shape).toBe("full");
  expect(container.elevation).toBe("level3");
  // Positioning guidance (16dp horizontal / 24dp vertical margins).
  expect(container.externalSpace.horizontal).toBe(16);
  expect(container.externalSpace.vertical).toBe(24);
  // Radii math: corner-full = half the min side.
  expect(cornerRadius(container.shape as Parameters<typeof cornerRadius>[0], container.crossSize)).toBe(32);

  const items = ftData.items as unknown as {
    iconSize: number;
    cell: number;
    shape: string;
    typeRole: string;
    expandedIconLabelSpace: number;
    expandedPadding: number;
    expandedStackSpace: number;
  };
  // 24dp icons in 48dp corner-full pills (androidx ContentPadding kdoc
  // + hub accessibility min target + no-square-buttons guidance).
  expect(items.iconSize).toBe(24);
  expect(items.cell).toBe(48);
  expect(items.shape).toBe("full");
  expect(cornerRadius(items.shape as Parameters<typeof cornerRadius>[0], items.cell)).toBe(24);
  // Expanded labeled metrics (hub-silent house projections, recorded).
  expect(items.typeRole).toBe("labelMedium");
  expect(items.expandedIconLabelSpace).toBe(8);
  expect(items.expandedPadding).toBe(8);
  expect(items.expandedStackSpace).toBe(4);

  // The applied color tables are component tokens now (see the token
  // definition test below) — the JSON carries no color column any more.
  expect("color" in ftData).toBe(false);
  expect("containerColor" in container).toBe(false);

  // Motion: the fastSpatial projection of the expand morph (androidx
  // animationSpec() = FastSpatial; the button-group mapping numbers).
  const motion = ftData.motion as unknown as {
    expandMorph: {
      spring: string;
      springDamping: number;
      springDurationMs: number;
      labelFade: { property: string; status: string };
    };
    scrollBehavior: { status: string };
  };
  expect(motion.expandMorph.spring).toBe("fastSpatial");
  expect(motion.expandMorph.springDamping).toBe(0.9);
  expect(motion.expandMorph.springDurationMs).toBe(250);
  expect(motion.expandMorph.labelFade.property).toBe("opacity");
  expect(motion.expandMorph.labelFade.status).toContain("applied");
  // scrollBehavior/exit directions stay caller-driven (notExposed).
  expect(motion.scrollBehavior.status).toContain("notExposed");

  // The notExposed sets are transcribed, not wired: vibrant colorway +
  // the FAB set (API unchanged).
  const notExposed = ftData.notExposed as unknown as Record<string, unknown>;
  expect("vibrantColorway" in notExposed).toBe(true);
  expect("fabSet" in notExposed).toBe(true);

  // Behavior + provenance pins.
  expect(ftData.source.hub).toContain("toolbars/");
});

test("token definitions: the color tables are component tokens whose paths are the override keys", () => {
  // The definition is pure data — walkable without a mounted app (the
  // component-tokens.test.tsx pattern). Every leaf's VALUE (a role or an
  // alpha layer) resolves only inside a mounted app, so the values are
  // probed through the fixture above; here the definition is pinned
  // shape-wise.
  const paths: string[] = [];
  const leafKinds: Record<string, string> = {};
  const kind = (value: unknown): string =>
    typeof value === "function"
      ? "reference"
      : value !== null && typeof value === "object" && "derive" in value
        ? "derive"
        : "literal";
  const walk = (group: Record<string, unknown>, prefix: string[]) => {
    for (const key of Object.keys(group)) {
      const value = group[key];
      if (value !== null && typeof value === "object" && !("derive" in value)) {
        walk(value as Record<string, unknown>, [...prefix, key]);
      } else {
        const path = prefix.concat(key).join(".");
        paths.push(path);
        leafKinds[path] = kind(value);
      }
    }
  };
  walk(FLOATING_TOOLBAR_TOKENS as Record<string, unknown>, [
    "comp",
    "floating-toolbar",
  ]);
  // The standard set's applied rows: toolbar fill, both item states (each
  // with container/content/stateLayer) and the disabled content.
  expect(paths.sort()).toEqual([
    "comp.floating-toolbar.container",
    "comp.floating-toolbar.disabled.content",
    "comp.floating-toolbar.disabled.opacity",
    "comp.floating-toolbar.selected.container",
    "comp.floating-toolbar.selected.content",
    "comp.floating-toolbar.selected.stateLayer",
    "comp.floating-toolbar.unselected.container",
    "comp.floating-toolbar.unselected.content",
    "comp.floating-toolbar.unselected.stateLayer",
  ]);
  // Role rows stay references (live, themed at read time); the disabled
  // content is the on-surface @0.38 derivation; the element-icon fade is
  // the plain 0.38 literal.
  for (const path of [
    "comp.floating-toolbar.container",
    "comp.floating-toolbar.unselected.container",
    "comp.floating-toolbar.selected.container",
    "comp.floating-toolbar.unselected.content",
    "comp.floating-toolbar.selected.content",
    "comp.floating-toolbar.unselected.stateLayer",
    "comp.floating-toolbar.selected.stateLayer",
  ]) {
    expect(leafKinds[path]).toBe("reference");
  }
  expect(leafKinds["comp.floating-toolbar.disabled.content"]).toBe("derive");
  expect(leafKinds["comp.floating-toolbar.disabled.opacity"]).toBe("literal");
  const def = FLOATING_TOOLBAR_TOKENS as unknown as {
    disabled: { content: unknown; opacity: number };
  };
  expect(def.disabled.opacity).toBe(0.38);
  expect(def.disabled.opacity).toBe(FLOATING_TOOLBAR_DISABLED_OPACITY);
  // No disabled container row exists (the item keeps its per-state fill) —
  // the resolver returns the enabled row's fill, pinned by the probes.
  expect("container" in (def.disabled as unknown as Record<string, unknown>)).toBe(false);
});

test("data pins: the overflow rule (menu in the trailing slot) is transcribed field-wise", () => {
  const overflow = (ftData as unknown as { overflow: { menu: string; source: string } }).overflow;
  // guidelines.md:173 "If more actions are needed, use an overflow menu",
  // :326 "put them in an overflow menu in the trailing slot".
  expect(overflow.menu).toContain("overflow menu");
  expect(overflow.source).toContain("put them in an overflow menu in the trailing slot");
});

test("overflow capacity: the measured run decides how many trailing actions move into the menu", () => {
  // The pure resolver behind overflow:"menu" (48dp cells, 4dp
  // between-space, 8dp padding, 48dp trigger):
  // - 168dp fits three actions with no trigger (3*48+2*4+16 = 168);
  // - 180dp cannot fit four (220) -> two visible + trigger (2*48+2*4+48+16
  //   = 168), the trailing two move into the menu;
  // - 200dp also fits two visible + trigger (220 would need all four), so
  //   the trailing three of five hide;
  // - 150dp fits one visible + trigger (48+4+48+16 = 116).
  expect(
    floatingToolbarOverflowCapacity({
      count: 3,
      available: 168,
      itemMain: 48,
      overflowMain: 48,
      betweenSpace: 4,
      padding: 8,
    }),
  ).toBe(3);
  expect(
    floatingToolbarOverflowCapacity({
      count: 4,
      available: 180,
      itemMain: 48,
      overflowMain: 48,
      betweenSpace: 4,
      padding: 8,
    }),
  ).toBe(2);
  expect(
    floatingToolbarOverflowCapacity({
      count: 5,
      available: 200,
      itemMain: 48,
      overflowMain: 48,
      betweenSpace: 4,
      padding: 8,
    }),
  ).toBe(2);
  expect(
    floatingToolbarOverflowCapacity({
      count: 5,
      available: 150,
      itemMain: 48,
      overflowMain: 48,
      betweenSpace: 4,
      padding: 8,
    }),
  ).toBe(1);
  // No measurement yet: nothing is hidden (the mode waits for onLayout).
  expect(
    floatingToolbarOverflowCapacity({
      count: 5,
      available: 0,
      itemMain: 48,
      overflowMain: 48,
      betweenSpace: 4,
      padding: 8,
    }),
  ).toBe(5);
});

test("floating overflow horizontal: measured frame clamps, hidden actions stay reachable through the menu", async () => {
  const app = await open("../../../playground/fixtures/floating-toolbar.tsx");
  // Real onLayout frame caption (not a prop): the 200dp maxSize leaves
  // two of five actions visible + the 48dp trigger; the pill hugs that
  // content (168 = 16 padding + 2*48 + 2*4 gaps + 48 trigger) and stays
  // 64 high.
  await app.waitUntil(() =>
    app.texts().some((t) => t.startsWith("Overflow H hidden: 3 frame ")),
  );
  const frame = app.texts().find((t) => t.startsWith("Overflow H hidden: 3 frame ")) ?? "";
  expect(frame.endsWith("168x64")).toBe(true);
  expect(app.shows("id:ft-overflow-h-h1")).toBe(true);
  expect(app.shows("id:ft-overflow-h-h2")).toBe(true);
  expect(app.shows("id:ft-overflow-h-h3")).toBe(false);
  expect(app.shows("id:ft-overflow-h-overflow")).toBe(true);
  await app.press("id:ft-overflow-h-overflow-button");
  await app.waitFor("id:ft-overflow-h-overflow-menu");
  expect(app.texts()).toContain("Five");
  // The last action is reachable through the overflow menu and reports
  // through the same onChange path as a visible row.
  await app.press("id:ft-overflow-h-overflow-menu-h5");
  await app.waitUntil(() =>
    app.texts().some((t) => t.startsWith("Scroll H frame") && t.endsWith("selected h5")),
  );
  await app.waitFor("id:ft-overflow-h-overflow-menu", { state: "gone" });
});

test("floating overflow vertical: the short container hides the trailing actions but keeps them pressable", async () => {
  const app = await open("../../../playground/fixtures/floating-toolbar.tsx");
  // 150dp available: one 48dp action + 48dp trigger (48 + 4 + 48 + 16 =
  // 116 high), 64 wide.
  await app.waitUntil(() =>
    app.texts().some((t) => t.startsWith("Overflow V hidden: 4 frame ")),
  );
  const frame = app.texts().find((t) => t.startsWith("Overflow V hidden: 4 frame ")) ?? "";
  expect(frame.endsWith("64x116")).toBe(true);
  expect(app.shows("id:ft-overflow-v-v1")).toBe(true);
  expect(app.shows("id:ft-overflow-v-v2")).toBe(false);
  await app.press("id:ft-overflow-v-overflow-button");
  await app.waitFor("id:ft-overflow-v-overflow-menu");
  await app.press("id:ft-overflow-v-overflow-menu-v5");
  await app.waitUntil(() =>
    app.texts().some((t) => t.startsWith("Scroll H frame") && t.endsWith("selected v5")),
  );
});

test("floating scroll horizontal: content exceeds the measured run and the native Scroll reveals the last action", async () => {
  const app = await open("../../../playground/fixtures/floating-toolbar.tsx");
  await app.waitUntil(() => app.texts().some((t) => t.startsWith("Scroll H frame ")));
  const frame = app.texts().find((t) => t.startsWith("Scroll H frame ")) ?? "";
  expect(frame.includes("x64")).toBe(true);
  // The toolbar rides a horizontal Scroll at the capped 180dp run; the
  // last action is outside the viewport until the user scrolls.
  await app.scroll("id:ft-scroll-h-scroller", 220);
  await app.press("id:ft-scroll-h-s6");
  await app.waitUntil(() =>
    app.texts().some((t) => t.startsWith("Scroll H frame") && t.endsWith("selected s6")),
  );
});

test("floating scroll vertical: the short run scrolls and exposes the last action", async () => {
  const app = await open("../../../playground/fixtures/floating-toolbar.tsx");
  await app.waitUntil(() => app.texts().some((t) => t.startsWith("Scroll V frame ")));
  const frame = app.texts().find((t) => t.startsWith("Scroll V frame ")) ?? "";
  expect(frame.startsWith("Scroll V frame 64x")).toBe(true);
  await app.scroll("id:ft-scroll-v-scroller", 220);
  await app.press("id:ft-scroll-v-t6");
  await app.waitUntil(() =>
    app.texts().some((t) => t.startsWith("Scroll H frame") && t.endsWith("selected t6")),
  );
});

test("platforms: android (native ripple) and web (ink) both render and press", async () => {
  const android = await open("../../../playground/fixtures/floating-toolbar.tsx", { platform: "android" });
  await android.press("id:ft-main-edit");
  await android.waitFor("text:Selected: edit");

  const web = await open("../../../playground/fixtures/floating-toolbar.tsx", { platform: "web" });
  await web.press("id:ft-main-del");
  await web.waitFor("text:Selected: del");
  await web.hover("id:ft-main-share"); // hover state layer path must not throw
});
