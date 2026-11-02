/**
 * Targeted validation for the token-stack navigation-drawer rebuild: the
 * baseline md.comp.navigation-drawer rows — every row with a channel is an
 * addressable component token under the hub's own name
 * (comp.navigationDrawer.* in ./navigation-drawer/tokens.ts; the deprecated
 * and channel-less rows are documented in ./navigation-drawer/tokens.json),
 * the three variants (modal / standard / dismissible), the anatomy entries
 * (headline, section label, divider, icon name|element, badge), the label
 * TYPOGRAPHY aggregate + the selected prominent weight, presses (positive
 * control FIRST), dismissal paths (scrim, escape, drag), the dark scheme,
 * and a theme-override fixture proving a column override reaches the REAL
 * label Text while the derived inset and a state-layer row stay live. Theme
 * values asserted here come from src/foundation/tokens/color.json — the test
 * fails if either the data pipeline or the baseline color data drifts.
 */

import { expect, open, test } from "nsh/test";

import { tokenPath } from "../../../src/foundation/material-theme";

import { componentTokenTree } from "../../../src/foundation/component-tokens";
import {
  NAVIGATION_DRAWER_TOKEN_NAME,
  NAVIGATION_DRAWER_TOKENS,
} from "../../../src/components/navigation-drawer/tokens";
import drawerData from "../../../src/components/navigation-drawer/tokens.json";
import { cornerRadius } from "../../../src/foundation/theme";

/** baseline data (src/foundation/tokens/color.json) values the assertions below pin to (spanStyle reports
 * `#rrggbbaa`; the baseline data stores 6-digit hex the engine normalizes). */
const LIGHT = {
  onSecondaryContainer: "#1d192bff",
  onSurfaceVariant: "#49454fff",
  secondaryContainer: "#e8def8ff",
  onSurface: "#1d1b20ff",
};
const DARK = {
  onSecondaryContainer: "#e8def8ff",
  onSurfaceVariant: "#cac4d0ff",
};

test("presses: the enabled modal drawer reports every destination before anything else is asserted", async () => {
  const app = await open("../../../playground/fixtures/navigation-drawer.tsx");
  await app.press("id:dx-open");
  await app.waitFor("id:mx-scrim");
  // Positive control first (checkbox false-pass precedent): an enabled
  // destination reports through onChange (its counter increments) and the
  // selection colors follow the press.
  await app.press("id:mx-item-starred");
  expect(app.texts()).toContain("1");
  expect(app.spanStyle("id:mx-item-starred >> text:Starred").color).toBe(LIGHT.onSecondaryContainer);
  expect(app.spanStyle("id:mx-item-inbox >> text:Inbox").color).toBe(LIGHT.onSurfaceVariant);
  await app.press("id:mx-item-inbox");
  expect(app.spanStyle("id:mx-item-inbox >> text:Inbox").color).toBe(LIGHT.onSecondaryContainer);
  expect(app.spanStyle("id:mx-item-starred >> text:Starred").color).toBe(LIGHT.onSurfaceVariant);
  // Selecting an item does NOT close a modal drawer (the caller owns
  // open — JSON behavior.dismissal): the scrim is still shown and no
  // dismiss event logged.
  expect(app.shows("id:mx-scrim")).toBe(true);
  expect(app.texts()).toContain("open");
});

test("dismissal: the scrim tap and Escape both take the onDismiss path", async () => {
  const app = await open("../../../playground/fixtures/navigation-drawer.tsx");
  // Scrim tap (the "outside press"):
  await app.press("id:dx-open");
  await app.waitFor("id:mx-scrim");
  await app.press("id:mx-scrim");
  expect(app.texts()).toContain("open|dismiss");
  await app.waitFor("id:mx-scrim", { state: "gone" });
  // Escape (modal + open only — the keymap when:"always" binding):
  await app.press("id:dx-open");
  await app.waitFor("id:mx-scrim");
  await app.keyboard.press("escape");
  expect(app.texts()).toContain("open|dismiss|open|dismiss");
  await app.waitFor("id:mx-scrim", { state: "gone" });
});

test("colors: the per-state rows — on-secondary-container active layers, on-surface inactive hover/focus, the inactive.pressed on-secondary-container RULING", async () => {
  const app = await open("../../../playground/fixtures/navigation-drawer.tsx");
  // Resolver probes (icons/pills are Canvas/Views — span-unreadable).
  expect(app.spanStyle("id:p-s-icon >> text:p-s-icon").color).toBe(LIGHT.onSecondaryContainer);
  expect(app.spanStyle("id:p-s-label >> text:p-s-label").color).toBe(LIGHT.onSecondaryContainer);
  expect(app.spanStyle("id:p-s-indicator >> text:p-s-indicator").color).toBe(LIGHT.secondaryContainer);
  expect(app.spanStyle("id:p-s-hover >> text:p-s-hover").color).toBe(LIGHT.onSecondaryContainer);
  expect(app.spanStyle("id:p-s-focus >> text:p-s-focus").color).toBe(LIGHT.onSecondaryContainer);
  expect(app.spanStyle("id:p-s-pressed >> text:p-s-pressed").color).toBe(LIGHT.onSecondaryContainer);
  // Inactive rows: on-surface-variant content; hover/focus layers darken
  // to on-surface (the drawer's own rows) while the PRESSED layer rides
  // on-secondary-container in BOTH states (drawerRulings.inactivePressedLayer).
  expect(app.spanStyle("id:p-u-icon >> text:p-u-icon").color).toBe(LIGHT.onSurfaceVariant);
  expect(app.spanStyle("id:p-u-label >> text:p-u-label").color).toBe(LIGHT.onSurfaceVariant);
  expect(app.spanStyle("id:p-u-hover >> text:p-u-hover").color).toBe(LIGHT.onSurface);
  expect(app.spanStyle("id:p-u-focus >> text:p-u-focus").color).toBe(LIGHT.onSurface);
  expect(app.spanStyle("id:p-u-pressed >> text:p-u-pressed").color).toBe(LIGHT.onSecondaryContainer);
  // The 12 content-darkening rows are live per-state leaves: inactive
  // hover/focus/pressed icon AND label read on-surface (hub table), while
  // the pressed STATE LAYER above stays the ruled on-secondary-container.
  for (const state of ["hover", "focus", "pressed"]) {
    expect(app.spanStyle(`id:p-u-${state}-icon >> text:p-u-${state}-icon`).color).toBe(LIGHT.onSurface);
    expect(app.spanStyle(`id:p-u-${state}-label >> text:p-u-${state}-label`).color).toBe(LIGHT.onSurface);
  }
  // Real spans agree with the resolver.
  await app.press("id:dx-open");
  await app.waitFor("id:mx-scrim");
  expect(app.spanStyle("id:mx-item-inbox >> text:Inbox").color).toBe(LIGHT.onSecondaryContainer);
  expect(app.spanStyle("id:mx-item-settings >> text:Settings").color).toBe(LIGHT.onSurfaceVariant);
});

test("content darkening: hovering the real inactive item reads its per-state label row", async () => {
  const app = await open("../../../playground/fixtures/navigation-drawer.tsx", { platform: "web" });
  const label = "id:dx-dock-item-settings >> text:Settings";
  expect(app.spanStyle(label).color).toBe(LIGHT.onSurfaceVariant);
  await app.hover("id:dx-dock-item-settings");
  await app.waitUntil(() => app.spanStyle(label).color === LIGHT.onSurface);
});

test("typescale: label-large rows — the selected label on the prominent weight, inactive on the baseline", async () => {
  const app = await open("../../../playground/fixtures/navigation-drawer.tsx");
  await app.press("id:dx-open");
  await app.waitFor("id:mx-scrim");
  const active = app.spanStyle("id:mx-item-inbox >> text:Inbox");
  expect(active.fontSize).toBe(14);
  expect(active.fontWeight).toBe(700);
  const inactive = app.spanStyle("id:mx-item-settings >> text:Settings");
  expect(inactive.fontSize).toBe(14);
  expect(inactive.fontWeight).toBe(500);
});

test("appearance: dark scheme re-resolves the reactive spans and probes", async () => {
  const app = await open("../../../playground/fixtures/navigation-drawer.tsx");
  await app.setColorScheme("dark");
  expect(app.spanStyle("id:p-s-label >> text:p-s-label").color).toBe(DARK.onSecondaryContainer);
  expect(app.spanStyle("id:p-u-label >> text:p-u-label").color).toBe(DARK.onSurfaceVariant);
  expect(app.spanStyle("id:p-u-pressed >> text:p-u-pressed").color).toBe(DARK.onSecondaryContainer);
  await app.press("id:dx-open");
  await app.waitFor("id:mx-scrim");
  expect(app.spanStyle("id:mx-item-inbox >> text:Inbox").color).toBe(DARK.onSecondaryContainer);
  expect(app.spanStyle("id:mx-item-settings >> text:Settings").color).toBe(DARK.onSurfaceVariant);
});

test("variants: the dismissible dock gates on open; the standard dock ignores it", async () => {
  const app = await open("../../../playground/fixtures/navigation-drawer.tsx");
  // Dismissible: open-gated (the hub's dismissible STANDARD drawer —
  // opened/closed by a menu icon; legacyDelta.variants records the
  // rename). Open by default, toggle hides it, toggle brings it back.
  expect(app.shows("id:dx-dock-item-inbox")).toBe(true);
  await app.press("id:dx-dock-toggle");
  expect(app.shows("id:dx-dock-item-inbox")).toBe(false);
  await app.press("id:dx-dock-toggle");
  expect(app.shows("id:dx-dock-item-inbox")).toBe(true);
  // Standard: permanently visible even with open={false} (the legacy
  // always-open dock, renamed per the spec).
  expect(app.shows("id:dx-std-item-inbox")).toBe(true);
  // Docks report presses too.
  await app.press("id:dx-std-item-starred");
  expect(app.spanStyle("id:dx-std-item-starred >> text:Starred").color).toBe(
    LIGHT.onSecondaryContainer,
  );
});

test("anatomy: headline row, section label, divider, element icon, badge and icon-less items all render", async () => {
  const app = await open("../../../playground/fixtures/navigation-drawer.tsx");
  // Headline: the hub headline rows (title-small, on-surface-variant).
  const headline = app.spanStyle("id:dx-rich >> text:Mail");
  expect(headline.fontSize).toBe(14);
  expect(headline.fontWeight).toBe(500);
  expect(headline.color).toBe(LIGHT.onSurfaceVariant);
  // Section label (same title-small treatment) + every entry type.
  expect(app.texts()).toContain("Labels");
  expect(app.shows("id:dx-rich-item-work")).toBe(true);
  expect(app.shows("id:rich-el-icon")).toBe(true);
  expect(app.shows("id:dx-rich-item-account")).toBe(true);
  // Badge slot (the Badge component's own count).
  expect(app.texts()).toContain("3");
  // The activeIcon pair applies on the selected item (work): its label
  // rides the active color.
  expect(app.spanStyle("id:dx-rich-item-work >> text:Work").color).toBe(
    LIGHT.onSecondaryContainer,
  );
});

test("dismissal: a leftward drag past the threshold closes the modal (pan-to-dismiss)", async () => {
  const app = await open("../../../playground/fixtures/navigation-drawer.tsx");
  await app.press("id:dx-open");
  await app.waitFor("id:mx-scrim");
  // Drag the sheet toward its anchoring (left) edge past
  // SWIPE_DISMISS_DISTANCE (0.4 × 360 = 144dp): 220dp qualifies.
  await app.drag("id:mx", { x: -220, y: 0 });
  expect(app.texts()).toContain("open|dismiss");
  await app.waitFor("id:mx-scrim", { state: "gone" });
});

test("geometry: every hub row is a token; the JSON keeps the non-token measurements", () => {
  const t = componentTokenTree(NAVIGATION_DRAWER_TOKENS, null, NAVIGATION_DRAWER_TOKEN_NAME);
  // md.comp.navigation-drawer.container.{width,height,shape}
  expect(t.container.width()).toBe(360);
  expect(t.container.height()).toBe("100%");
  expect(t.container.shape()).toBe("large");
  // End-corner shape: corner large of the 360dp basis = 16 ("0,16,16,0dp").
  expect(cornerRadius(t.container.shape(), t.container.width())).toBe(16);
  // md.comp.navigation-drawer.{standard,modal}.container.elevation
  expect(t.standard.container.elevation().dp).toBe(0);
  expect(t.modal.container.elevation().dp).toBe(1);
  // md.comp.navigation-drawer.active-indicator.* — the row IS the pill.
  expect(t.activeIndicator.height()).toBe(56);
  expect(t.activeIndicator.width()).toBe(336);
  expect(t.activeIndicator.shape()).toBe("full");
  // Indicator pill radius: corner full of the 56dp pill = 28.
  expect(cornerRadius(t.activeIndicator.shape(), t.activeIndicator.height())).toBe(28);
  // The hub publishes NO inset row: the measurements table's 12dp "Active
  // indicator padding" is DERIVED from the two rows above (the renderer's
  // own expression), so an override of either stays live.
  expect((t.container.width() - t.activeIndicator.width()) / 2).toBe(12);
  // md.comp.navigation-drawer.icon.size
  expect(t.icon.size()).toBe(24);
  // The non-token measurements stay in the JSON (hub measurements table +
  // androidx's item Row spacers).
  const c = drawerData.container;
  expect(c.elementSpace).toBe(0);
  expect(c.headlineBottomSpace).toBe(8);
  const item = drawerData.item as unknown as Record<string, number>;
  // Content inset: hub 28 = 12 inset + 16 leading; the symmetric 16 trailing
  // (androidxDelta.contentTrailingSpace records androidx's 24).
  expect(item.contentLeadingSpace).toBe(16);
  expect(item.contentTrailingSpace).toBe(16);
  expect((t.container.width() - t.activeIndicator.width()) / 2 + item.contentLeadingSpace).toBe(
    28,
  );
  expect(item.iconLabelSpace).toBe(12);
  expect(item.badgeGap).toBe(12);
});

test("typography: the label + headline TYPOGRAPHY rows derive their type from the columns", () => {
  const t = componentTokenTree(NAVIGATION_DRAWER_TOKENS, null, NAVIGATION_DRAWER_TOKEN_NAME);
  // md.comp.navigation-drawer.label-text.* = md.sys.typescale.label-large.
  expect(t.labelText.size()).toBe(14);
  expect(t.labelText.lineHeight()).toBe(20);
  expect(t.labelText.tracking()).toBe(0.1);
  expect(t.labelText.weight()).toBe(500);
  expect(t.labelText.font()).toBe(null);
  const label = t.labelText.type();
  expect(label.fontSize).toBe(14);
  expect(label.lineHeight).toBe(20);
  expect(label.fontWeight).toBe(500);
  // md.comp.navigation-drawer.active.label-text.weight =
  // label-large.weight.prominent (the sys emphasized weight).
  expect(t.active.labelText.weight()).toBe(700);
  // md.comp.navigation-drawer.headline.* = md.sys.typescale.title-small.
  expect(t.headline.size()).toBe(14);
  expect(t.headline.lineHeight()).toBe(20);
  expect(t.headline.weight()).toBe(500);
  expect(t.headline.type().fontSize).toBe(14);
  expect(t.headline.type().fontWeight).toBe(500);
});

test("colors: the hub rows are component tokens under the hub's own names", () => {
  // The VALUES are asserted through the fixture probes above (the evidence
  // boundary: a token has no value at module scope); the definition's paths
  // and default forms are the data pinned here.
  const tokens = componentTokenTree(NAVIGATION_DRAWER_TOKENS, null, NAVIGATION_DRAWER_TOKEN_NAME);
  expect(NAVIGATION_DRAWER_TOKEN_NAME).toBe("navigationDrawer");
  // The two sheet fills + their elevations.
  expect(tokenPath(tokens.standard.container.color)).toBe(
    "comp.navigationDrawer.standard.container.color",
  );
  expect(tokenPath(tokens.standard.container.elevation)).toBe(
    "comp.navigationDrawer.standard.container.elevation",
  );
  expect(tokenPath(tokens.modal.container.color)).toBe(
    "comp.navigationDrawer.modal.container.color",
  );
  // The androidx scrim extension rows.
  expect(tokenPath(tokens.scrim.color)).toBe("comp.navigationDrawer.scrim.color");
  expect(tokenPath(tokens.scrim.opacity)).toBe("comp.navigationDrawer.scrim.opacity");
  // The indicator + the content rows.
  expect(tokenPath(tokens.activeIndicator.color)).toBe("comp.navigationDrawer.activeIndicator.color");
  expect(tokenPath(tokens.active.icon.color)).toBe("comp.navigationDrawer.active.icon.color");
  expect(tokenPath(tokens.active.labelText.color)).toBe(
    "comp.navigationDrawer.active.labelText.color",
  );
  expect(tokenPath(tokens.active.labelText.weight)).toBe(
    "comp.navigationDrawer.active.labelText.weight",
  );
  expect(tokenPath(tokens.inactive.icon.color)).toBe(
    "comp.navigationDrawer.inactive.icon.color",
  );
  expect(tokenPath(tokens.inactive.labelText.color)).toBe(
    "comp.navigationDrawer.inactive.labelText.color",
  );
  // Every selection state owns its own state-layer COLOR row (the drawer's
  // inactive hover/focus rows are on-surface, its pressed row is the ruled
  // on-secondary-container), while the OPACITY rows sit once at the hub's
  // set-root names.
  for (const row of [tokens.active, tokens.inactive]) {
    expect(tokenPath(row.hover.stateLayer.color)).toMatch(
      /^comp\.navigationDrawer\.(active|inactive)\.hover\.stateLayer\.color$/,
    );
    expect(tokenPath(row.focus.stateLayer.color)).toMatch(
      /^comp\.navigationDrawer\.(active|inactive)\.focus\.stateLayer\.color$/,
    );
    expect(tokenPath(row.pressed.stateLayer.color)).toMatch(
      /^comp\.navigationDrawer\.(active|inactive)\.pressed\.stateLayer\.color$/,
    );
    for (const state of ["hover", "focus", "pressed"] as const) {
      expect(tokenPath(row[state].icon.color)).toBe(
        `comp.navigationDrawer.${row === tokens.active ? "active" : "inactive"}.${state}.icon.color`,
      );
      expect(tokenPath(row[state].labelText.color)).toBe(
        `comp.navigationDrawer.${row === tokens.active ? "active" : "inactive"}.${state}.labelText.color`,
      );
    }
  }
  for (const [state, row] of [
    ["hover", tokens.hover],
    ["focus", tokens.focus],
    ["pressed", tokens.pressed],
  ] as const) {
    expect(tokenPath(row.stateLayer.opacity)).toBe(
      `comp.navigationDrawer.${state}.stateLayer.opacity`,
    );
  }
  // The focus indicator ring rows (color live, the two lengths the
  // unpublished sys rows as addressable nulls).
  expect(tokenPath(tokens.focus.indicator.color)).toBe(
    "comp.navigationDrawer.focus.indicator.color",
  );
  expect(tokens.focus.indicator.thickness()).toBe(null);
  expect(tokens.focus.indicator.offset()).toBe(null);
  // Both TYPOGRAPHY rows: the aggregate + its columns are addressable.
  expect(tokenPath(tokens.labelText.type)).toBe("comp.navigationDrawer.labelText.type");
  expect(tokenPath(tokens.labelText.size)).toBe("comp.navigationDrawer.labelText.size");
  expect(tokenPath(tokens.headline.type)).toBe("comp.navigationDrawer.headline.type");
  expect(tokenPath(tokens.headline.color)).toBe("comp.navigationDrawer.headline.color");
  // Reference leaves are node-returning functions; the refinement below
  // pins that the sheet fills are still references (not baked values).
  const standard = (
    NAVIGATION_DRAWER_TOKENS.standard as {
      container: { color: unknown; elevation: unknown };
    }
  ).container;
  expect(typeof standard.color).toBe("function");
  expect(typeof standard.elevation).toBe("function");
  // The JSON keeps provenance/measurements/behavior only — no row values.
  const raw = drawerData as unknown as Record<string, unknown>;
  const container = raw.container as Record<string, unknown>;
  const item = raw.item as Record<string, unknown>;
  for (const key of [
    "width",
    "height",
    "shapeEnd",
    "standardElevation",
    "modalElevation",
    "itemInset",
  ]) {
    expect(key in container).toBe(false);
  }
  for (const key of [
    "iconSize",
    "indicatorHeight",
    "indicatorWidth",
    "indicatorShape",
    "labelTypeRole",
    "activeLabelEmphasized",
  ]) {
    expect(key in item).toBe(false);
  }
  expect("headline" in raw).toBe(false);
  expect("colors" in raw).toBe(false);
  // The rows with no slot are documented, not invented; the content
  // darkening rows are now real tokens (above), so they are not here.
  const notExposed = raw.notExposed as Record<string, unknown>;
  expect("contentDarkening" in notExposed).toBe(false);
  expect("largeBadgeLabel" in notExposed).toBe(true);
  const deprecated = raw.deprecated as Record<string, unknown>;
  expect("containerColor" in deprecated).toBe(true);
  expect("divider" in deprecated).toBe(true);
  expect("scrim" in deprecated).toBe(true);
});

test("a column override reaches the label Text; the derived inset and a state row stay live", async () => {
  const app = await open("../../../playground/fixtures/navigation-drawer-override.tsx");
  // The derived aggregate sees the overridden size …
  expect(app.texts()).toContain("17");
  // … and the REAL label spans carry it while the untouched columns stay at
  // their sys rows (label-large 14/20) and the selected item keeps the
  // active label weight row.
  const active = app.spanStyle("id:ndo-item-inbox >> text:Inbox");
  expect(active.fontSize).toBe(17);
  expect(active.fontWeight).toBe(700);
  const inactive = app.spanStyle("id:ndo-item-settings >> text:Settings");
  expect(inactive.fontSize).toBe(17);
  expect(inactive.fontWeight).toBe(500);
  // The derived item inset follows the overridden pill width:
  // (360 − 320)/2 = 20 (the renderer's own expression).
  expect(app.texts()).toContain("20");
  // One set-root state-layer opacity override composes at ITS row's alpha:
  // on-surface #1d1b20 @0.2 = #1d1b2033.
  expect(app.texts()).toContain("#1d1b2033");
});
