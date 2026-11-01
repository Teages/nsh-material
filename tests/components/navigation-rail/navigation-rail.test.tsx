/**
 * Targeted validation for the token-stack navigation-rail rebuild: the
 * expressive color rows (active label secondary, state layer
 * on-secondary-container in BOTH states — the legacy-correcting ruling;
 * the color tables are md.comp.navigation-rail.* component tokens in
 * ./navigation-rail/tokens.ts, their shape pinned in the definition tests),
 * per-variant geometry pinned against navigation-rail.json's non-color
 * columns + the theme helpers, expanded (standard/modal) + wide + header + alignment
 * variants, typescales, presses (positive control FIRST) and the dark
 * scheme. Theme values asserted here come from src/foundation/tokens/color.json — the test
 * fails if either the data pipeline or the baseline color data drifts.
 *
 * Wave 5 adds the four navigation-rail axes: the dismissible modal
 * (scrim/Escape → onDismiss, inside presses do not), the responsive
 * window-size-class switch driven through app.setViewport (a real resize,
 * not a prop flip), bottom alignment and the explicit orientation API
 * (horizontal ITEMS; the rail stays vertical). Geometry claims use the
 * fixture's onLayout frame captions — the headless engine exposes no
 * child bounds reads. Bottom alignment's exact placement is a
 * justifyContent pin plus press behavior; the child frame itself is an
 * evidence boundary (no bounds read), recorded here and in the JSON.
 */

import { expect, open, test } from "nsh/test";
import type { AnimatedNode } from "nsh";

import { tokenPath } from "../../../src/foundation/material-theme";

import { componentTokenTree } from "../../../src/foundation/component-tokens";
import type { ComponentDefaults, Derive } from "../../../src/foundation/component-tokens";
import type { ComponentOverrides } from "../../../src/foundation/define-theme";
import { navigationRailJustifyContent } from "../../../src/components/navigation-rail/index";
import { NAVIGATION_RAIL_TOKENS, type NavigationRailTokenContract } from "../../../src/components/navigation-rail/tokens";
import railData from "../../../src/components/navigation-rail/tokens.json";
import {
  cornerRadius,
  elevationStyle,
  hitSlopForTarget,
  type CornerToken,
} from "../../../src/foundation/theme";

/** Type-only: the REAL NavigationRail contract's app override surface. The
 * rail containers and item labels are the animated leaves (View background /
 * Text color); `item.active.indicator` is composited through
 * `withAlpha(..., 0)` while unselected and therefore stays static. */
const railOverrideTypeOnly = () => {
  type RailOverrides = ComponentOverrides<{ "navigation-rail": NavigationRailTokenContract }>;
  const node = null as unknown as AnimatedNode;
  const ok: RailOverrides = {
    "navigation-rail": { container: { collapsed: node }, item: { active: { label: node } } },
  };
  const bad: RailOverrides = {
    "navigation-rail": {
      item: {
        active: {
          // @ts-expect-error the indicator is withAlpha-composited: static
          indicator: node,
        },
      },
    },
  };
  return { ok, bad };
};

/** baseline data (src/foundation/tokens/color.json) values the assertions below pin to (spanStyle reports
 * `#rrggbbaa`; the baseline data stores 6-digit hex the engine normalizes). */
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
  const app = await open("../../../playground/fixtures/navigation-rail.tsx");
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
  const app = await open("../../../playground/fixtures/navigation-rail.tsx");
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
  const app = await open("../../../playground/fixtures/navigation-rail.tsx");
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
  const app = await open("../../../playground/fixtures/navigation-rail.tsx");
  const vertical = app.spanStyle("id:r1-inbox >> text:Inbox");
  expect(vertical.fontSize).toBe(12);
  expect(vertical.fontWeight).toBe(500);
  const horizontal = app.spanStyle("id:r3-inbox >> text:Inbox");
  expect(horizontal.fontSize).toBe(14);
  expect(horizontal.fontWeight).toBe(500);
});

test("appearance: dark scheme re-resolves the reactive spans", async () => {
  const app = await open("../../../playground/fixtures/navigation-rail.tsx");
  await app.setColorScheme("dark");
  expect(app.spanStyle("id:r1-inbox >> text:Inbox").color).toBe(DARK.secondary);
  expect(app.spanStyle("id:r1-starred >> text:Starred").color).toBe(DARK.onSurfaceVariant);
  // The state layer follows the scheme through the resolver probes.
  expect(app.spanStyle("id:p-vi-state >> text:p-vi-state").color).toBe(DARK.onSecondaryContainer);
  expect(app.spanStyle("id:p-vs-label >> text:p-vs-label").color).toBe(DARK.secondary);
});

test("expanded: presses land and the modal container tokens pin", async () => {
  const app = await open("../../../playground/fixtures/navigation-rail.tsx");
  await app.press("id:r3-starred");
  expect(app.texts()).toContain("1");
  expect(app.spanStyle("id:r3-starred >> text:Starred").color).toBe(LIGHT.onSecondaryContainer);
  // Modal container rows (JSON pins; the modal look itself is runtime
  // verification: surface-container fill, level-2 shadow, 16dp corners).
  const expanded = railData.container.expanded;
  // The modal fill is the `container.modal` token now (surface-container).
  expect(tokenPath(componentTokenTree(NAVIGATION_RAIL_TOKENS, null, "navigation-rail").container.modal)).toBe(
    "comp.navigation-rail.container.modal",
  );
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
  const app = await open("../../../playground/fixtures/navigation-rail.tsx");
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
  const app = await open("../../../playground/fixtures/navigation-rail.tsx");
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
  expect(collapsed.elevation).toBe("level0");
  const expanded = railData.container.expanded;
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

test("colors: the expressive rows are component tokens now (md.comp.navigation-rail.*)", () => {
  // The VALUES are asserted through the fixture probes above (the evidence
  // boundary: a token has no value at module scope); the definition's paths
  // and default forms are the data pinned here.
  const tokens = componentTokenTree(NAVIGATION_RAIL_TOKENS, null, "navigation-rail");
  expect(tokenPath(tokens.container.collapsed)).toBe("comp.navigation-rail.container.collapsed");
  expect(tokenPath(tokens.container.expanded)).toBe("comp.navigation-rail.container.expanded");
  expect(tokenPath(tokens.item.active.icon)).toBe("comp.navigation-rail.item.active.icon");
  expect(tokenPath(tokens.item.active.label)).toBe("comp.navigation-rail.item.active.label");
  expect(tokenPath(tokens.item.active.labelHorizontal)).toBe(
    "comp.navigation-rail.item.active.labelHorizontal",
  );
  expect(tokenPath(tokens.item.active.indicator)).toBe(
    "comp.navigation-rail.item.active.indicator",
  );
  expect(tokenPath(tokens.item.active.stateLayer)).toBe(
    "comp.navigation-rail.item.active.stateLayer",
  );
  expect(tokenPath(tokens.item.inactive.stateLayer)).toBe(
    "comp.navigation-rail.item.inactive.stateLayer",
  );
  expect(tokenPath(tokens.scrim)).toBe("comp.navigation-rail.scrim");
  // Reference leaves are node-returning functions; the scrim is an explicit
  // derive(...) (scrim @ 0.32 — the recorded androidx addition).
  // The public type is the CONTRACT, so a nested group may be a whole
  // reference/derive; narrow to the inline defaults we wrote.
  type ItemDefaults = ComponentDefaults<NavigationRailTokenContract["item"]>;
  type ActiveDefaults = ComponentDefaults<NavigationRailTokenContract["item"]["active"]>;
  type InactiveDefaults = ComponentDefaults<NavigationRailTokenContract["item"]["inactive"]>;
  const itemTokens = NAVIGATION_RAIL_TOKENS.item as ItemDefaults;
  const active = itemTokens.active as ActiveDefaults;
  const inactive = itemTokens.inactive as InactiveDefaults;
  expect(typeof active.label).toBe("function");
  expect(typeof inactive.stateLayer).toBe("function");
  expect(typeof (NAVIGATION_RAIL_TOKENS.scrim as Derive<string>).derive).toBe("function");
  // The row the legacy build corrected (inactive state layer) is NOT
  // on-surface — it lives as the inactive.stateLayer reference now.
  expect("colors" in (railData as unknown as Record<string, unknown>)).toBe(false);
});

test("touch targets: the 80×64 item already meets the 48dp minimum (no hitSlop)", () => {
  expect(hitSlopForTarget(railData.container.collapsed.narrowWidth, railData.item.common.containerHeight)).toBe(
    undefined,
  );
  expect(hitSlopForTarget(railData.item.horizontal.fullWidthLeadingSpace * 2 + 24, railData.item.horizontal.indicatorHeight)).toBe(
    undefined,
  );
});

test("dismissible modal: the scrim and Escape walk onDismiss; a press inside the rail does not", async () => {
  const app = await open("../../../playground/fixtures/navigation-rail.tsx");
  // Wide viewport so the scrim's middle (what app.press targets) is not
  // under the docked 220–360dp rail.
  await app.setViewport(1000, 844);
  expect(app.shows("id:mx")).toBe(false);
  await app.press("id:mx-open");
  await app.waitFor("id:mx-scrim");
  // Role semantics: the rail is the tablist surface; the scrim is a
  // labeled dismiss button (focusable through the framework's role).
  expect(app.shows("id:mx")).toBe(true);
  expect(app.shows("role:tablist")).toBe(true);
  expect(app.shows("role:button[Dismiss navigation rail]")).toBe(true);
  expect(app.enabled("id:mx-scrim")).toBe(true);
  // A destination press selects and leaves the modal open (androidx:
  // the caller owns open; the scrim/Escape are the dismissal paths).
  await app.press("id:mx-starred");
  expect(app.spanStyle("id:mx-starred >> text:Starred").color).toBe(LIGHT.onSecondaryContainer);
  expect(app.shows("id:mx-scrim")).toBe(true);
  expect(app.texts()).toContain("dismissals 0");
  // Scrim tap:
  await app.press("id:mx-scrim");
  expect(app.texts()).toContain("dismissals 1");
  await app.waitFor("id:mx-scrim", { state: "gone" });
  // Escape (the when:"always" keymap binding, mounted only while open):
  await app.press("id:mx-open");
  await app.waitFor("id:mx-scrim");
  await app.keyboard.press("escape");
  expect(app.texts()).toContain("dismissals 2");
  await app.waitFor("id:mx-scrim", { state: "gone" });
});

test("responsive: window-size-class changes switch the presentation reactively", async () => {
  const app = await open("../../../playground/fixtures/navigation-rail.tsx");
  // The default headless viewport is 390×844 → compact: the inline rail is
  // hidden. The caller's menu trigger opens the modal overlay instead.
  expect(app.shows("id:rc-inbox")).toBe(false);
  await app.press("id:rc-menu");
  await app.waitFor("id:rc-scrim");
  // The compact overlay is the expanded (horizontal-item) rail: label-large.
  expect(app.spanStyle("id:rc-inbox >> text:Inbox").fontSize).toBe(14);
  await app.press("id:rc-scrim");
  await app.waitFor("id:rc-scrim", { state: "gone" });
  // Medium 700 → collapsed inline rail, label-medium, 80dp frame. The
  // frame is the fixture's onLayout caption (real layout, not a prop).
  await app.setViewport(700, 844);
  await app.waitFor("id:rc-inbox");
  expect(app.spanStyle("id:rc-inbox >> text:Inbox").fontSize).toBe(12);
  const mediumFrame = app.texts().find((t) => t.startsWith("rail "));
  expect(mediumFrame?.startsWith("rail 80x")).toBe(true);
  // Expanded 1000 → expanded inline rail: label-large and the 220dp
  // minimum container width from the token rows.
  await app.setViewport(1000, 844);
  await app.waitFor("id:rc-inbox");
  expect(app.spanStyle("id:rc-inbox >> text:Inbox").fontSize).toBe(14);
  const expandedFrame = app.texts().find((t) => t.startsWith("rail "));
  const expandedWidth = Number(expandedFrame?.slice("rail ".length).split("x")[0]);
  expect(expandedWidth).toBeGreaterThanOrEqual(railData.container.expanded.widthMin);
  expect(expandedWidth).toBeLessThanOrEqual(railData.container.expanded.widthMax);
  // Back to compact: the rail hides again (the threshold reads live).
  await app.setViewport(500, 844);
  expect(app.shows("id:rc-inbox")).toBe(false);
});

test("arrangements: bottom is reachable and pins the destination group to the end; the header stays top", async () => {
  const app = await open("../../../playground/fixtures/navigation-rail.tsx");
  // The alignment row resolves top/center/bottom to the flexbox ends.
  expect(navigationRailJustifyContent("top")).toBe("flex-start");
  expect(navigationRailJustifyContent("center")).toBe("center");
  expect(navigationRailJustifyContent("bottom")).toBe("flex-end");
  // The bottom-aligned rail is mounted and interactive (the fixture keeps
  // the header outside the destination group, so it remains top-aligned in
  // every arrangement — hub guidelines: menu/FAB always top).
  expect(app.shows("id:r8-inbox")).toBe(true);
  await app.press("id:r8-settings");
  expect(app.spanStyle("id:r8-settings >> text:Settings").color).toBe(LIGHT.secondary);
  // Evidence boundary: the exact child y-offset has no headless bounds
  // read; the group's justifyContent pin is the observable placement.
});

test("orientation: horizontal items take the horizontal set and the expanded container on a collapsed variant", async () => {
  const app = await open("../../../playground/fixtures/navigation-rail.tsx");
  // token rows (specs.md item.horizontal): 56dp indicator, 16/16 full-width
  // spaces, 8dp icon-label space, label-large.
  const horizontal = railData.item.horizontal;
  expect(horizontal.indicatorHeight).toBe(56);
  expect(horizontal.fullWidthLeadingSpace).toBe(16);
  expect(horizontal.fullWidthTrailingSpace).toBe(16);
  expect(horizontal.iconLabelSpace).toBe(8);
  expect(horizontal.labelTypeRole).toBe("labelLarge");
  // The real collapsed-variant + orientation="horizontal" rail renders the
  // horizontal item set (label-large) and the expanded container width —
  // the old code derived "horizontal" from variant === "expanded" and
  // would have rendered 80dp/label-medium here.
  expect(app.spanStyle("id:r7-inbox >> text:Inbox").fontSize).toBe(14);
  const frame = app.texts().find((t) => t.startsWith("ori "));
  const width = Number(frame?.slice("ori ".length).split("x")[0]);
  expect(width).toBeGreaterThanOrEqual(railData.container.expanded.widthMin);
  expect(width).toBeLessThanOrEqual(railData.container.expanded.widthMax);
  await app.press("id:r7-starred");
  expect(app.spanStyle("id:r7-starred >> text:Starred").color).toBe(LIGHT.onSecondaryContainer);
  // The vertical collapsed rail is unchanged: label-medium at 80dp.
  expect(app.spanStyle("id:r1-inbox >> text:Inbox").fontSize).toBe(12);
});

test("the app override surface accepts a native node on rail containers/labels but not the indicator", () => {
  // Compile-time only: `nsh check` reads railOverrideTypeOnly's body, proving
  // the REAL rail table's override types agree with the per-leaf consumer audit.
  expect(typeof railOverrideTypeOnly).toBe("function");
});
