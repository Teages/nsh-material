/**
 * REAL-CONSUMER evidence for the fab-menu token migration
 * (`md.comp.fab-menu.*` → `comp.fabMenu.*`, registration key `fabMenu`).
 *
 * The other two suites pin the tree/rows (fab-menu-pins) and the interaction
 * behavior (fab-menu-interactions). This one answers "does a theme override of
 * the hub rows actually reach the rendered component?", using
 * playground/fixtures/fab-menu-override.tsx: the SAME real `FabMenu` mounted
 * twice, once under the spec defaults and once inside an `app.Provider` that
 * registers `fabMenu` and overrides four rows.
 *
 * WHAT IS REAL-CONSUMER HERE:
 * - `closeButton.container.{width,height}` 56 → 80: the OPEN anchor's frame,
 *   read through the wrapper's `onLayout` (a real layout fact);
 * - `menuItem.labelText.size` 16 → 13: ONE typography column, so the DERIVED
 *   `type` aggregate must reach the real item label Text span (`spanStyle`);
 * - `primaryContainer.listItem.labelText.color`: the list-item set's own label
 *   row paints the real item label span;
 * - `disabled.contentColor`: the md.sys.state derivation paints the real DISABLED
 *   row's label span.
 *
 * WHAT IS NOT: `close.primary.container.color` has no Text channel — the open
 * anchor's fill draws on a View, and headless `spanStyle` reads text spans only
 * — so it is asserted through `fabMenuAnchorColors`, the resolver the component
 * binds, and stated as such. Item container fills, corner radii and the
 * Canvas-drawn icons remain UNVERIFIED here (real-platform visual evidence is
 * the CDP wave's job).
 *
 * The menus mount OPEN and animate their staggered entrance on a MANUAL clock
 * (the fixture's entrance is cosmetic; no 2s settle per step) — the
 * `open(..., { clock: {} })` + `app.clock.runFor(...)` pattern.
 */

import { expect, open, test } from "nsh/test";

/** baseline color data (src/foundation/tokens/color.json) light values — the
 * spans report `#rrggbbaa`. */
const LIGHT = {
  onPrimaryContainer: "#21005dff",
  onSurface: "#1d1b20",
};
/** on-surface at the disabled opacities: 0.12 → …1f, 0.38 → …61. */
const DISABLED = {
  container: `${LIGHT.onSurface}1f`,
  content: `${LIGHT.onSurface}61`,
};

const FIXTURE = "../../../playground/fixtures/fab-menu-override.tsx";

test("override: the close-button size row reaches the REAL open anchor frame (56 → 80)", async () => {
  const app = await open(FIXTURE, { clock: {} });
  await app.clock.runFor(400);
  // comp.fabMenu.closeButton.container.{width,height} — the open anchor IS the
  // close button, so the wrapper's real onLayout frame is that pair.
  expect(app.texts()).toContain("default 56x56");
  expect(app.texts()).toContain("override 80x80");
  // …and the tree read back in the overriding scope agrees.
  expect(app.texts()).toContain("80x80");
});

test("override: the label typescale column + the list-item label color reach the REAL item spans", async () => {
  const app = await open(FIXTURE, { clock: {} });
  await app.clock.runFor(400);
  // Spec default: title-medium (16) in on-primary-container.
  const spec = app.spanStyle("id:fmo-default-item-post >> text:New post");
  expect(spec.fontSize).toBe(16);
  expect(spec.color).toBe(LIGHT.onPrimaryContainer);
  // The override: ONE column moved (16 → 13) and the DERIVED `type` followed;
  // the list-item set's own label-text row paints it.
  const overridden = app.spanStyle("id:fmo-override-item-post >> text:New post");
  expect(overridden.fontSize).toBe(13);
  expect(overridden.color).toBe("#004400ff");
  // A sibling row resolves through the same set (no per-row leakage).
  expect(app.spanStyle("id:fmo-override-item-story >> text:New story").color).toBe("#004400ff");
  // The probe reports the derived aggregate's size in the overriding scope.
  expect(app.texts()).toContain("13");
});

test("override: the disabled derivation reaches the REAL disabled row label; the default keeps md.sys.state", async () => {
  const app = await open(FIXTURE, { clock: {} });
  await app.clock.runFor(400);
  // Default: on-surface @38% (the derived disabled.contentColor leaf).
  expect(app.spanStyle("id:fmo-default-item-live >> text:Go live").color).toBe(DISABLED.content);
  // Overridden: the derivation leaf is replaced by the theme assignment.
  expect(app.spanStyle("id:fmo-override-item-live >> text:Go live").color).toBe("#0000ffff");
  // The enabled sibling keeps its own set color (disabled is per row).
  expect(app.spanStyle("id:fmo-override-item-post >> text:New post").color).toBe("#004400ff");
});

test("resolver-only channel: the close-button CONTAINER color (the open anchor's fill) has no span", async () => {
  const app = await open(FIXTURE, { clock: {} });
  await app.clock.runFor(400);
  // The open anchor's container fill draws on a View — not headlessly readable.
  // `fabMenuAnchorColors` is the resolver the component binds, evaluated in the
  // overriding scope, so this proves the token reaches the component's value
  // (an override literal is reported verbatim, not re-normalized).
  expect(app.texts()).toContain("#005500");
  // The disabled container row is NOT overridden: the derive still resolves to
  // the md.sys.state default inside the overriding scope.
  expect(app.texts()).toContain(DISABLED.container);
});
