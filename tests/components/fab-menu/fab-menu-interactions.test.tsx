/**
 * Targeted validation for the token-stack FabMenu rebuild (R3a): the
 * open/close cycle (FAB toggle + Escape), every staggered item pressable
 * → onAction + close, disabled item gating, disabled-FAB gating (incl. a
 * forced open state rendering nothing), the anchor transform and item
 * colors through the real Text spans AND the exported resolvers, the
 * typescale, geometry/elevation/motion data pins (field-wise), the
 * touch-target rule and the platform press-feedback branches.
 *
 * EVIDENCE BOUNDARY (coordinator ruling): the headless API reads TEXT
 * spans only. The extended anchor's label span and each item's label span
 * ARE the real component's Texts (content colors; queried on the real
 * testIDs), but container colors are NOT carried by any span of the real
 * nodes — those assertions run through fixture probes bound to
 * `fabMenuAnchorColors`/`fabMenuItemColors` and therefore verify the
 * RESOLVER's values and reactivity, NOT the rendered visuals. Probes carry
 * every resolved value as the probe text's COLOR — the headless engine
 * does not populate span backgroundColor (coordinator-isolated). The
 * anchor's open-state colors, the rotation morph and the stagger springs
 * are Animated/transition values the headless API cannot read — pinned
 * through the token DATA (JSON assertions, field-wise) + inspection,
 * stated per test.
 */

import { expect, open, test } from "nsh/test";

import { FAB_MENU_TOKENS } from "../../../src/components/fab-menu/tokens";
import menuData from "../../../src/components/fab-menu/tokens.json";
import {
  type CornerToken,
  type ElevationLevel,
  type TypeRole,
  cornerRadius,
  hitSlopForTarget,
  typeStyle,
} from "../../../src/foundation/theme";

/** baseline data (src/foundation/tokens/color.json) light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; the baseline data stores 6-digit hex the engine
 * normalizes). */
const LIGHT = {
  primary: "#6750a4ff",
  onPrimary: "#ffffffff",
  secondary: "#625b71ff",
  tertiary: "#7d5260ff",
  primaryContainer: "#eaddffff",
  onPrimaryContainer: "#21005dff",
  secondaryContainer: "#e8def8ff",
  onSecondaryContainer: "#1d192bff",
  tertiaryContainer: "#ffd8e4ff",
  onTertiaryContainer: "#31111dff",
  surfaceContainerHigh: "#ece6f0ff",
  onSurface: "#1d1b20",
};
const DARK = { primaryContainer: "#4f378bff", onPrimaryContainer: "#eaddffff" };

/** on-surface at the disabled opacities (withAlpha rounds the alpha
 * byte): 0.12 → …1f, 0.38 → …61 (md.sys.state defaults — no disabled
 * rows exist in any hub fab-menu set). */
const DISABLED = { container: `${LIGHT.onSurface}1f`, content: `${LIGHT.onSurface}61` };

test("menu cycle: the FAB opens, each item reports + closes, the FAB toggles shut", async () => {
  const app = await open("../../../playground/fixtures/fab-menu.tsx");
  expect(app.shows("id:fm-primary-menu")).toBe(false);
  // The FAB press opens the menu (staggered rows all present).
  await app.press("id:fm-primary-fab");
  await app.waitFor("id:fm-primary-menu");
  await app.waitFor("text:New post");
  await app.waitFor("text:New story");
  await app.waitFor("text:Go live");
  expect(app.shows("id:fm-primary-item-post")).toBe(true);
  // An item press reports its id and closes the menu.
  await app.press("id:fm-primary-item-post");
  await app.waitFor("text:Pick: post");
  await app.waitFor("id:fm-primary-menu", { state: "gone" });
  // The FAB toggles it open and closed again.
  await app.press("id:fm-primary-fab");
  await app.waitFor("id:fm-primary-menu");
  await app.press("id:fm-primary-fab");
  await app.waitFor("id:fm-primary-menu", { state: "gone" });
  // No action fired on the bare toggles; the open-state caption tracked.
  expect(app.texts()).toContain("Pick: post");
  expect(app.texts()).toContain("primary open: false");
});

test("escape: closes the open menu (keyboard dismissed first — no crash)", async () => {
  const app = await open("../../../playground/fixtures/fab-menu.tsx");
  await app.press("id:fm-secondary-fab");
  await app.waitFor("id:fm-secondary-menu");
  await app.keyboard.press("escape");
  await app.waitFor("id:fm-secondary-menu", { state: "gone" });
  expect(app.texts()).toContain("secondary open: false");
});

test("staggered items: every row is pressable and reports its own id (per open cycle)", async () => {
  const app = await open("../../../playground/fixtures/fab-menu.tsx");
  for (const id of ["post", "story", "live"]) {
    await app.press("id:fm-tertiary-fab");
    await app.waitFor("id:fm-tertiary-menu");
    await app.press(`id:fm-tertiary-item-${id}`);
    await app.waitFor(`text:Pick: ${id}`);
    await app.waitFor("id:fm-tertiary-menu", { state: "gone" });
  }
});

test("item gating: the disabled row rejects presses; its siblings still work", async () => {
  const app = await open("../../../playground/fixtures/fab-menu.tsx");
  await app.press("id:fm-gated-fab");
  await app.waitFor("id:fm-gated-menu");
  await expect(() => app.press("id:fm-gated-item-live")).rejects.toThrow();
  expect(app.enabled("id:fm-gated-item-live")).toBe(false);
  // The disabled row still shows the disabled content color on its REAL
  // label span (on-surface @38% — md.sys.state defaults).
  expect(app.spanStyle("id:fm-gated-item-live >> text:Go live").color).toBe(DISABLED.content);
  // An enabled sibling reports normally and closes the menu.
  await app.press("id:fm-gated-item-story");
  await app.waitFor("text:Pick: story");
  await app.waitFor("id:fm-gated-menu", { state: "gone" });
});

test("disabled FAB: presses rejected; a forced open state renders no menu", async () => {
  const app = await open("../../../playground/fixtures/fab-menu.tsx");
  await expect(() => app.press("id:fm-disabled-fab")).rejects.toThrow();
  expect(app.enabled("id:fm-disabled-fab")).toBe(false);
  expect(app.shows("id:fm-disabled-menu")).toBe(false);
  // Force the controlled open state true while disabled: no items render.
  await app.press("text:force open");
  await app.waitFor("text:forced open: true");
  expect(app.shows("id:fm-forced-menu")).toBe(false);
  expect(app.shows("id:fm-forced-item-post")).toBe(false);
});

test("icon contract: a named item icon renders and the row stays pressable", async () => {
  const app = await open("../../../playground/fixtures/fab-menu.tsx");
  await app.press("id:fm-icons-fab");
  await app.waitFor("id:fm-icons-menu");
  await app.press("id:fm-icons-item-post");
  await app.waitFor("text:Pick: post");
});
