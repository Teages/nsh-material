/**
 * Targeted validation for the token-stack navigation-drawer rebuild: the
 * baseline md.comp.navigation-drawer rows (active label on-secondary-
 * container on the prominent weight, inactive on-surface-variant, the
 * inactive.pressed on-secondary-container ruling; the color tables are
 * md.comp.navigation-drawer.* component tokens in
 * ./navigation-drawer/tokens.ts, their shape pinned in the definition
 * test), per-variant geometry pinned against navigation-drawer.json's
 * non-color columns + the theme helpers, the three
 * variants (modal / standard / dismissible), the anatomy entries
 * (headline, section label, divider, icon name|element, badge), typescale,
 * presses (positive control FIRST), dismissal paths (scrim, escape, drag)
 * and the dark scheme. Theme values asserted here come from src/foundation/tokens/color.json —
 * the test fails if either the data pipeline or the baseline color data drifts.
 */

import { expect, open, test } from "nsh/test";

import { tokenPath } from "../../../src/foundation/material-theme";

import { componentTokenTree } from "../../../src/foundation/component-tokens";
import type { ComponentDefaults, Derive } from "../../../src/foundation/component-tokens";
import { NAVIGATION_DRAWER_TOKENS, type NavigationDrawerTokenContract } from "../../../src/components/navigation-drawer/tokens";
import drawerData from "../../../src/components/navigation-drawer/tokens.json";
import { cornerRadius, type CornerToken } from "../../../src/foundation/theme";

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
  // Real spans agree with the resolver.
  await app.press("id:dx-open");
  await app.waitFor("id:mx-scrim");
  expect(app.spanStyle("id:mx-item-inbox >> text:Inbox").color).toBe(LIGHT.onSecondaryContainer);
  expect(app.spanStyle("id:mx-item-settings >> text:Settings").color).toBe(LIGHT.onSurfaceVariant);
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

test("geometry: navigation-drawer.json pins the hub rows the renderer resolves through", () => {
  const c = drawerData.container;
  expect(c.width).toBe(360);
  expect(c.standardElevation).toBe("level0");
  expect(c.modalElevation).toBe("level1");
  expect(c.shapeEnd).toBe("large");
  // End-corner shape: corner large of the 360dp basis = 16.
  expect(cornerRadius(c.shapeEnd as CornerToken, c.width)).toBe(16);
  expect(c.itemInset).toBe(12);
  expect(c.elementSpace).toBe(0);
  const item = drawerData.item as unknown as {
    iconSize: number;
    indicatorHeight: number;
    indicatorShape: string;
    contentLeadingSpace: number;
    contentTrailingSpace: number;
    iconLabelSpace: number;
    labelTypeRole: string;
    activeLabelEmphasized: boolean;
  };
  expect(item.iconSize).toBe(24);
  expect(item.indicatorHeight).toBe(56);
  expect(item.indicatorShape).toBe("full");
  // Indicator pill radius: corner full of the 56dp pill = 28.
  expect(cornerRadius(item.indicatorShape as CornerToken, item.indicatorHeight)).toBe(28);
  // Content inset: hub 28 = 12 inset + 16 leading; the symmetric 16
  // trailing (androidxDelta.contentTrailingSpace records androidx's 24).
  expect(item.contentLeadingSpace).toBe(16);
  expect(item.contentTrailingSpace).toBe(16);
  expect(c.itemInset + item.contentLeadingSpace).toBe(28);
  expect(item.iconLabelSpace).toBe(12);
  expect(item.labelTypeRole).toBe("labelLarge");
  expect(item.activeLabelEmphasized).toBe(true);
  const headline = drawerData.headline as unknown as { typeRole: string };
  expect(headline.typeRole).toBe("titleSmall");
});

test("colors: the hub rows are component tokens now, including the inactive pressed ruling", () => {
  // The VALUES are asserted through the fixture probes above (the evidence
  // boundary: a token has no value at module scope); the definition's paths
  // and default forms are the data pinned here.
  const tokens = componentTokenTree(NAVIGATION_DRAWER_TOKENS, null, "navigation-drawer");
  expect(tokenPath(tokens.container.standard)).toBe("comp.navigation-drawer.container.standard");
  expect(tokenPath(tokens.container.modal)).toBe("comp.navigation-drawer.container.modal");
  expect(tokenPath(tokens.container.scrim)).toBe("comp.navigation-drawer.container.scrim");
  expect(tokenPath(tokens.item.indicator)).toBe("comp.navigation-drawer.item.indicator");
  expect(tokenPath(tokens.item.active.icon)).toBe("comp.navigation-drawer.item.active.icon");
  expect(tokenPath(tokens.item.active.label)).toBe("comp.navigation-drawer.item.active.label");
  // The drawer's OWN hover/focus rows (on-surface — darker than the
  // expressive rail's) and the ruled pressed row…
  expect(tokenPath(tokens.item.inactive.hoverLayer)).toBe(
    "comp.navigation-drawer.item.inactive.hoverLayer",
  );
  expect(tokenPath(tokens.item.inactive.focusLayer)).toBe(
    "comp.navigation-drawer.item.inactive.focusLayer",
  );
  expect(tokenPath(tokens.item.inactive.pressedLayer)).toBe(
    "comp.navigation-drawer.item.inactive.pressedLayer",
  );
  expect(tokenPath(tokens.headline)).toBe("comp.navigation-drawer.headline");
  // Reference leaves are node-returning functions; the scrim is an explicit
  // derive(...) (scrim @ 0.32, androidx ScrimDefaults).
  // The public type is the CONTRACT, so a nested group may be a whole
  // reference/derive; narrow to the inline defaults we wrote.
  type ItemDefaults = ComponentDefaults<NavigationDrawerTokenContract["item"]>;
  type StateDefaults = ComponentDefaults<NavigationDrawerTokenContract["item"]["inactive"]>;
  type ContainerDefaults = ComponentDefaults<NavigationDrawerTokenContract["container"]>;
  const itemTokens = NAVIGATION_DRAWER_TOKENS.item as ItemDefaults;
  const inactive = itemTokens.inactive as StateDefaults;
  const containerTokens = NAVIGATION_DRAWER_TOKENS.container as ContainerDefaults;
  expect(typeof itemTokens.indicator).toBe("function");
  expect(typeof inactive.pressedLayer).toBe("function");
  expect(typeof (containerTokens.scrim as Derive<string>).derive).toBe("function");
  // The JSON keeps the non-color columns only.
  const raw = drawerData as unknown as Record<string, unknown>;
  const container = raw.container as Record<string, unknown>;
  const item = raw.item as Record<string, unknown>;
  const headline = raw.headline as Record<string, unknown>;
  expect("standardColor" in container).toBe(false);
  expect("modalColor" in container).toBe(false);
  expect("scrimOpacity" in container).toBe(false);
  expect("activeIndicator" in item).toBe(false);
  expect("stateLayers" in item).toBe(false);
  expect("icon" in item).toBe(false);
  expect("color" in headline).toBe(false);
  expect("colors" in raw).toBe(false);
});
