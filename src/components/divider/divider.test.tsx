/**
 * Validation for the Divider's vertical orientation — the one gap the
 * card rebuild left closed (card.json filed the orientation under
 * notExposed.dividerVertical pending a coordinator decision; this
 * exposure is that decision): the orientation layout (pure data helper,
 * the androidx VerticalDivider mapping), the catalog's vertical demo
 * rendering through the honesty panel, and a horizontal regression
 * smoke on the card fixture (full horizontal coverage — insets, data
 * pins, theme reactivity — lives in card.test.tsx).
 *
 * EVIDENCE BOUNDARY (card.test.tsx precedent): the headless API reads
 * TEXT spans only — the rule is a View — so color assertions ride the
 * card fixture's probe bound to `dividerColors`; the orientation
 * GEOMETRY is pinned through the pure `dividerOrientationStyle` helper
 * (field-wise, no theme read). The rendered stretch itself (alignSelf
 * against a row parent) is not headlessly measurable — covered by the
 * catalog demo mounting (containment.test.tsx's honesty pass runs the
 * same demo) and inspection.
 */

import { expect, open, test } from "nsh/test";

import { dividerOrientationStyle } from "./index";

test("orientation layout (pure data): vertical = 1pt fixed width + stretch, horizontal = the 1dp row", () => {
  // androidx VerticalDivider: fillMaxHeight().width(thickness) on the
  // SAME DividerTokens (Divider.kt) — nsh maps fillMaxHeight to
  // alignSelf:"stretch" (a row parent's cross size; Compose's
  // fillMaxHeight needs bounded constraints the same way).
  expect(dividerOrientationStyle("vertical")).toEqual({ width: 1, alignSelf: "stretch" });
  // The default and the explicit horizontal stay the legacy row.
  expect(dividerOrientationStyle(undefined)).toEqual({ height: 1 });
  expect(dividerOrientationStyle("horizontal")).toEqual({ height: 1 });
});

test("the catalog's vertical demo renders (and its placeholder is gone)", async () => {
  const app = await open("../../../playground/App.tsx");
  await app.press("id:entry-divider");
  await app.waitFor("id:detail-page");
  expect(app.shows("id:demo-divider-vertical")).toBe(true);
  expect(app.shows("id:not-implemented-divider-vertical")).toBe(false);
});

test("horizontal regression smoke: the card fixture's rules + resolver probe are untouched", async () => {
  const app = await open("../../../playground/fixtures/card.tsx");
  // The probe (dividerColors → outline-variant) and the four rules still
  // render after the orientation change (light smoke — the deep pins are
  // card.test.tsx's).
  expect(app.texts()).toContain("probe-divider-color");
  expect(app.spanStyle("id:probe-divider-color >> text:probe-divider-color").color).toBe(
    "#cac4d0ff",
  );
});
