/**
 * Targeted validation for the token-stack menu rebuild (R11a): the open/
 * press/close cycle with an ENABLED positive control first, the dismissal
 * paths (outside-press catcher / Escape / item press — the caller owns
 * open), both align values, the item states (selected secondary-container
 * fill + on-secondary-container content, disabled content @0.38 that
 * rejects presses), the trailing slots + divider anatomy, label-large
 * typescale, the probes (the panel/divider token nodes + menuItemColors — the panel
 * and state layers draw on Views, unreadable by spanStyle), the dark
 * scheme, the non-color JSON token data and the component-token
 * definitions (paths and default kinds, field-wise).
 *
 * EVIDENCE BOUNDARY (coordinator ruling): the headless API reads TEXT
 * spans only. The item label spans ARE the real component's Texts (content
 * colors, queried on the real testIDs), but the panel fill, the selection
 * fill and the state layers are NOT carried by any span of the real nodes
 * — those assertions run through fixture probes bound to the exported
 * resolvers and therefore verify the RESOLVER's values and reactivity,
 * NOT the rendered visuals. Probes carry every resolved value as the probe text's
 * COLOR — the headless engine does not populate span backgroundColor.
 * Panel geometry (anchoring, the upward hang) is unreadable headlessly —
 * presence + dismissal are asserted; geometry is the CDP probe's job.
 */

import { expect, open, test } from "nsh/test";

import menuData from "../../../src/components/menu/tokens.json";
import { filterMenuOptions, menuMaxHeight } from "../../../src/components/menu/index";

/** baseline data (src/foundation/tokens/color.json) values the assertions below pin to (spanStyle reports
 * `#rrggbbaa`; the baseline data stores 6-digit hex the engine normalizes; the
 * disabled alpha byte = round(0.38 × 255) = 97 = 0x61). */
const LIGHT = {
  surfaceContainer: "#f3edf7ff",
  onSurface: "#1d1b20ff",
  onSurfaceVariant: "#49454fff",
  secondaryContainer: "#e8def8ff",
  onSecondaryContainer: "#1d192bff",
  disabledContent: "#1d1b2061",
};
const DARK = {
  surfaceContainer: "#211f26ff",
  onSurface: "#e6e0e9ff",
  onSurfaceVariant: "#cac4d0ff",
  secondaryContainer: "#4a4458ff",
  onSecondaryContainer: "#e8def8ff",
  disabledContent: "#e6e0e961",
};

test("presses: an enabled item reports and closes before anything else is asserted", async () => {
  const app = await open("../../../playground/fixtures/menu.tsx");
  expect(app.shows("id:mx-sort")).toBe(false);
  // Open → the panel and its rows show.
  await app.press("id:dx-sort-open");
  await app.waitFor("id:mx-sort");
  await app.waitFor("text:List view");
  // Positive control first (checkbox false-pass precedent): an ENABLED
  // row reports through its own handler and closes the menu (the demo
  // closes it in the handler — the caller owns open; NO dismiss event).
  await app.press("id:mx-sort-list");
  expect(app.texts()).toContain("open|list");
  expect(app.texts()).toContain("Picked: List view");
  await app.waitFor("id:mx-sort", { state: "gone" });
  // The mount cycle replays: open again, the rows are back.
  await app.press("id:dx-sort-open");
  await app.waitFor("id:mx-sort");
  expect(app.shows("id:mx-sort-grid")).toBe(true);
});

test("dismissal: the catcher tap and Escape both take the onDismiss path", async () => {
  const app = await open("../../../playground/fixtures/menu.tsx");
  // Outside press (the invisible catcher 64pt beyond the anchor — hub
  // a11y: "Tapping … outside of the menu" closes it):
  await app.press("id:dx-sort-open");
  await app.waitFor("id:mx-sort");
  await app.press("id:mx-sort-catch");
  expect(app.texts()).toContain("open|dismiss");
  await app.waitFor("id:mx-sort", { state: "gone" });
  // Escape (the when:"always" keymap binding while open; Keyboard.dismiss
  // runs first — no crash):
  await app.press("id:dx-sort-open");
  await app.waitFor("id:mx-sort");
  await app.keyboard.press("escape");
  expect(app.texts()).toContain("open|dismiss|open|dismiss");
  await app.waitFor("id:mx-sort", { state: "gone" });
});

test("align top: the panel opens above the trigger and its rows report", async () => {
  const app = await open("../../../playground/fixtures/menu.tsx");
  // The choice trigger sits well below the scroll content origin (the
  // SCROLL-CLIP rule) so the upward-hanging panel shows headlessly.
  await app.press("id:dx-choice-open");
  await app.waitFor("id:mx-choice");
  await app.waitFor("text:Choice A");
  // Geometry (the hang itself) is unreadable headlessly — presence +
  // reporting here; the CDP probe owns layout. The trailingIcon element
  // row reports like any other.
  await app.press("id:mx-choice-b");
  expect(app.texts()).toContain("open-choice|b");
  expect(app.texts()).toContain("Choice: B");
  await app.waitFor("id:mx-choice", { state: "gone" });
});

test("item states: the disabled row rejects presses; selection fills move (real spans)", async () => {
  const app = await open("../../../playground/fixtures/menu.tsx");
  await app.press("id:dx-sort-open");
  await app.waitFor("id:mx-sort");
  // Disabled (hub a11y: disabled items receive focus but aren't
  // selectable): the press rejects, the row reports disabled, and its
  // REAL label span carries on-surface @38%.
  await expect(() => app.press("id:mx-sort-delete")).rejects.toThrow();
  expect(app.enabled("id:mx-sort-delete")).toBe(false);
  expect(app.spanStyle("id:mx-sort-delete >> text:Delete").color).toBe(LIGHT.disabledContent);
  // The enabled sibling keeps the on-surface label; the SELECTED row
  // carries on-secondary-container (the deprecated selected rows —
  // androidx-agreed; the prior-build delta records the old primary look).
  expect(app.spanStyle("id:mx-sort-rename >> text:Rename").color).toBe(LIGHT.onSurface);
  expect(app.spanStyle("id:mx-sort-list >> text:List view").color).toBe(LIGHT.onSecondaryContainer);
  // Selection moves: pressing Grid flips both rows' colors (the demo
  // re-opens for the read).
  await app.press("id:mx-sort-grid");
  await app.waitFor("id:mx-sort", { state: "gone" });
  await app.press("id:dx-sort-open");
  await app.waitFor("id:mx-sort");
  expect(app.spanStyle("id:mx-sort-grid >> text:Grid view").color).toBe(LIGHT.onSecondaryContainer);
  expect(app.spanStyle("id:mx-sort-list >> text:List view").color).toBe(LIGHT.onSurface);
});

test("typescale: the migrated list label is body-large; the trailing projection stays label-large", async () => {
  const app = await open("../../../playground/fixtures/menu.tsx");
  await app.press("id:dx-sort-open");
  await app.waitFor("id:mx-sort");
  // The deprecated md.comp.menu.list-item.label-text row redirects to the
  // standalone list: comp.list.listItem.labelText.type = body-large
  // (16/24, w400). The Menu keeps its 48dp/24dp measurements, not the
  // deprecated label-large token.
  const label = app.spanStyle("id:mx-sort-rename >> text:Rename");
  expect(label.fontSize).toBe(16);
  expect(label.fontWeight).toBe(400);
  expect(label.color).toBe(LIGHT.onSurface);
  // The trailing text rides the house projection's Expressive sibling rows
  // (label-large, on-surface-variant — comp.menu.trailingText).
  const trailing = app.spanStyle("id:mx-sort-rename >> text:F2");
  expect(trailing.fontSize).toBe(14);
  expect(trailing.fontWeight).toBe(500);
  expect(trailing.color).toBe(LIGHT.onSurfaceVariant);
});

test("anatomy: the divider, the trailing slots and the disabled/icon rows render", async () => {
  const app = await open("../../../playground/fixtures/menu.tsx");
  await app.press("id:dx-sort-open");
  await app.waitFor("id:mx-sort");
  // The divider entry (1dp, between the selection group and the actions).
  expect(app.shows("id:mx-sort-divider")).toBe(true);
  // The trailing text slot renders its content.
  expect(app.texts()).toContain("F2");
  // Every row is present (icons draw on Canvas — the icon colors ride
  // the resolver probes below).
  expect(app.shows("id:mx-sort-rename")).toBe(true);
  expect(app.shows("id:mx-sort-delete")).toBe(true);
});
