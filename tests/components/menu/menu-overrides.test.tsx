/**
 * Override coverage for the Menu family's component tokens
 * (playground/fixtures/menu-override.tsx): a theme that registers `menu`
 * retunes the PUBLIC contract's camelCase paths and the change reaches the
 * component's own consumers —
 *
 * 1. a TYPOGRAPHY column override (`listItem.labelText.size`) reaches the
 *    derived `type` aggregate AND the real label Text span, while a DIRECT
 *    aggregate override (`listItem.trailingText.type`) wins over that row's
 *    own columns (the hub's aggregate rule);
 * 2. a state-layer OPACITY row (`listItem.hover.stateLayer.opacity`) changes
 *    the row's hover composite (proven through `menuItemColors`);
 * 3. the icon-slot CONTENT rows reach the resolver the real Icons paint from;
 * 4. the deprecated-but-applied indicator size and the divider height rows are
 *    live;
 * 5. the focus-indicator numeric rows — unpublished NULLs by default — WIRE
 *    the ring once a theme assigns them (`menuFocusIndicator`).
 *
 * EVIDENCE BOUNDARY: headless spanStyle reads TEXT only, so the fill, the
 * Icon paints and the outline ride probe Texts bound to the same resolvers;
 * the label/trailing spans ARE the real component's Texts.
 */

import { expect, open, test } from "nsh/test";

/** The real label/trailing spans carry the overridden typography (the fixture's
 * distinctive values — a dead aggregate would read the 14pt label-large row). */
test("column override reaches the derived type aggregate and the real label span", async () => {
  const app = await open("../../../playground/fixtures/menu-override.tsx");
  await app.waitFor("id:mo-menu");
  // The aggregate the resolver reports …
  expect(app.texts()).toContain("15");
  // … and the REAL label span, with the untouched columns at label-large
  // (20 line, w500).
  const label = app.spanStyle("id:mo-row >> text:Override row");
  expect(label.fontSize).toBe(15);
  expect(label.fontWeight).toBe(500);
});

/** A direct `type` override replaces the derived aggregate; the columns stay
 * addressable (the row's own aggregation rule: an assignment wins the leaf). */
test("a direct type override wins over the column-derived aggregate", async () => {
  const app = await open("../../../playground/fixtures/menu-override.tsx");
  await app.waitFor("id:mo-menu");
  const trailing = app.spanStyle("id:mo-row >> text:F2");
  expect(trailing.fontSize).toBe(18);
  // The columns were not overridden, so the weight still comes from the
  // derived aggregate's label-large row.
  expect(trailing.fontWeight).toBe(500);
  expect(app.texts()).toContain("18");
});

test("per-state opacity and icon-content rows reach the component resolvers", async () => {
  const app = await open("../../../playground/fixtures/menu-override.tsx");
  await app.waitFor("id:mo-menu");
  // on-surface #1d1b20 @ the overridden 0.2 → #1d1b2033 (the default 0.08
  // would be #1d1b2014).
  expect(app.texts()).toContain("#1d1b2033");
  expect(app.texts()).toContain("#00ff00ff");
  expect(app.texts()).toContain("#ff00ffff");
});

test("the deprecated-but-applied rows and the wired focus indication are live", async () => {
  const app = await open("../../../playground/fixtures/menu-override.tsx");
  await app.waitFor("id:mo-menu");
  // cascadingMenuIndicator.icon.size = 20 (the hub's deprecated row).
  expect(app.texts()).toContain("20");
  // divider.height = 2 (the deprecated row; the md.comp.divider redirect).
  expect(app.texts()).toContain("2");
  // The focus ring is WIRED: the two unpublished sys rows are overridden here,
  // so the component's own style builder now returns a 3pt ring offset 2pt.
  expect(app.texts()).toContain("3/2");
});
