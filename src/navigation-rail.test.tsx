/**
 * Targeted validation for the token-stack navigation-rail rebuild: the
 * expressive color rows (active label secondary, state layer
 * on-secondary-container in BOTH states — the legacy-correcting ruling),
 * per-variant geometry pinned against navigation-rail.json + the theme
 * helpers, expanded (standard/modal) + wide + header + alignment
 * variants, typescales, presses (positive control FIRST) and the dark
 * scheme. Theme values asserted here come from /theme.json — the test
 * fails if either the data pipeline or theme.json drifts.
 */

import { expect, open, test } from "nsh/test";

import railData from "./tokens/navigation-rail.json";
import {
  cornerRadius,
  elevationStyle,
  hitSlopForTarget,
  type CornerToken,
} from "./theme";

/** theme.json values the assertions below pin to (spanStyle reports
 * `#rrggbbaa`; theme.json stores 6-digit hex the engine normalizes). */
const LIGHT = {
  secondary: "#625b71ff",
  onSurfaceVariant: "#49454fff",
  onSecondaryContainer: "#1d192bff",
  secondaryContainer: "#e8def8ff",
};
const DARK = {
  secondary: "#ccc2dcff",
  onSurfaceVariant: "#cac4d0ff",
  onSecondaryContainer: "#e8def8ff",
};

test("presses: the enabled rail reports every destination before anything else is asserted", async () => {
  const app = await open("../playground/fixtures/navigation-rail.tsx");
  // Positive control first (checkbox false-pass precedent): an enabled
  // destination reports through onChange (its per-section counter
  // increments) and the selection colors follow the presses.
  await app.press("id:r1-starred");
  expect(app.texts()).toContain("1");
  expect(app.spanStyle("id:r1-starred >> text:Starred").color).toBe(LIGHT.secondary);
  expect(app.spanStyle("id:r1-inbox >> text:Inbox").color).toBe(LIGHT.onSurfaceVariant);
  await app.press("id:r1-inbox");
  expect(app.spanStyle("id:r1-inbox >> text:Inbox").color).toBe(LIGHT.secondary);
  expect(app.spanStyle("id:r1-starred >> text:Starred").color).toBe(LIGHT.onSurfaceVariant);
});

test("presses: each destination counts its own presses only", async () => {
  const app = await open("../playground/fixtures/navigation-rail.tsx");
  await app.press("id:r1-starred");
  await app.press("id:r1-starred");
  await app.press("id:r1-settings");
  // texts: the counter spans render "2" (starred) and "1" (settings),
  // inbox stays unpressed.
  expect(app.texts()).toContain("2");
  expect(app.texts()).toContain("1");
  // the single selection moved to settings — starred rides the unselected
  // color again, settings the selected one
  expect(app.spanStyle("id:r1-starred >> text:Starred").color).toBe(LIGHT.onSurfaceVariant);
  expect(app.spanStyle("id:r1-settings >> text:Settings").color).toBe(LIGHT.secondary);
});

test("colors: the expressive rows — active label secondary, on-secondary-container state layers, secondary-container indicator", async () => {
  const app = await open("../playground/fixtures/navigation-rail.tsx");
  // Resolver probes (icons/indicators are Canvas/Views — span-unreadable).
  expect(app.spanStyle("id:p-vs-icon >> text:p-vs-icon").color).toBe(LIGHT.onSecondaryContainer);
  expect(app.spanStyle("id:p-vs-label >> text:p-vs-label").color).toBe(LIGHT.secondary);
  expect(app.spanStyle("id:p-vs-indicator >> text:p-vs-indicator").color).toBe(LIGHT.secondaryContainer);
  expect(app.spanStyle("id:p-vs-state >> text:p-vs-state").color).toBe(LIGHT.onSecondaryContainer);
  // Inactive items ride the SAME state-layer color (the expressive row the
  // legacy build got wrong with on-surface) and on-surface-variant content.
  expect(app.spanStyle("id:p-vi-icon >> text:p-vi-icon").color).toBe(LIGHT.onSurfaceVariant);
  expect(app.spanStyle("id:p-vi-label >> text:p-vi-label").color).toBe(LIGHT.onSurfaceVariant);
  expect(app.spanStyle("id:p-vi-state >> text:p-vi-state").color).toBe(LIGHT.onSecondaryContainer);
  // Horizontal (expanded) items: the active label rides the indicator's
  // content color (hub color-roles figure).
  expect(app.spanStyle("id:p-hs-label >> text:p-hs-label").color).toBe(LIGHT.onSecondaryContainer);
  expect(app.spanStyle("id:p-hi-label >> text:p-hi-label").color).toBe(LIGHT.onSurfaceVariant);
  // Real spans agree with the resolver (vertical label = secondary).
  expect(app.spanStyle("id:r1-inbox >> text:Inbox").color).toBe(LIGHT.secondary);
  expect(app.spanStyle("id:r3-inbox >> text:Inbox").color).toBe(LIGHT.onSecondaryContainer);
});

test("typescale: vertical items use label-medium, expanded items label-large", async () => {
  const app = await open("../playground/fixtures/navigation-rail.tsx");
  const vertical = app.spanStyle("id:r1-inbox >> text:Inbox");
  expect(vertical.fontSize).toBe(12);
  expect(vertical.fontWeight).toBe(500);
  const horizontal = app.spanStyle("id:r3-inbox >> text:Inbox");
  expect(horizontal.fontSize).toBe(14);
  expect(horizontal.fontWeight).toBe(500);
});

test("appearance: dark scheme re-resolves the reactive spans", async () => {
  const app = await open("../playground/fixtures/navigation-rail.tsx");
  await app.setColorScheme("dark");
  expect(app.spanStyle("id:r1-inbox >> text:Inbox").color).toBe(DARK.secondary);
  expect(app.spanStyle("id:r1-starred >> text:Starred").color).toBe(DARK.onSurfaceVariant);
  // The state layer follows the scheme through the resolver probes.
  expect(app.spanStyle("id:p-vi-state >> text:p-vi-state").color).toBe(DARK.onSecondaryContainer);
  expect(app.spanStyle("id:p-vs-label >> text:p-vs-label").color).toBe(DARK.secondary);
});

test("expanded: presses land and the modal container tokens pin", async () => {
  const app = await open("../playground/fixtures/navigation-rail.tsx");
  await app.press("id:r3-starred");
  expect(app.texts()).toContain("1");
  expect(app.spanStyle("id:r3-starred >> text:Starred").color).toBe(LIGHT.onSecondaryContainer);
  // Modal container rows (JSON pins; the modal look itself is runtime
  // verification: surface-container fill, level-2 shadow, 16dp corners).
  const expanded = railData.container.expanded;
  expect(expanded.modalColor).toBe("surfaceContainer");
  expect(expanded.modalElevation).toBe("level2");
  expect(expanded.modalShape).toBe("large");
  expect(cornerRadius(expanded.modalShape as CornerToken, expanded.widthMin)).toBe(16);
  expect(typeof elevationStyle("level2").boxShadow).toBe("string");
  expect(expanded.widthMin).toBe(220);
  expect(expanded.widthMax).toBe(360);
  // Modal rail renders its destinations.
  expect(app.shows("id:r4-inbox")).toBe(true);
});

test("wide rail: 96dp container pin, the header FAB works, item presses land past the header", async () => {
  const app = await open("../playground/fixtures/navigation-rail.tsx");
  const collapsed = railData.container.collapsed;
  expect(collapsed.width).toBe(96);
  expect(collapsed.narrowWidth).toBe(80);
  // Header slot (FAB) reports its own presses…
  await app.press("id:r2-fab");
  expect(app.texts()).toContain("1");
  // …and the destinations under it still receive theirs.
  await app.press("id:r2-settings");
  expect(app.spanStyle("id:r2-settings >> text:Settings").color).toBe(LIGHT.secondary);
});

test("alwaysShowLabel=false: labels still resolve per state (the fade is runtime-verified)", async () => {
  const app = await open("../playground/fixtures/navigation-rail.tsx");
  // Headless text-span registration is not gated by opacity (fab-menu
  // precedent), so presence holds; colors still follow selection.
  expect(app.texts()).toContain("Settings");
  expect(app.spanStyle("id:r6-inbox >> text:Inbox").color).toBe(LIGHT.secondary);
  expect(app.spanStyle("id:r6-starred >> text:Starred").color).toBe(LIGHT.onSurfaceVariant);
});

test("geometry: navigation-rail.json pins the hub rows the renderer resolves through", () => {
  const collapsed = railData.container.collapsed;
  expect(collapsed.topSpace).toBe(44);
  expect(collapsed.itemVerticalSpace).toBe(4);
  expect(collapsed.color).toBe("surface");
  expect(collapsed.elevation).toBe("level0");
  const expanded = railData.container.expanded;
  expect(expanded.color).toBe("surface");
  expect(expanded.betweenItemSpace).toBe(0);
  expect(expanded.topSpace).toBe(44);
  const common = railData.item.common;
  expect(common.iconSize).toBe(24);
  expect(common.indicatorShape).toBe("full");
  expect(common.indicatorLeadingSpace).toBe(16);
  expect(common.indicatorTrailingSpace).toBe(16);
  expect(common.containerHeight).toBe(64);
  expect(common.shortContainerHeight).toBe(56);
  expect(common.containerVerticalSpace).toBe(6);
  expect(common.headerSpaceMinimum).toBe(40);
  const vertical = railData.item.vertical;
  expect(vertical.indicatorHeight).toBe(32);
  expect(vertical.indicatorWidth).toBe(56);
  expect(vertical.labelTypeRole).toBe("labelMedium");
  expect(vertical.iconLabelSpace).toBe(4);
  const horizontal = railData.item.horizontal;
  expect(horizontal.labelTypeRole).toBe("labelLarge");
  expect(horizontal.indicatorHeight).toBe(56);
  expect(horizontal.fullWidthLeadingSpace).toBe(16);
  expect(horizontal.fullWidthTrailingSpace).toBe(16);
  expect(horizontal.iconLabelSpace).toBe(8);
  // Indicator shape: corner full of the 32dp pill = 16.
  expect(cornerRadius("full", vertical.indicatorHeight)).toBe(16);
});

test("colors: the JSON role rows match the expressive sets (field-wise)", () => {
  const colors = railData.colors as unknown as {
    active: { icon: string; label: string; labelHorizontal: string; indicator: string; stateLayer: string };
    inactive: { icon: string; label: string; stateLayer: string };
  };
  expect(colors.active.icon).toBe("onSecondaryContainer");
  expect(colors.active.label).toBe("secondary");
  expect(colors.active.labelHorizontal).toBe("onSecondaryContainer");
  expect(colors.active.indicator).toBe("secondaryContainer");
  expect(colors.active.stateLayer).toBe("onSecondaryContainer");
  expect(colors.inactive.icon).toBe("onSurfaceVariant");
  expect(colors.inactive.label).toBe("onSurfaceVariant");
  // The row the legacy build corrected: NOT on-surface.
  expect(colors.inactive.stateLayer).toBe("onSecondaryContainer");
});

test("touch targets: the 80×64 item already meets the 48dp minimum (no hitSlop)", () => {
  expect(hitSlopForTarget(railData.container.collapsed.narrowWidth, railData.item.common.containerHeight)).toBe(
    undefined,
  );
  expect(hitSlopForTarget(railData.item.horizontal.fullWidthLeadingSpace * 2 + 24, railData.item.horizontal.indicatorHeight)).toBe(
    undefined,
  );
});
