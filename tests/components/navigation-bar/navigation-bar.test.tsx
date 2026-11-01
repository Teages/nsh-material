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
  const container = navData.container as unknown as {
    height: number;
    elevation: string;
  };
  expect(container.height).toBe(64);
  expect(container.elevation).toBe("level2");
  const item = navData.item as unknown as {
    iconSize: number;
    betweenSpace: number;
    verticalPadding: number;
    iconLabelSpace: number;
    typeRole: string;
    indicator: { width: number; height: number; shape: CornerToken };
  };
  expect(item.iconSize).toBe(24);
  expect(item.betweenSpace).toBe(0);
  expect(item.verticalPadding).toBe(6);
  expect(item.iconLabelSpace).toBe(4);
  expect(item.typeRole).toBe("labelMedium");
  // 6 + 32 + 4 + 16 (label-medium line) + 6 = the 64dp bar height
  expect(item.indicator.width).toBe(56);
  expect(item.indicator.height).toBe(32);
  expect(item.indicator.shape).toBe("full");
  // corner.full of a 32dp pill = 16
  expect(cornerRadius(item.indicator.shape, item.indicator.height)).toBe(16);
});

test("data pins: the label-medium typescale matches the hub row; the color tables are component tokens now", () => {
  const s = typeStyle("labelMedium");
  expect(s.fontSize).toBe(12);
  expect(s.lineHeight).toBe(16);
  expect(s.fontWeight).toBe(500);
  // The color rows (the flexible set's on-secondary-container layering in
  // BOTH states, active icon/label, inactive content) are component tokens
  // (md.comp.navigation-bar.*) — the VALUES are asserted through the fixture
  // probes above; here the definition's paths and default forms are data.
  const tokens = componentTokenTree(NAVIGATION_BAR_TOKENS, null, "navigation-bar");
  expect(tokenPath(tokens.container)).toBe("comp.navigation-bar.container");
  expect(tokenPath(tokens.item.indicator)).toBe("comp.navigation-bar.item.indicator");
  expect(tokenPath(tokens.item.active.icon)).toBe("comp.navigation-bar.item.active.icon");
  expect(tokenPath(tokens.item.active.label)).toBe("comp.navigation-bar.item.active.label");
  expect(tokenPath(tokens.item.active.labelHorizontal)).toBe(
    "comp.navigation-bar.item.active.labelHorizontal",
  );
  expect(tokenPath(tokens.item.active.stateLayer)).toBe(
    "comp.navigation-bar.item.active.stateLayer",
  );
  expect(tokenPath(tokens.item.inactive.stateLayer)).toBe(
    "comp.navigation-bar.item.inactive.stateLayer",
  );
  expect(tokenPath(tokens.item.disabled.content)).toBe("comp.navigation-bar.item.disabled.content");
  // References are node-returning functions; the androidx disabled content is
  // an explicit derive(...) (on-surface-variant @0.38).
  expect(typeof NAVIGATION_BAR_TOKENS.container).toBe("function");
  // The public type is the CONTRACT, so a nested group may be a whole
  // reference/derive; narrow to the inline defaults we wrote.
  type ItemDefaults = ComponentDefaults<NavigationBarTokenContract["item"]>;
  type StateDefaults = ComponentDefaults<NavigationBarTokenContract["item"]["active"]>;
  type DisabledDefaults = ComponentDefaults<NavigationBarTokenContract["item"]["disabled"]>;
  const itemDefaults = NAVIGATION_BAR_TOKENS.item as ItemDefaults;
  const active = itemDefaults.active as StateDefaults;
  const disabled = itemDefaults.disabled as DisabledDefaults;
  expect(typeof active.label).toBe("function");
  expect(typeof active.labelHorizontal).toBe("function");
  expect(typeof (disabled.content as Derive<string>).derive).toBe("function");
  // The JSON keeps the non-color columns only.
  const raw = navData as unknown as Record<string, unknown>;
  const container = raw.container as Record<string, unknown>;
  const item = raw.item as { indicator: Record<string, unknown>; horizontal: Record<string, unknown> };
  expect("color" in container).toBe(false);
  expect("color" in item.indicator).toBe(false);
  expect("activeLabel" in item.horizontal).toBe(false);
  expect("colors" in raw).toBe(false);
  expect("disabled" in raw).toBe(false);
});

test("short bar: the horizontal item set is field-exact (md.comp.nav-bar.item.horizontal.*)", () => {
  const item = navData.item as unknown as {
    horizontal: {
      iconSize: number;
      indicatorHeight: number;
      indicatorVerticalPadding: number;
      leadingSpace: number;
      trailingSpace: number;
      iconLabelSpace: number;
      typeRole: string;
    };
  };
  const h = item.horizontal;
  const tokens = componentTokenTree(NAVIGATION_BAR_TOKENS, null, "navigation-bar");
  expect(h.iconSize).toBe(24);
  // md.comp.nav-bar.item.horizontal.active-indicator.height = 40dp
  expect(h.indicatorHeight).toBe(40);
  // androidx StartIconIndicatorVerticalPadding = (40 − 24)/2
  expect(h.indicatorVerticalPadding).toBe(8);
  expect(h.leadingSpace).toBe(16);
  expect(h.trailingSpace).toBe(16);
  expect(h.iconLabelSpace).toBe(4);
  expect(h.typeRole).toBe("labelMedium");
  // androidx selectedTextColorStartIconPosition = the active-icon color —
  // now the `item.active.labelHorizontal` token (probed in the fixture).
  expect(tokenPath(tokens.item.active.labelHorizontal)).toBe(
    "comp.navigation-bar.item.active.labelHorizontal",
  );
  // corner.full of the 40dp pill = 20
  expect(cornerRadius("full", h.indicatorHeight)).toBe(20);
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
