/**
 * Targeted validation for the token-stack List/ListItem rebuild (the hub's
 * md.comp.list set, expressive variant applied): the real text spans
 * (colors + typescale per role), the selection swap with an ENABLED
 * positive control before any disabled assertion (false-pass guard), the
 * resolver probes for the View/Canvas colors (containers, state layers,
 * icons — spanStyle cannot read those), light/dark re-resolution, the
 * one/two/three-line derivation + JSON geometry pins, the expressive shape
 * ladder, the component-token definition (./tokens.ts) and the
 * additive capabilities (overline, trailing text, icon-name slots, segmented
 * variant, the md.comp.list.expand group, the long-press selection mode,
 * swipe-to-dismiss with its disabled contract). Theme values asserted here
 * come from src/foundation/tokens/color.json — the test fails if either the data pipeline or
 * the baseline color data drifts.
 */

import { expect, open, test } from "nsh/test";

import { tokenPath } from "../../../src/foundation/material-theme";
import { componentTokenTree } from "../../../src/foundation/component-tokens";
import type { ComponentTokenTree } from "../../../src/foundation/component-tokens";
import { LIST_TOKEN_NAME, LIST_TOKENS, type ListTokenContract } from "../../../src/components/list/tokens";
import { STATE_LAYER_OPACITY, cornerRadius, typeStyle } from "../../../src/foundation/theme";
import listData from "../../../src/components/list/tokens.json";
import { listFocusIndicator, listItemHeight, listItemLines } from "../../../src/components/list/index";

/** baseline data (src/foundation/tokens/color.json) values the assertions below pin to (spanStyle reports
 * `#rrggbbaa`; the baseline data stores 6-digit hex the engine normalizes). */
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
  const app = await open("../../../playground/fixtures/list.tsx");
  await app.press("id:li-a");
  expect(app.texts()).toContain("picked: alpha");
  // the selection follows the press (li-b started selected)
  expect(app.texts()).toContain("sel: a");
  await app.press("id:li-c");
  expect(app.texts()).toContain("picked: charlie");
  expect(app.texts()).toContain("sel: a");
});

test("spans: the real text rows carry the hub color rows at the label typescales", async () => {
  const app = await open("../../../playground/fixtures/list.tsx");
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
  const app = await open("../../../playground/fixtures/list.tsx");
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
  const app = await open("../../../playground/fixtures/list.tsx");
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
  const app = await open("../../../playground/fixtures/list.tsx");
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
  const app = await open("../../../playground/fixtures/list.tsx");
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
  const app = await open("../../../playground/fixtures/list.tsx");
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
  const app = await open("../../../playground/fixtures/list.tsx");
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

test("data pins: the hub row tree is field-exact (md.comp.list.*)", () => {
  // Every geometry/type/shape row the hub publishes is a TOKEN under its own
  // name now; the old JSON duplicates are gone (./tokens.json keeps provenance).
  const t = componentTokenTree(LIST_TOKENS, null, LIST_TOKEN_NAME);
  expect(t.container.shape()).toBe("large");
  expect(t.segmented.gap()).toBe(2);
  expect(t.listItem.container.elevation().dp).toBe(0);
  expect(t.listItem.container.expressive.shape()).toBe("extraSmall");
  // heights: 56/72/88 (list-item.<one|two|three>-line.container.height)
  expect(t.listItem.oneLine.container.height()).toBe(56);
  expect(t.listItem.twoLine.container.height()).toBe(72);
  expect(t.listItem.threeLine.container.height()).toBe(88);
  // 16 + 10 + content + 10 + 16; slots gap 12 (between-space)
  expect(t.listItem.leadingSpace()).toBe(16);
  expect(t.listItem.trailingSpace()).toBe(16);
  expect(t.listItem.topSpace()).toBe(10);
  expect(t.listItem.bottomSpace()).toBe(10);
  expect(t.listItem.betweenSpace()).toBe(12);
  // expressive icon sizes (the baseline 24dp rows are transcribed-not-applied)
  expect(t.listItem.leadingIcon.expressive.size()).toBe(20);
  expect(t.listItem.trailingIcon.expressive.size()).toBe(20);
  // the four TYPOGRAPHY rows: body-large / body-medium / label-small
  expect(t.listItem.labelText.type().fontSize).toBe(16);
  expect(t.listItem.labelText.type().lineHeight).toBe(24);
  expect(t.listItem.labelText.type().fontWeight).toBe(400);
  expect(t.listItem.supportingText.type().fontSize).toBe(14);
  expect(t.listItem.overline.type().fontSize).toBe(11);
  expect(t.listItem.trailingSupportingText.type().fontSize).toBe(11);
  expect(t.listItem.trailingSupportingText.type().fontWeight).toBe(500);
  // the sys state-layer rates, read through each interaction row
  expect(t.listItem.hover.stateLayer.opacity()).toBe(STATE_LAYER_OPACITY.hover);
  expect(t.listItem.focus.stateLayer.opacity()).toBe(STATE_LAYER_OPACITY.focus);
  expect(t.listItem.pressed.stateLayer.opacity()).toBe(STATE_LAYER_OPACITY.pressed);
  expect(t.listItem.selected.hover.stateLayer.opacity()).toBe(STATE_LAYER_OPACITY.hover);
  // the disabled pairs (on-surface @0.38 / state layer @0.1)
  expect(t.listItem.disabled.labelText.opacity()).toBe(0.38);
  expect(t.listItem.disabled.leadingIcon.opacity()).toBe(0.38);
  expect(t.listItem.selected.disabled.container.opacity()).toBe(0.38);
  expect(t.listItem.disabled.stateLayer.opacity()).toBe(0.1);
  // corner tokens resolve through the theme shape scale
  expect(cornerRadius(t.listItem.container.expressive.shape(), 0)).toBe(4);
  expect(cornerRadius(t.listItem.hovered.container.expressive.shape(), 0)).toBe(12);
  expect(cornerRadius(t.listItem.focused.container.expressive.shape(), 0)).toBe(16);
});

test("data pins: the expressive shape ladder names the hub tokens", () => {
  const t = componentTokenTree(LIST_TOKENS, null, LIST_TOKEN_NAME);
  // rest extra-small → hover medium → focus/pressed/selected large
  expect(t.listItem.container.expressive.shape()).toBe("extraSmall");
  expect(t.listItem.hovered.container.expressive.shape()).toBe("medium");
  expect(t.listItem.focused.container.expressive.shape()).toBe("large");
  expect(t.listItem.pressed.container.expressive.shape()).toBe("large");
  expect(t.listItem.selected.container.expressive.shape()).toBe("large");
  expect(t.listItem.selected.hovered.container.expressive.shape()).toBe("large");
  expect(t.listItem.selected.focused.container.expressive.shape()).toBe("large");
  expect(t.listItem.selected.pressed.container.expressive.shape()).toBe("large");
  expect(t.listItem.disabled.container.expressive.shape()).toBe("extraSmall");
  expect(t.listItem.selected.disabled.container.expressive.shape()).toBe("large");
  // androidx animates the shapes on FastSpatial (ListItem.kt:1504)
  const data = listData as unknown as {
    motion: { pressSpring: string };
    shapes?: unknown;
    colors?: unknown;
    stateLayer?: unknown;
    disabled?: unknown;
  };
  expect(data.motion.pressSpring).toBe("fastSpatial");
  // The row values moved to the component tokens (./tokens.ts); the JSON keeps
  // no shape/color/state-layer duplicates.
  expect(data.shapes).toBe(undefined);
  expect(data.colors).toBe(undefined);
  expect(data.stateLayer).toBe(undefined);
  expect(data.disabled).toBe(undefined);
  // the typescale roles still resolve to the M3 rows the columns reference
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
  const app = await open("../../../playground/fixtures/list.tsx");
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

const LIGHT_SURFACE_CONTAINER = "#f3edf7ff"; // baseline surfaceContainer (light)

test("expand: the group toggles the folder and the chip resolves through md.comp.list.expand", async () => {
  const app = await open("../../../playground/fixtures/list.tsx");
  // closed at rest: no child rows, the caption tracks the state
  expect(app.texts()).toContain("expand: closed");
  expect(app.shows("id:lx-docs")).toBe(false);
  // the chip probes resolve the token rows (surface collapsed /
  // surface-container expanded, icon on-surface, items keep the surface)
  const at = (id: string) => app.spanStyle(`id:${id} >> text:${id}`).color;
  expect(at("probe-exp-chip-collapsed")).toBe(LIGHT.surface);
  expect(at("probe-exp-chip-expanded")).toBe(LIGHT_SURFACE_CONTAINER);
  expect(at("probe-exp-chip-icon")).toBe(LIGHT.onSurface);
  expect(at("probe-exp-item")).toBe(LIGHT.surface);
  // pressing the header reveals the children (positive control: the child
  // press reports, so the revealed rows are the real ones)
  await app.press("id:lx-head");
  await app.waitUntil(() => app.texts().includes("expand: open"));
  expect(app.shows("id:lx-docs")).toBe(true);
  expect(app.shows("id:lx-movies")).toBe(true);
  await app.press("id:lx-docs");
  expect(app.texts()).toContain("picked: docs");
  // collapse: the children leave the tree
  await app.press("id:lx-head");
  await app.waitUntil(() => !app.texts().includes("expand: open"));
  expect(app.shows("id:lx-movies")).toBe(false);
});

test("long-press: enters the selection mode with the row selected; taps toggle; emptying or the toolbar action exits", async () => {
  const app = await open("../../../playground/fixtures/list.tsx");
  const mode = () => app.texts().find((t) => t.startsWith("mode: "))!;
  // at rest the mode is off and a plain tap is NOT a selection
  expect(mode()).toBe("mode: off · picked: none · tapped: none");
  await app.press("id:lp-mail");
  expect(mode()).toBe("mode: off · picked: none · tapped: Mail row");
  // the long press selects the row AND enters the mode (hub
  // interaction/selection.md); the press handler does not follow
  await app.longPress("id:lp-mail");
  await app.waitUntil(() => mode().startsWith("mode: on"));
  expect(mode()).toContain("picked: mail");
  // in the mode, taps toggle additional rows (the exit control appears)
  await app.press("id:lp-star");
  expect(mode()).toContain("picked: mail, star");
  await app.press("id:lp-star");
  expect(mode()).toContain("picked: mail");
  // unselecting everything exits the mode
  await app.press("id:lp-mail");
  await app.waitUntil(() => mode().startsWith("mode: off"));
  expect(mode()).toContain("picked: none");
  // the toolbar action exits too
  await app.longPress("id:lp-phone");
  await app.waitUntil(() => mode().startsWith("mode: on"));
  await app.press("id:mode-exit");
  await app.waitUntil(() => mode().startsWith("mode: off"));
  expect(mode()).toContain("picked: none");
});

test("swipe probe: a non-pressable row dismisses (mechanism isolation)", async () => {
  const app = await open("../../../playground/fixtures/list.tsx");
  await app.drag("id:sw-naked", { x: -300 });
  await app.waitUntil(() => app.texts().some((t) => t.includes("dismissed: naked")));
}, 15000);

test("swipe: a leftward drag dismisses the row; the blocked direction springs back (the row stays pressable at rest)", async () => {
  const app = await open("../../../playground/fixtures/list.tsx");
  // positive control: the row is alive and hit-testable before anything
  await app.press("id:sw-row-bravo");
  expect(app.texts()).toContain("taps(bravo): 1");
  // the direction-gated row (startToEnd) blocks the same leftward drag:
  // no dismissal, and the press proves the row SPRANG BACK to rest — a
  // row still displaced off its frame is not hit-testable
  await app.drag("id:sw-locked", { x: -300 });
  await app.press("id:sw-row-locked");
  expect(app.texts()).toContain("taps(locked): 1");
  expect(app.texts()).toContain("dismissed: none · 0 dismissed · 4 left");
  // the drag harness always carries fling-level velocity, so the projected
  // settle crosses the 56dp threshold (Nonetokens.json §dismiss
  // harnessDelta): the row flies off and the caller removes it — the
  // dismiss counter is strictly per-event. ENGINE FINDING (observed, not
  // worked around here): after an Each-row removal, subsequent synthetic
  // presses in the demo stop landing — so the dismissal is this test's
  // LAST interaction.
  await app.drag("id:sw-alpha", { x: -300 });
  await app.waitUntil(() =>
    app.texts().includes("dismissed: alpha endToStart · 1 dismissed · 3 left"),
  );
  expect(app.texts()).toContain("dismissed: alpha endToStart · 1 dismissed · 3 left");
  expect(app.shows("id:sw-row-alpha")).toBe(false);
}, 20000);

test("swipe disabled contract: a frozen row never claims a FULL swipe — the row stays, the counter stays 0, and the offsetRef reader reports 0", async () => {
  // EVIDENCE BOUNDARY: the settle spring runs to completion inside a
  // drag step (a step waits for the app to go quiet, and headless timers
  // do not interleave with a step), so mid-flight displacement is NOT
  // deterministically observable headlessly. What IS deterministic — and
  // asserted here — is the final state after a FULL swipe past the 56dp
  // threshold against a frozen row: the binding guard must have denied
  // the gesture entirely. The reader values come from the component's
  // own offsetRef diagnostic (the UI-thread animated value).
  const app = await open("../../../playground/fixtures/list.tsx");
  // positive control for the reader channel itself: at rest every row
  // reports 0 through its offsetRef
  await app.press("id:sw-read");
  await app.waitUntil(() =>
    app.texts().some((t) => t.startsWith("read: ") && t.includes("naked=0")),
  );
  // freeze alpha, then the FULL swipe past the threshold: no dismissal,
  // the row is still mounted (exactly once), the onDismiss counter did
  // not move, and the row's engine value is 0 (never displaced)
  await app.press("id:sw-freeze");
  await app.waitFor("text:Frozen: alpha");
  await app.drag("id:sw-alpha", { x: -300 });
  await app.press("id:sw-read");
  await app.waitUntil(() =>
    app.texts().some((t) => t.startsWith("read: ") && t.includes("alpha=0")),
  );
  expect(app.texts()).toContain("dismissed: none · 0 dismissed · 4 left");
  expect(app.shows("id:sw-row-alpha")).toBe(true);
  expect(app.count("id:sw-row-alpha")).toBe(1);
  // the row is functional again the moment it is unfrozen: the same FULL
  // swipe dismisses it exactly once (the counter never double-fires)
  await app.press("id:sw-freeze");
  await app.waitFor("text:Freeze: alpha");
  await app.drag("id:sw-alpha", { x: -300 });
  await app.waitUntil(() =>
    app.texts().includes("dismissed: alpha endToStart · 1 dismissed · 3 left"),
  );
  expect(app.shows("id:sw-row-alpha")).toBe(false);
}, 30000);

test("token path pins: every hub row is addressable under comp.list.*", () => {
  // The accessor tree is the SAME tree the resolver and a theme override read
  // (component-tokens caches per (scope, name, defaults)), so these pins are
  // the actual override addresses, not a parallel spelling.
  const t = componentTokenTree(LIST_TOKENS, null, LIST_TOKEN_NAME);
  expect(tokenPath(t.container.shape)).toBe("comp.list.container.shape");
  expect(tokenPath(t.segmented.gap)).toBe("comp.list.segmented.gap");
  expect(tokenPath(t.focus.indicator.color)).toBe("comp.list.focus.indicator.color");
  expect(tokenPath(t.focus.indicator.thickness)).toBe(
    "comp.list.focus.indicator.thickness",
  );
  expect(tokenPath(t.focus.indicator.outline.offset)).toBe(
    "comp.list.focus.indicator.outline.offset",
  );
  // container + enabled content/type/geometry rows
  expect(tokenPath(t.listItem.container.color)).toBe("comp.list.listItem.container.color");
  expect(tokenPath(t.listItem.container.elevation)).toBe(
    "comp.list.listItem.container.elevation",
  );
  expect(tokenPath(t.listItem.container.expressive.shape)).toBe(
    "comp.list.listItem.container.expressive.shape",
  );
  expect(tokenPath(t.listItem.oneLine.container.height)).toBe(
    "comp.list.listItem.oneLine.container.height",
  );
  expect(tokenPath(t.listItem.twoLine.container.height)).toBe(
    "comp.list.listItem.twoLine.container.height",
  );
  expect(tokenPath(t.listItem.threeLine.container.height)).toBe(
    "comp.list.listItem.threeLine.container.height",
  );
  expect(tokenPath(t.listItem.labelText.color)).toBe("comp.list.listItem.labelText.color");
  expect(tokenPath(t.listItem.labelText.size)).toBe("comp.list.listItem.labelText.size");
  expect(tokenPath(t.listItem.labelText.lineHeight)).toBe(
    "comp.list.listItem.labelText.lineHeight",
  );
  expect(tokenPath(t.listItem.labelText.type)).toBe("comp.list.listItem.labelText.type");
  expect(tokenPath(t.listItem.supportingText.color)).toBe(
    "comp.list.listItem.supportingText.color",
  );
  expect(tokenPath(t.listItem.supportingText.type)).toBe(
    "comp.list.listItem.supportingText.type",
  );
  expect(tokenPath(t.listItem.overline.type)).toBe("comp.list.listItem.overline.type");
  expect(tokenPath(t.listItem.trailingSupportingText.type)).toBe(
    "comp.list.listItem.trailingSupportingText.type",
  );
  expect(tokenPath(t.listItem.leadingIcon.color)).toBe(
    "comp.list.listItem.leadingIcon.color",
  );
  expect(tokenPath(t.listItem.leadingIcon.expressive.size)).toBe(
    "comp.list.listItem.leadingIcon.expressive.size",
  );
  expect(tokenPath(t.listItem.trailingIcon.expressive.size)).toBe(
    "comp.list.listItem.trailingIcon.expressive.size",
  );
  expect(tokenPath(t.listItem.leadingSpace)).toBe("comp.list.listItem.leadingSpace");
  expect(tokenPath(t.listItem.trailingSpace)).toBe("comp.list.listItem.trailingSpace");
  expect(tokenPath(t.listItem.topSpace)).toBe("comp.list.listItem.topSpace");
  expect(tokenPath(t.listItem.bottomSpace)).toBe("comp.list.listItem.bottomSpace");
  expect(tokenPath(t.listItem.betweenSpace)).toBe("comp.list.listItem.betweenSpace");
  // every interaction row of either selection state owns color AND opacity
  for (const row of [t.listItem, t.listItem.selected]) {
    for (const state of [row.hover, row.focus, row.pressed]) {
      expect(tokenPath(state.stateLayer.color)).toMatch(
        /^comp\.list\.listItem\.(selected\.)?(hover|focus|pressed)\.stateLayer\.color$/,
      );
      expect(tokenPath(state.stateLayer.opacity)).toMatch(
        /^comp\.list\.listItem\.(selected\.)?(hover|focus|pressed)\.stateLayer\.opacity$/,
      );
    }
  }
  expect(tokenPath(t.listItem.hovered.container.expressive.shape)).toBe(
    "comp.list.listItem.hovered.container.expressive.shape",
  );
  expect(tokenPath(t.listItem.focused.container.expressive.shape)).toBe(
    "comp.list.listItem.focused.container.expressive.shape",
  );
  expect(tokenPath(t.listItem.pressed.container.expressive.shape)).toBe(
    "comp.list.listItem.pressed.container.expressive.shape",
  );
  // the selected content + interaction rows
  expect(tokenPath(t.listItem.selected.container.color)).toBe(
    "comp.list.listItem.selected.container.color",
  );
  expect(tokenPath(t.listItem.selected.container.expressive.shape)).toBe(
    "comp.list.listItem.selected.container.expressive.shape",
  );
  expect(tokenPath(t.listItem.selected.labelText.color)).toBe(
    "comp.list.listItem.selected.labelText.color",
  );
  expect(tokenPath(t.listItem.selected.leadingIcon.color)).toBe(
    "comp.list.listItem.selected.leadingIcon.color",
  );
  expect(tokenPath(t.listItem.selected.hover.leadingIcon.color)).toBe(
    "comp.list.listItem.selected.hover.leadingIcon.color",
  );
  expect(tokenPath(t.listItem.selected.hover.stateLayer.opacity)).toBe(
    "comp.list.listItem.selected.hover.stateLayer.opacity",
  );
  // the disabled pairs + the selected disabled container
  expect(tokenPath(t.listItem.disabled.labelText.color)).toBe(
    "comp.list.listItem.disabled.labelText.color",
  );
  expect(tokenPath(t.listItem.disabled.labelText.opacity)).toBe(
    "comp.list.listItem.disabled.labelText.opacity",
  );
  expect(tokenPath(t.listItem.disabled.stateLayer.opacity)).toBe(
    "comp.list.listItem.disabled.stateLayer.opacity",
  );
  expect(tokenPath(t.listItem.selected.disabled.container.color)).toBe(
    "comp.list.listItem.selected.disabled.container.color",
  );
  expect(tokenPath(t.listItem.selected.disabled.container.opacity)).toBe(
    "comp.list.listItem.selected.disabled.container.opacity",
  );
  // the expand set's rows
  expect(tokenPath(t.expand.container.shape)).toBe("comp.list.expand.container.shape");
  expect(tokenPath(t.expand.trailingIcon.shape)).toBe(
    "comp.list.expand.trailingIcon.shape",
  );
  expect(tokenPath(t.expand.collapsed.listItem.trailingIcon.container.color)).toBe(
    "comp.list.expand.collapsed.listItem.trailingIcon.container.color",
  );
  expect(tokenPath(t.expand.expanded.listItem.container.color)).toBe(
    "comp.list.expand.expanded.listItem.container.color",
  );
  // the typography aggregates are DERIVATIONS over their column rows
  const def = LIST_TOKENS as unknown as {
    listItem: {
      labelText: Record<string, unknown>;
      supportingText: Record<string, unknown>;
      overline: Record<string, unknown>;
      trailingSupportingText: Record<string, unknown>;
    };
  };
  for (const row of [
    def.listItem.labelText,
    def.listItem.supportingText,
    def.listItem.overline,
    def.listItem.trailingSupportingText,
  ]) {
    expect("derive" in (row.type as object)).toBe(true);
    for (const column of ["font", "lineHeight", "size", "tracking", "weight"]) {
      expect(column in row).toBe(true);
    }
  }
  // ./tokens.json keeps provenance/behavior only — no row values, no colors.
  const raw = listData as unknown as Record<string, unknown>;
  expect("container" in raw).toBe(false);
  expect("item" in raw).toBe(false);
  expect("shapes" in raw).toBe(false);
  expect("colors" in raw).toBe(false);
  expect("disabled" in raw).toBe(false);
});

test("a column override reaches the label Text; geometry, state and interaction rows reach their consumers", async () => {
  const app = await open("../../../playground/fixtures/list-override.tsx");
  // the derived aggregate sees the overridden size …
  expect(app.texts()).toContain("15");
  // … and the REAL label span carries it while the untouched columns stay at
  // their body-large rows (24 line, w400).
  const span = app.spanStyle("id:lo-row >> text:Override row");
  expect(span.fontSize).toBe(15);
  expect(span.fontWeight).toBe(400);
  // the geometry row through the same helper the renderer reads
  expect(app.texts()).toContain("64");
  // the state-layer opacity override composes at THAT row's alpha:
  // on-surface #1d1b20 @0.2 = #1d1b2033 (not the default #1d1b2014)
  expect(app.texts()).toContain("#1d1b2033");
  // the selected interaction CONTENT row reaches the component resolver
  expect(app.texts()).toContain("#00ff00ff");
});

test("data pins: the expand geometry and the dismiss thresholds name their sources", () => {
  const data = listData as unknown as {
    expand: {
      chipSize: number;
      containerShape?: string;
      trailingIconShape?: string;
      itemContainerColor?: string;
      collapsedChipContainerColor?: string;
      expandedChipContainerColor?: string;
      chipIconColor?: string;
    };
    measurements: { dismiss: { positionalThreshold: number; velocityThreshold: number } };
  };
  // md.comp.list.expand (hub specs.md List - Expand) — the shapes are tokens
  // now (./tokens.ts); this JSON keeps only the renderer-only chip size.
  expect(data.expand.chipSize).toBe(40); // renderer decision, cited in the JSON
  expect(data.expand.containerShape).toBe(undefined);
  expect(data.expand.trailingIconShape).toBe(undefined);
  expect(data.expand.itemContainerColor).toBe(undefined);
  expect(data.expand.collapsedChipContainerColor).toBe(undefined);
  expect(data.expand.expandedChipContainerColor).toBe(undefined);
  expect(data.expand.chipIconColor).toBe(undefined);
  // androidx SwipeToDismissBox (no md.comp.list set)
  expect(data.measurements.dismiss.positionalThreshold).toBe(56);
  expect(data.measurements.dismiss.velocityThreshold).toBe(125);
});

test("focus indicator: the unpublished sys values draw no ring; assigned thickness/offset wire the nsh outline channel", () => {
  // Defaults are the hub's sys references, whose numeric values are absent
  // from both pinned snapshots (sys.json focusIndicator note): the resolver
  // produces no outline and the focus state layer stays the cue.
  expect(listFocusIndicator(componentTokenTree(LIST_TOKENS, null, LIST_TOKEN_NAME))).toEqual({});

  // A theme assignment at the published rows is CONSUMED: nsh's outline is the
  // native channel for a line OUTSIDE the row frame (a borderWidth would
  // replace it), so the ring never eats the row's own container.
  const stub = {
    focus: {
      indicator: {
        thickness: () => 3,
        outline: { offset: () => 2 },
        color: () => "#625b71",
      },
    },
  } as unknown as ComponentTokenTree<ListTokenContract>;
  expect(listFocusIndicator(stub)).toEqual({
    outlineWidth: 3,
    outlineOffset: 2,
    outlineColor: "#625b71",
    outlineStyle: "solid",
  });
});
