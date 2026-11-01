/**
 * Targeted validation for the token-stack NavigationBar rebuild (the
 * flexible md.comp.nav-bar sets): the real label spans (colors +
 * label-medium), selection behavior with an ENABLED positive control
 * before any disabled assertion (false-pass guard), the resolver probes
 * for the View/Canvas colors (pill, container, icons — spanStyle cannot
 * read those), light/dark re-resolution, the JSON geometry pins, the
 * md.comp.navigation-bar.* token-definition pins and the additive per-item
 * capabilities (badge slot, alwaysShowLabel, disabled).
 * The short-bar wave (2026-10-30) adds the horizontal-item set
 * (iconPosition "start") + centered arrangement pins and its label-color
 * resolver rows. Theme values asserted here come from src/foundation/tokens/color.json — the
 * test fails if either the data pipeline or the baseline color data drifts.
 */

import { expect, open, test } from "nsh/test";

import { tokenPath } from "../../../src/foundation/material-theme";

import { componentTokenTree } from "../../../src/foundation/component-tokens";
import type { ComponentDefaults, Derive } from "../../../src/foundation/component-tokens";
import { type CornerToken, cornerRadius, typeStyle } from "../../../src/foundation/theme";
import { navigationBarCenteredArrangement } from "../../../src/components/navigation-bar/index";
import { NAVIGATION_BAR_TOKENS, type NavigationBarTokenContract } from "../../../src/components/navigation-bar/tokens";
import navData from "../../../src/components/navigation-bar/tokens.json";

/** baseline data (src/foundation/tokens/color.json) values the assertions below pin to (spanStyle reports
 * `#rrggbbaa`; the baseline data stores 6-digit hex the engine normalizes). */
const LIGHT = {
  secondary: "#625b71ff",
  secondaryContainer: "#e8def8ff",
  onSecondaryContainer: "#1d192bff",
  onSurfaceVariant: "#49454fff",
};
const DARK = {
  secondary: "#ccc2dcff",
  secondaryContainer: "#4a4458ff",
  onSecondaryContainer: "#e8def8ff",
  onSurfaceVariant: "#cac4d0ff",
};

test("selection: an ENABLED item reports through onPress before any disabled test (false-pass guard)", async () => {
  const app = await open("../../../playground/fixtures/navigation-bar.tsx");
  expect(app.texts()).toContain("main: home");
  await app.press("id:nb-search");
  expect(app.texts()).toContain("main: search");
  await app.press("id:nb-home");
  expect(app.texts()).toContain("main: home");
});

test("labels: the real spans carry the flexible-set colors at the label-medium typescale", async () => {
  const app = await open("../../../playground/fixtures/navigation-bar.tsx");
  // active label-text.color = md.sys.color.secondary (flexible set; the
  // baseline on-surface row is deprecated) — #625b71 light
  const active = app.spanStyle("id:nb >> text:Home");
  expect(active.color).toBe(LIGHT.secondary);
  // inactive = on-surface-variant — #49454f light
  const inactive = app.spanStyle("id:nb >> text:Search");
  expect(inactive.color).toBe(LIGHT.onSurfaceVariant);
  // md.comp.nav-bar.item.vertical.label-text.font = label-medium (12/16, w500)
  expect(active.fontSize).toBe(12);
  expect(active.fontWeight).toBe(500);
});

test("selection swaps the real label colors with the selection", async () => {
  const app = await open("../../../playground/fixtures/navigation-bar.tsx");
  await app.press("id:nb-search");
  expect(app.spanStyle("id:nb >> text:Search").color).toBe(LIGHT.secondary);
  expect(app.spanStyle("id:nb >> text:Home").color).toBe(LIGHT.onSurfaceVariant);
});

test("resolver probes: the enabled state rows resolve through the theme (light)", async () => {
  const app = await open("../../../playground/fixtures/navigation-bar.tsx");
  const at = (id: string) => app.spanStyle(`id:${id} >> text:${id}`).color;
  // indicator = secondary-container
  expect(at("probe-active-indicator")).toBe(LIGHT.secondaryContainer);
  // active icon = on-secondary-container; inactive = on-surface-variant
  expect(at("probe-active-icon")).toBe(LIGHT.onSecondaryContainer);
  expect(at("probe-inactive-icon")).toBe(LIGHT.onSurfaceVariant);
  // labels through the resolver (matches the real spans above)
  expect(at("probe-active-label")).toBe(LIGHT.secondary);
  expect(at("probe-inactive-label")).toBe(LIGHT.onSurfaceVariant);
  // every state layer (both item states) = on-secondary-container
  expect(at("probe-state-layer")).toBe(LIGHT.onSecondaryContainer);
  // pressed feedback = the layer at the pressed alpha: #1d192b @0.10
  expect(at("probe-ripple")).toBe("#1d192b1a");
  // hover/focus flat blends over the surface-container bar (#f3edf7) —
  // 8-digit like every other probe (opaque = alpha ff)
  expect(at("probe-hover-background")).toBe("#e2dce7ff");
  expect(at("probe-focus-background")).toBe("#ded8e3ff");
});

test("appearance: the probes re-resolve under the dark scheme", async () => {
  const app = await open("../../../playground/fixtures/navigation-bar.tsx");
  await app.setColorScheme("dark");
  const at = (id: string) => app.spanStyle(`id:${id} >> text:${id}`).color;
  expect(at("probe-active-indicator")).toBe(DARK.secondaryContainer);
  expect(at("probe-active-icon")).toBe(DARK.onSecondaryContainer);
  expect(at("probe-inactive-icon")).toBe(DARK.onSurfaceVariant);
  expect(at("probe-active-label")).toBe(DARK.secondary);
  expect(at("probe-ripple")).toBe("#e8def81a");
  // blends over the dark surface-container (#211f26) — 8-digit, opaque
  expect(at("probe-hover-background")).toBe("#312e37ff");
  expect(at("probe-focus-background")).toBe("#35323bff");
  // the real labels follow too
  expect(app.spanStyle("id:nb >> text:Home").color).toBe(DARK.secondary);
});

test("disabled: the positive control reports first, the disabled item rejects presses", async () => {
  const app = await open("../../../playground/fixtures/navigation-bar.tsx");
  // positive control: an enabled item of the SAME bar reports
  await app.press("id:nb5-two");
  expect(app.texts()).toContain("five: two");
  // the disabled item is inert
  expect(app.enabled("id:nb5-five")).toBe(false);
  await expect(() => app.press("id:nb5-five")).rejects.toThrow();
  expect(app.texts()).toContain("five: two");
});

test("disabled: the androidx treatment (content at 0.38, indicator undimmed)", async () => {
  const app = await open("../../../playground/fixtures/navigation-bar.tsx");
  const at = (id: string) => app.spanStyle(`id:${id} >> text:${id}`).color;
  // no hub rows exist — androidx dims the UNSELECTED content colors to
  // 0.38 for selected and unselected disabled items alike
  expect(at("probe-disabled-icon")).toBe("#49454f61");
  expect(at("probe-disabled-label")).toBe("#49454f61");
  expect(at("probe-disabled-selected-icon")).toBe("#49454f61");
  // the indicator keeps its undimmed color on a selected disabled item
  expect(at("probe-disabled-selected-indicator")).toBe(LIGHT.secondaryContainer);
});

test("badge slot: a badge element renders inside the item (icon anatomy position)", async () => {
  const app = await open("../../../playground/fixtures/navigation-bar.tsx");
  // the badge is a caller element (md.comp.badge.* via ./badge) — its
  // count text is a real span on the bar
  expect(app.texts()).toContain("3");
});

test("alwaysShowLabel=false: the unselected label unmounts and mounts on selection", async () => {
  const app = await open("../../../playground/fixtures/navigation-bar.tsx");
  // "Four" starts unselected (the bar's value is "one") — no label
  expect(app.texts()).not.toContain("Four");
  await app.press("id:nb5-four");
  expect(app.texts()).toContain("Four");
  // selection moves away — the label hides again (a selected destination
  // ALWAYS shows its label; unselected ones only with alwaysShowLabel)
  await app.press("id:nb5-one");
  expect(app.texts()).not.toContain("Four");
});

test("data pins: the flexible container/item geometry is field-exact", () => {
  // Every geometry row the hub publishes is a TOKEN under its own name; the
  // old JSON duplicates are gone (./tokens.json keeps provenance/behavior).
  const t = componentTokenTree(NAVIGATION_BAR_TOKENS, null, "navBar");
  expect(t.container.height()).toBe(64);
  expect(t.container.shape()).toBe("none");
  expect(t.container.elevation().dp).toBe(3);
  expect(t.item.icon.size()).toBe(24);
  expect(t.item.betweenSpace()).toBe(0);
  // 6 + 32 + 4 + 16 (label-medium line) + 6 = the 64dp bar height
  expect(t.item.vertical.container.betweenSpace()).toBe(6);
  expect(t.item.vertical.activeIndicator.width()).toBe(56);
  expect(t.item.vertical.activeIndicator.height()).toBe(32);
  expect(t.item.activeIndicator.iconLabelSpace()).toBe(4);
  // The set rows repeat the common 4dp row; both levels stay live.
  expect(t.item.vertical.activeIndicator.iconLabelSpace()).toBe(4);
  expect(t.item.horizontal.activeIndicator.iconLabelSpace()).toBe(4);
  expect(t.item.activeIndicator.shape()).toBe("full");
  // corner.full of a 32dp pill = 16
  expect(cornerRadius(t.item.activeIndicator.shape(), 32)).toBe(16);
});

test("data pins: the label-medium typescale matches the hub row; the rows are component tokens now", () => {
  const s = typeStyle("labelMedium");
  expect(s.fontSize).toBe(12);
  expect(s.lineHeight).toBe(16);
  expect(s.fontWeight).toBe(500);
  // The hub's rows are component tokens (md.comp.navBar.*): the VALUES are
  // asserted through the fixture probes above; here the definition's paths
  // and default forms are data.
  const tokens = componentTokenTree(NAVIGATION_BAR_TOKENS, null, "navBar");
  expect(tokenPath(tokens.container.color)).toBe("comp.navBar.container.color");
  expect(tokenPath(tokens.item.active.icon.color)).toBe("comp.navBar.item.active.icon.color");
  expect(tokenPath(tokens.item.active.labelText.color)).toBe(
    "comp.navBar.item.active.labelText.color",
  );
  expect(tokenPath(tokens.item.active.indicator.color)).toBe(
    "comp.navBar.item.active.indicator.color",
  );
  expect(tokenPath(tokens.item.inactive.labelText.color)).toBe(
    "comp.navBar.item.inactive.labelText.color",
  );
  // Every interaction state of either selection state owns its own color AND
  // opacity leaf (the spec's nine state-layer rows per selection pair).
  for (const row of [tokens.item.active, tokens.item.inactive]) {
    for (const state of [row.hovered, row.focused, row.pressed]) {
      expect(tokenPath(state.stateLayer.color)).toMatch(
        /^comp\.navBar\.item\.(active|inactive)\.(hovered|focused|pressed)\.stateLayer\.color$/,
      );
      expect(tokenPath(state.stateLayer.opacity)).toMatch(
        /^comp\.navBar\.item\.(active|inactive)\.(hovered|focused|pressed)\.stateLayer\.opacity$/,
      );
    }
  }
  // The label TYPOGRAPHY rows: the aggregate derives from the five columns.
  expect(tokenPath(tokens.item.vertical.labelText.type)).toBe(
    "comp.navBar.item.vertical.labelText.type",
  );
  expect(tokenPath(tokens.item.vertical.labelText.size)).toBe(
    "comp.navBar.item.vertical.labelText.size",
  );
  expect(tokenPath(tokens.item.horizontal.labelText.type)).toBe(
    "comp.navBar.item.horizontal.labelText.type",
  );
  // References are node-returning functions; the androidx disabled content is
  // an explicit derive(...) (on-surface-variant @0.38).
  expect(typeof (NAVIGATION_BAR_TOKENS.container as { color: unknown }).color).toBe("function");
  const disabled = (
    NAVIGATION_BAR_TOKENS.item as { disabled: { icon: { color: unknown } } }
  ).disabled;
  expect(typeof (disabled.icon.color as Derive<string>).derive).toBe("function");
  // The JSON keeps provenance/behavior only — no row values, no color tables.
  const raw = navData as unknown as Record<string, unknown>;
  expect("container" in raw).toBe(false);
  expect("item" in raw).toBe(false);
  expect("colors" in raw).toBe(false);
});

test("a column override reaches the label Text (the aggregate is derived, not a literal)", async () => {
  const app = await open("../../../playground/fixtures/navigation-bar-override.tsx");
  // The derived aggregate sees the overridden size …
  expect(app.texts()).toContain("15");
  // … and the REAL label span carries it while the untouched columns stay at
  // their sys rows (label-medium 12/16, w500).
  const span = app.spanStyle("id:nbo >> text:Home");
  expect(span.fontSize).toBe(15);
  expect(span.fontWeight).toBe(500);
  // One interaction row's opacity override composes at THAT row's alpha:
  // on-secondary-container #1d192b @0.2 = #1d192b33.
  expect(app.texts()).toContain("#1d192b33");
});

test("short bar: the horizontal item set is field-exact (md.comp.nav-bar.item.horizontal.*)", () => {
  const tokens = componentTokenTree(NAVIGATION_BAR_TOKENS, null, "navBar");
  const h = tokens.item.horizontal.activeIndicator;
  // md.comp.nav-bar.item.icon.size is shared by both item layouts.
  expect(tokens.item.icon.size()).toBe(24);
  // md.comp.nav-bar.item.horizontal.active-indicator.*
  expect(h.height()).toBe(40);
  expect(h.leadingSpace()).toBe(16);
  expect(h.trailingSpace()).toBe(16);
  expect(h.iconLabelSpace()).toBe(4);
  // androidx StartIconIndicatorVerticalPadding = (40 − 24)/2, computed from
  // the published height + icon rows.
  expect((h.height() - tokens.item.icon.size()) / 2).toBe(8);
  // The horizontal label TYPOGRAPHY row is label-medium too.
  const typed = tokens.item.horizontal.labelText.type();
  expect(typed.fontSize).toBe(12);
  expect(typed.lineHeight).toBe(16);
  expect(typed.fontWeight).toBe(500);
  // androidx selectedTextColorStartIconPosition = the active-icon color: the
  // resolver composes it from item.active.icon.color (probed in the fixture).
  expect(tokenPath(tokens.item.active.icon.color)).toBe("comp.navBar.item.active.icon.color");
  // corner.full of the 40dp pill = 20
  expect(cornerRadius(tokens.item.activeIndicator.shape(), 40)).toBe(20);
});

test("short bar: the centered arrangement matches the androidx group widths", () => {
  // calculateCenteredContentHorizontalPadding: the group occupies
  // 10·(count+3)% of the bar (60/70/80/90% at 3/4/5/6), the ends split
  // the rest; beyond 6 it fills the bar
  expect(navigationBarCenteredArrangement(3)).toEqual({ group: 60, side: 20 });
  expect(navigationBarCenteredArrangement(4)).toEqual({ group: 70, side: 15 });
  expect(navigationBarCenteredArrangement(5)).toEqual({ group: 80, side: 10 });
  expect(navigationBarCenteredArrangement(6)).toEqual({ group: 90, side: 5 });
  expect(navigationBarCenteredArrangement(7)).toEqual({ group: 100, side: 0 });
});

test("short bar: the real start-icon labels carry the androidx start-position colors", async () => {
  const app = await open("../../../playground/fixtures/navigation-bar.tsx");
  // selected start label = the ACTIVE ICON color (on-secondary-container),
  // NOT the top-position secondary row — androidx
  // selectedTextColorStartIconPosition (ItemActiveIconColor)
  expect(app.spanStyle("id:nbh >> text:Inbox").color).toBe(LIGHT.onSecondaryContainer);
  // unselected = the shared inactive row
  expect(app.spanStyle("id:nbh >> text:Saved").color).toBe(LIGHT.onSurfaceVariant);
  // selection moves the colors across the horizontal bar
  await app.press("id:nbh-saved");
  expect(app.spanStyle("id:nbh >> text:Saved").color).toBe(LIGHT.onSecondaryContainer);
  expect(app.spanStyle("id:nbh >> text:Inbox").color).toBe(LIGHT.onSurfaceVariant);
  expect(app.texts()).toContain("horizontal: saved");
});

test("short bar: the start-position resolver probes re-resolve under dark", async () => {
  const app = await open("../../../playground/fixtures/navigation-bar.tsx");
  const at = (id: string) => app.spanStyle(`id:${id} >> text:${id}`).color;
  expect(at("probe-start-active-label")).toBe(LIGHT.onSecondaryContainer);
  expect(at("probe-start-inactive-label")).toBe(LIGHT.onSurfaceVariant);
  await app.setColorScheme("dark");
  expect(at("probe-start-active-label")).toBe(DARK.onSecondaryContainer);
  expect(at("probe-start-inactive-label")).toBe(DARK.onSurfaceVariant);
});

test("short bar: horizontal items always display their labels (the ShortNavigationBarItem contract)", async () => {
  const app = await open("../../../playground/fixtures/navigation-bar.tsx");
  // start items always display labels (the ShortNavigationBarItem
  // contract — the fixture passes no alwaysShowLabel overrides): every
  // horizontal label is a real span before and after selection
  expect(app.texts()).toContain("Trips");
  await app.press("id:nbh-profile");
  expect(app.texts()).toContain("Trips");
  expect(app.texts()).toContain("horizontal: profile");
});
