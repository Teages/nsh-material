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
import { MENU_TOKENS } from "../../../src/components/menu/tokens";

/** baseline data (src/foundation/tokens/color.json) values the assertions below pin to (spanStyle reports
 * `#rrggbbaa`; the baseline data stores 6-digit hex the engine normalizes; the
 * disabled alpha byte = round(0.38 × 255) = 97 = 0x61). */
const LIGHT = {
  surfaceContainer: "#f3edf7ff",
  onSurface: "#1d1b20ff",
  onSurfaceVariant: "#49454fff",
  secondaryContainer: "#e8def8ff",
  onSecondaryContainer: "#1d192bff",
  outlineVariant: "#cac4d0ff",
  disabledContent: "#1d1b2061",
};
const DARK = {
  surfaceContainer: "#211f26ff",
  onSurface: "#e6e0e9ff",
  onSurfaceVariant: "#cac4d0ff",
  secondaryContainer: "#4a4458ff",
  onSecondaryContainer: "#e8def8ff",
  outlineVariant: "#49454fff",
  disabledContent: "#e6e0e961",
};

test("cascading: the submenu opens at the row's side and selection reports through the parent menu", async () => {
  const app = await open("../../../playground/fixtures/menu-gaps.tsx");
  await app.press("id:dx-cascade-open");
  await app.waitFor("id:mx-cascade");
  expect(app.shows("id:mx-cascade-sub")).toBe(false);
  // Press the row: the side panel opens (hub guidelines: next to the
  // parent item, without covering it).
  await app.press("id:mx-cascade-spacing");
  await app.waitFor("id:mx-cascade-sub");
  await app.waitFor("text:1.0");
  expect(app.shows("id:mx-cascade-copy")).toBe(true);
  // REAL geometry: the submenu panel's onLayout origin.x equals the parent
  // row's measured width — left:100% touches the row's trailing edge, so
  // the submenu starts where the parent item ends and covers none of it.
  await app.waitUntil(() => {
    const caption = app.texts().find((t) => t.startsWith("row:"));
    if (!caption) return false;
    const [row, sub] = caption.replace("row:", "").split(" sub-x:").map(Number);
    return row > 0 && sub > 0;
  });
  const caption = app.texts().find((t) => t.startsWith("row:"))!;
  const [rowWidth, submenuX] = caption.replace("row:", "").split(" sub-x:").map(Number);
  expect(rowWidth).toBeGreaterThan(0);
  expect(submenuX).toBe(rowWidth);
  // A submenu item reports through its own handler and closes the chain
  // (the caller owns `open`, exactly like the parent menu's contract).
  await app.press("id:mx-cascade-12");
  await app.waitFor("text:Picked: 1.2");
  await app.waitFor("id:mx-cascade", { state: "gone" });
  expect(app.shows("id:mx-cascade-sub")).toBe(false);
});

test("cascading: a nested chain navigates and reports the leaf selection", async () => {
  const app = await open("../../../playground/fixtures/menu-gaps.tsx");
  await app.press("id:dx-cascade-open");
  await app.waitFor("id:mx-cascade");
  await app.press("id:mx-cascade-spacing");
  await app.waitFor("id:mx-cascade-sub");
  // The second level opens beside its own row; the first stays mounted.
  await app.press("id:mx-cascade-custom");
  await app.waitFor("id:mx-cascade-sub2");
  expect(app.shows("id:mx-cascade-sub")).toBe(true);
  await app.press("id:mx-cascade-115");
  await app.waitFor("text:Picked: 1.15");
  await app.waitFor("id:mx-cascade", { state: "gone" });
});

test("cascading: Escape closes the whole chain (submenu + parent)", async () => {
  const app = await open("../../../playground/fixtures/menu-gaps.tsx");
  await app.press("id:dx-cascade-open");
  await app.waitFor("id:mx-cascade");
  await app.press("id:mx-cascade-spacing");
  await app.waitFor("id:mx-cascade-sub");
  await app.keyboard.press("escape");
  await app.waitFor("id:mx-cascade", { state: "gone" });
  expect(app.shows("id:mx-cascade-sub")).toBe(false);
  expect(app.texts()).toContain("open|dismiss");
});

test("cascading: desktop hover opens the submenu and focus follows the next row", async () => {
  // Hover is a desktop/web input: the headless default is a phone.
  const app = await open("../../../playground/fixtures/menu-gaps.tsx", { platform: "macos" });
  await app.press("id:dx-cascade-open");
  await app.waitFor("id:mx-cascade");
  await app.hover("id:mx-cascade-spacing");
  await app.waitFor("id:mx-cascade-sub");
  // Moving onto a plain row closes the chain (hub guidelines Focus: "focus
  // follows the current hovered or focused submenu").
  await app.hover("id:mx-cascade-copy");
  await app.waitUntil(() => !app.shows("id:mx-cascade-sub"));
  expect(app.shows("id:mx-cascade-sub")).toBe(false);
});

test("scrollable: the height is capped and the last entry is reachable by scrolling", async () => {
  const app = await open("../../../playground/fixtures/menu-gaps.tsx");
  await app.press("id:dx-scroll-open");
  await app.waitFor("id:mx-scroll");
  // The panel's real frame honours the androidx-derived window cap
  // (window height - 2 × MenuVerticalMargin 48dp) — not the full 20-row
  // content height (20 × 48 + 16 = 976).
  await app.waitUntil(() => {
    const caption = app.texts().find((t) => t.startsWith("height:"));
    return caption != null && !caption.startsWith("height:0 ");
  });
  const caption = app.texts().find((t) => t.startsWith("height:"))!;
  const height = Number(caption.replace("height:", "").split(" cap:")[0]);
  const cap = Number(caption.split(" cap:")[1]);
  expect(height).toBeGreaterThan(0);
  expect(height).toBeLessThan(976);
  expect(height).toBeLessThanOrEqual(cap);
  // The last row is outside the viewport until the menu scrolls; it is in
  // the Scroll's content, so `shows` may find it, but pressing it must be
  // reachable after a real scroll.
  await app.scroll("id:mx-scroll", 480);
  await app.waitFor("id:mx-scroll-19");
  await app.press("id:mx-scroll-19");
  await app.waitFor("text:Picked: Item 20");
  await app.waitFor("id:mx-scroll", { state: "gone" });
});
