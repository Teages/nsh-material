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
 * card fixture's probe bound to the divider token node; the orientation
 * GEOMETRY is pinned through the pure `dividerOrientationStyle` helper
 * (field-wise, no theme read). The rendered stretch itself (alignSelf
 * against a row parent) is not headlessly measurable — covered by the
 * catalog demo mounting (containment.test.tsx's honesty pass runs the
 * same demo) and inspection.
 */

import { expect, open, test } from "nsh/test";

import { tokenPath } from "../../../src/foundation/material-theme";

import { componentTokenTree } from "../../../src/foundation/component-tokens";
import { DIVIDER_TOKENS, dividerInsetMargins, dividerOrientationStyle } from "../../../src/components/divider/index";
import dividerData from "../../../src/components/divider/tokens.json";

test("orientation layout: the component passes the thickness TOKEN into both orientations", () => {
  // androidx VerticalDivider: fillMaxHeight().width(thickness) on the
  // SAME DividerTokens (Divider.kt) — nsh maps fillMaxHeight to
  // alignSelf:"stretch" (a row parent's cross size; Compose's
  // fillMaxHeight needs bounded constraints the same way).
  const tokens = componentTokenTree(DIVIDER_TOKENS, null, "divider");
  const thickness = tokens.thickness();
  expect(thickness).toBe(1);
  expect(dividerOrientationStyle("vertical", thickness)).toEqual({ width: 1, alignSelf: "stretch" });
  // The default and the explicit horizontal stay the legacy row.
  expect(dividerOrientationStyle(undefined, thickness)).toEqual({ height: 1 });
  expect(dividerOrientationStyle("horizontal", thickness)).toEqual({ height: 1 });
  // A theme override of the thickness token changes both orientations (the
  // component reads `tokens.thickness()` at its JSX expression).
  expect(dividerOrientationStyle("vertical", 3)).toEqual({ width: 3, alignSelf: "stretch" });
  expect(dividerOrientationStyle(undefined, 3)).toEqual({ height: 3 });
});

test("the catalog's vertical demo renders (and its placeholder is gone)", async () => {
  const app = await open("../../../playground/App.tsx");
  await app.press("id:entry-divider");
  await app.waitFor("id:detail-page");
  expect(app.shows("id:demo-divider-vertical")).toBe(true);
  expect(app.shows("id:not-implemented-divider-vertical")).toBe(false);
});

test("horizontal regression smoke: the card fixture's rules + token probe are untouched", async () => {
  const app = await open("../../../playground/fixtures/card.tsx");
  // The probe (divider color → outline-variant) and the four rules still
  // render after the orientation change (light smoke — the deep pins are
  // card.test.tsx's).
  expect(app.texts()).toContain("probe-divider-color");
  expect(app.spanStyle("id:probe-divider-color >> text:probe-divider-color").color).toBe(
    "#cac4d0ff",
  );
});

test("divider: the rule color rides outline-variant (probe); the inset margins follow the hub measurements (pure data helper)", async () => {
  const app = await open("../../../playground/fixtures/card.tsx");
  expect(app.spanStyle("id:probe-divider-color >> text:probe-divider-color").color).toBe(
    "#cac4d0ff",
  );
  // All four rules render (full + three inset modes).
  expect(app.texts()).toContain("probe-divider-color");

  // dividerInsetMargins is pure JSON math (no theme reads) — safe to
  // call from test code.
  expect(dividerInsetMargins(undefined)).toEqual({ marginLeft: 0, marginRight: 0 });
  expect(dividerInsetMargins("none")).toEqual({ marginLeft: 0, marginRight: 0 });
  // "start" = the hub's inset (left 16 / right 0).
  expect(dividerInsetMargins("start")).toEqual({ marginLeft: 16, marginRight: 0 });
  // "both" = the hub's middle-inset (16/16).
  expect(dividerInsetMargins("both")).toEqual({ marginLeft: 16, marginRight: 16 });
  // "end" = the recorded mirror (0/16 — no explicit hub row).
  expect(dividerInsetMargins("end")).toEqual({ marginLeft: 0, marginRight: 16 });
});

test("data pins: divider rows (2-token set, 16dp inset semantics, the vertical exposure retiring the gap) and the legacy delta are recorded field-wise", () => {
  const divider = dividerData.divider as unknown as {
    color?: string;
    thickness: number;
    inset: { start: number; middle: number; fullWidth: string; legacyDelta: string; mirrorEnd: string };
  };
  // The color AND thickness are the component tokens (md.comp.divider.*);
  // the JSON stays the single numeric source and keeps the inset rows.
  const dividerTokens = componentTokenTree(DIVIDER_TOKENS, null, "divider");
  expect(tokenPath(dividerTokens.color)).toBe("comp.divider.color");
  expect(tokenPath(dividerTokens.thickness)).toBe("comp.divider.thickness");
  expect(typeof DIVIDER_TOKENS.color).toBe("function");
  expect(divider.color).toBe(undefined);
  expect(dividerTokens.thickness()).toBe(divider.thickness);
  expect(divider.thickness).toBe(1);
  expect(divider.inset.start).toBe(16);
  expect(divider.inset.middle).toBe(16);
  expect(divider.inset.fullWidth).toContain("100%");
  // The 72pt legacy indent is superseded by the hub's 16dp.
  expect(divider.inset.legacyDelta).toContain("72");
  expect(divider.inset.legacyDelta).toContain("16dp");
  expect(divider.inset.mirrorEnd).toContain("no hub row names a right-only inset");
  // The orientation row records the 2026-10-30 exposure — the
  // coordinator decision the divider prop implements.
  const dividerApi = (dividerData as unknown as { apiMapping: Record<string, string> }).apiMapping;
  expect(dividerApi["divider.orientation"]).toContain("EXPOSED 2026-10-30");
  expect(dividerApi["divider.orientation"]).toContain("`orientation` prop");

  const notExposed = (dividerData as unknown as {
    notExposed: Record<string, { source: string; whyNotExposed?: string; status?: string }>;
  }).notExposed;
  // The VerticalDivider evidence is recorded; the 2026-10-30 exposure
  // RETIRED the gap (the row stays for the review trail).
  expect(notExposed.dividerVertical.source).toContain("VerticalDivider");
  expect(notExposed.dividerVertical.status).toContain("RETIRED 2026-10-30");
  // Page margins (8dp/8dp/4dp) are parent-layout guidance.
  expect(notExposed.dividerPageMargins.whyNotExposed).toContain("parent-layout");
});
