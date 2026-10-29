/**
 * Targeted validation for the token-stack List/ListItem rebuild (the hub's
 * md.comp.list set, expressive variant applied): the real text spans
 * (colors + typescale per role), the selection swap with an ENABLED
 * positive control before any disabled assertion (false-pass guard), the
 * resolver probes for the View/Canvas colors (containers, state layers,
 * icons — spanStyle cannot read those), light/dark re-resolution, the
 * one/two/three-line derivation + JSON geometry pins, the expressive shape
 * ladder and the additive capabilities (overline, trailing text, icon-name
 * slots, segmented variant). Theme values asserted here come from
 * /theme.json — the test fails if either the data pipeline or theme.json
 * drifts.
 */

import { expect, open, test } from "nsh/test";

import { cornerRadius, typeStyle } from "./theme";
import listData from "./tokens/list.json";
import { listItemHeight, listItemLines } from "./list";

/** theme.json values the assertions below pin to (spanStyle reports
 * `#rrggbbaa`; theme.json stores 6-digit hex the engine normalizes). */
const LIGHT = {
  surface: "#fef7ffff",
  onSurface: "#1d1b20ff",
  onSurfaceVariant: "#49454fff",
  secondaryContainer: "#e8def8ff",
  onSecondaryContainer: "#1d192bff",
};
const DARK = {
  surface: "#141218ff",
  onSurface: "#e6e0e9ff",
  onSurfaceVariant: "#cac4d0ff",
  secondaryContainer: "#4a4458ff",
  onSecondaryContainer: "#e8def8ff",
};

test("presses: an ENABLED row reports through onPress before anything else is asserted (false-pass guard)", async () => {
  const app = await open("../playground/fixtures/list.tsx");
  await app.press("id:li-a");
  expect(app.texts()).toContain("picked: alpha");
  // the selection follows the press (li-b started selected)
  expect(app.texts()).toContain("sel: a");
  await app.press("id:li-c");
  expect(app.texts()).toContain("picked: charlie");
  expect(app.texts()).toContain("sel: a");
});

test("spans: the real text rows carry the hub color rows at the label typescales", async () => {
  const app = await open("../playground/fixtures/list.tsx");
  // label-text.color = on-surface; body-large 16/400
  const headline = app.spanStyle("id:list >> text:Alpha");
  expect(headline.color).toBe(LIGHT.onSurface);
  expect(headline.fontSize).toBe(16);
  expect(headline.fontWeight).toBe(400);
  // supporting-text.color = on-surface-variant; body-medium 14 — pinned
  // on the UNSELECTED three-line row (Bravo starts selected, so its
  // supporting span rides the on-secondary-container pair)
  const supporting = app.spanStyle("id:list >> text:Three-line supporting");
  expect(supporting.color).toBe(LIGHT.onSurfaceVariant);
  expect(supporting.fontSize).toBe(14);
  // overline = label-small 11/500 on-surface-variant
  const overline = app.spanStyle("id:list >> text:Over");
  expect(overline.color).toBe(LIGHT.onSurfaceVariant);
  expect(overline.fontSize).toBe(11);
  expect(overline.fontWeight).toBe(500);
  // trailing text ("Trailing text" anatomy element) = label-small too —
  // pinned on the segmented row's ALT (Bravo's 9:41 rides the selected
  // pair)
  const trailing = app.spanStyle("id:list3 >> text:ALT");
  expect(trailing.color).toBe(LIGHT.onSurfaceVariant);
  expect(trailing.fontSize).toBe(11);
  expect(trailing.fontWeight).toBe(500);
});

test("selection: a press swaps the real span colors to the secondary-container pair", async () => {
  const app = await open("../playground/fixtures/list.tsx");
  // Bravo starts selected (secondary-container content pair)
  expect(app.spanStyle("id:list >> text:Bravo").color).toBe(LIGHT.onSecondaryContainer);
  await app.press("id:li-a");
  // Alpha took the selected pair, Bravo rides the unselected rows again
  // (the hub's enabled label-text row: headline = on-surface — the
  // on-surface-variant rows are supporting/overline/trailing)
  expect(app.spanStyle("id:list >> text:Alpha").color).toBe(LIGHT.onSecondaryContainer);
  expect(app.spanStyle("id:list >> text:Bravo").color).toBe(LIGHT.onSurface);
  // the supporting text of the unselected row stays on-surface-variant,
  // the SELECTED supporting pair is on-secondary-container (probed below)
});

test("resolver probes: the enabled rows resolve through the theme (light)", async () => {
  const app = await open("../playground/fixtures/list.tsx");
  const at = (id: string) => app.spanStyle(`id:${id} >> text:${id}`).color;
  // container = surface; content = on-surface / on-surface-variant
  expect(at("probe-container")).toBe(LIGHT.surface);
  expect(at("probe-headline")).toBe(LIGHT.onSurface);
  expect(at("probe-supporting")).toBe(LIGHT.onSurfaceVariant);
  expect(at("probe-overline")).toBe(LIGHT.onSurfaceVariant);
  expect(at("probe-leading-icon")).toBe(LIGHT.onSurfaceVariant);
  expect(at("probe-trailing-icon")).toBe(LIGHT.onSurfaceVariant);
  expect(at("probe-trailing-text")).toBe(LIGHT.onSurfaceVariant);
  // every state layer (selected and unselected rows alike) = on-surface
  expect(at("probe-state-layer")).toBe(LIGHT.onSurface);
  // pressed feedback = the layer at the pressed alpha: #1d1b20 @0.10
  expect(at("probe-ripple")).toBe("#1d1b201a");
  // hover/focus flat blends over the surface container (#fef7ff) —
  // 8-digit like every other probe (opaque = alpha ff)
  expect(at("probe-hover")).toBe("#ece5edff");
  expect(at("probe-focus")).toBe("#e8e1e9ff");
});

test("resolver probes: the selected rows swap to the secondary-container pair", async () => {
  const app = await open("../playground/fixtures/list.tsx");
  const at = (id: string) => app.spanStyle(`id:${id} >> text:${id}`).color;
  expect(at("probe-sel-container")).toBe(LIGHT.secondaryContainer);
  expect(at("probe-sel-headline")).toBe(LIGHT.onSecondaryContainer);
  expect(at("probe-sel-supporting")).toBe(LIGHT.onSecondaryContainer);
  expect(at("probe-sel-leading-icon")).toBe(LIGHT.onSecondaryContainer);
  expect(at("probe-sel-trailing-icon")).toBe(LIGHT.onSecondaryContainer);
  // the state layer color does NOT change when selected (hub rows)
  expect(at("probe-sel-ripple")).toBe("#1d1b201a");
  // the blends pre-composite over the secondary-container container
  expect(at("probe-sel-hover")).toBe("#d8cee7ff");
  expect(at("probe-sel-focus")).toBe("#d4cbe2ff");
});

test("appearance: the probes re-resolve under the dark scheme", async () => {
  const app = await open("../playground/fixtures/list.tsx");
  await app.setColorScheme("dark");
  const at = (id: string) => app.spanStyle(`id:${id} >> text:${id}`).color;
  expect(at("probe-container")).toBe(DARK.surface);
  expect(at("probe-headline")).toBe(DARK.onSurface);
  expect(at("probe-supporting")).toBe(DARK.onSurfaceVariant);
  expect(at("probe-ripple")).toBe("#e6e0e91a");
  expect(at("probe-hover")).toBe("#252229ff");
  expect(at("probe-focus")).toBe("#29272dff");
  expect(at("probe-sel-container")).toBe(DARK.secondaryContainer);
  expect(at("probe-sel-headline")).toBe(DARK.onSecondaryContainer);
  expect(at("probe-sel-hover")).toBe("#565064ff");
  expect(at("probe-sel-focus")).toBe("#5a5467ff");
  // the real labels follow too
  expect(app.spanStyle("id:list >> text:Alpha").color).toBe(DARK.onSurface);
});

test("disabled: the enabled control reports first, disabled rows reject presses", async () => {
  const app = await open("../playground/fixtures/list.tsx");
  // positive control: an enabled row of the SAME list reports
  await app.press("id:li-live");
  expect(app.texts()).toContain("picked: live");
  // the disabled rows are inert
  expect(app.enabled("id:li-frozen")).toBe(false);
  await expect(() => app.press("id:li-frozen")).rejects.toThrow();
  expect(app.texts()).toContain("picked: live");
  expect(app.enabled("id:li-kept")).toBe(false);
  await expect(() => app.press("id:li-kept")).rejects.toThrow();
  expect(app.texts()).toContain("picked: live");
});

test("disabled: the hub treatment (content on-surface @0.38, the selected container goes translucent)", async () => {
  const app = await open("../playground/fixtures/list.tsx");
  const at = (id: string) => app.spanStyle(`id:${id} >> text:${id}`).color;
  // disabled content = on-surface @0.38 (no whole-row opacity)
  expect(at("probe-dis-headline")).toBe("#1d1b2061");
  // the unselected disabled container stays surface (no hub row dims it)
  expect(at("probe-dis-container")).toBe(LIGHT.surface);
  // the SELECTED disabled container = on-surface @0.38 (hub row; the
  // androidx default keeps the plain surface — androidxDelta recorded)
  expect(at("probe-dis-sel-container")).toBe("#1d1b2061");
  expect(at("probe-dis-sel-headline")).toBe("#1d1b2061");
  // the REAL disabled spans carry the dimmed content colors
  expect(app.spanStyle("id:list2 >> text:Frozen").color).toBe("#1d1b2061");
  expect(app.spanStyle("id:list2 >> text:Kept").color).toBe("#1d1b2061");
});

test("lines: the one/two/three-line derivation and heights are the androidx ListItemType map", () => {
  expect(listItemLines({})).toBe(1);
  expect(listItemLines({ supporting: "s" })).toBe(2);
  expect(listItemLines({ overline: "o" })).toBe(2);
  expect(listItemLines({ overline: "o", supporting: "s" })).toBe(3);
  expect(listItemHeight(1)).toBe(56);
  expect(listItemHeight(2)).toBe(72);
  expect(listItemHeight(3)).toBe(88);
});

test("data pins: the container/item geometry and spacing are field-exact", () => {
  const data = listData as unknown as {
    container: { color: string; shape: string; segmentedGap: number };
    item: {
      heights: { oneLine: number; twoLine: number; threeLine: number };
      spacing: {
        leading: number;
        trailing: number;
        top: number;
        bottom: number;
        between: number;
      };
      type: { headline: string; supporting: string; overline: string; trailingText: string };
      iconSize: { value: number };
    };
  };
  expect(data.container.color).toBe("surface");
  expect(data.container.shape).toBe("large");
  expect(data.container.segmentedGap).toBe(2);
  expect(data.item.heights.oneLine).toBe(56);
  expect(data.item.heights.twoLine).toBe(72);
  expect(data.item.heights.threeLine).toBe(88);
  // 16 + 10 + content + 10 + 16; slots gap 12 (between-space)
  expect(data.item.spacing.leading).toBe(16);
  expect(data.item.spacing.trailing).toBe(16);
  expect(data.item.spacing.top).toBe(10);
  expect(data.item.spacing.bottom).toBe(10);
  expect(data.item.spacing.between).toBe(12);
  expect(data.item.type.headline).toBe("bodyLarge");
  expect(data.item.type.supporting).toBe("bodyMedium");
  expect(data.item.type.overline).toBe("labelSmall");
  expect(data.item.type.trailingText).toBe("labelSmall");
  expect(data.item.iconSize.value).toBe(20);
  // the corner tokens resolve through the theme shape scale
  expect(cornerRadius("extraSmall", 0)).toBe(4);
  expect(cornerRadius("medium", 0)).toBe(12);
  expect(cornerRadius("large", 0)).toBe(16);
});

test("data pins: the expressive shape ladder and the color rows name the hub tokens", () => {
  const data = listData as unknown as {
    shapes: {
      rest: string;
      hover: string;
      focus: string;
      pressed: string;
      selected: string;
      pressSpring: string;
    };
    colors: Record<string, string>;
    stateLayer: { hover: number; focus: number; pressed: number };
    disabled: {
      contentColor: string;
      contentOpacity: number;
      selectedContainer: string;
      selectedContainerOpacity: number;
    };
  };
  // rest extra-small → hover medium → focus/pressed/selected large
  expect(data.shapes.rest).toBe("extraSmall");
  expect(data.shapes.hover).toBe("medium");
  expect(data.shapes.focus).toBe("large");
  expect(data.shapes.pressed).toBe("large");
  expect(data.shapes.selected).toBe("large");
  // androidx animates the shapes on FastSpatial (ListItem.kt:1504)
  expect(data.shapes.pressSpring).toBe("fastSpatial");
  expect(data.colors.container).toBe("surface");
  expect(data.colors.headline).toBe("onSurface");
  expect(data.colors.supporting).toBe("onSurfaceVariant");
  expect(data.colors.leadingIcon).toBe("onSurfaceVariant");
  expect(data.colors.trailingIcon).toBe("onSurfaceVariant");
  expect(data.colors.trailingText).toBe("onSurfaceVariant");
  expect(data.colors.selectedContainer).toBe("secondaryContainer");
  expect(data.colors.selectedContent).toBe("onSecondaryContainer");
  expect(data.colors.stateLayer).toBe("onSurface");
  expect(data.stateLayer.hover).toBe(0.08);
  expect(data.stateLayer.focus).toBe(0.1);
  expect(data.stateLayer.pressed).toBe(0.1);
  expect(data.disabled.contentColor).toBe("onSurface");
  expect(data.disabled.contentOpacity).toBe(0.38);
  expect(data.disabled.selectedContainer).toBe("onSurface");
  expect(data.disabled.selectedContainerOpacity).toBe(0.38);
  // the typescale roles resolve to the M3 rows the JSON names
  const headline = typeStyle("bodyLarge");
  expect(headline.fontSize).toBe(16);
  expect(headline.lineHeight).toBe(24);
  expect(headline.fontWeight).toBe(400);
  const overline = typeStyle("labelSmall");
  expect(overline.fontSize).toBe(11);
  expect(overline.lineHeight).toBe(16);
  expect(overline.fontWeight).toBe(500);
});

test("additive slots: overline, trailing text and icon names render; segmented rows mount", async () => {
  const app = await open("../playground/fixtures/list.tsx");
  // the three-line row renders all three text rows (overline + headline +
  // supporting); the trailing text and icon-name slots mount
  expect(app.texts()).toContain("Over");
  expect(app.texts()).toContain("Charlie");
  expect(app.texts()).toContain("Three-line supporting");
  expect(app.texts()).toContain("9:41");
  // the segmented variant + its non-pressable rows render
  expect(app.texts()).toContain("Segment A");
  expect(app.texts()).toContain("Segment B");
  expect(app.texts()).toContain("ALT");
});
