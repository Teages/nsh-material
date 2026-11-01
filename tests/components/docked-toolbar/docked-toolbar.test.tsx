/**
 * Targeted validation for the new DockedToolbar (Wave 6R): the hub-sourced
 * 64dp/full-width container, arrangements through real item frames, the
 * attached FAB, the trailing overflow menu, exit-always visibility
 * transitions driven by a real Scroll, and the standard/vibrant color
 * resolvers. Every geometry assertion reads an onLayout caption produced
 * by the fixture's real layout; no prose or prop pins.
 *
 * Platform note: Compose ships no docked toolbar (androidx FloatingToolbar
 * is the only toolbar there), so the hub rows are pinned from the SHARED
 * md.comp.toolbar.* token DEFINITIONS in ./docked-toolbar/tokens.ts (hub
 * specs.md/guidelines.md); the non-token measurements (item cell, arrangement
 * mapping, exit motion) stay in ./docked-toolbar/tokens.json. The renderer
 * behavior is verified headlessly. Container pixels and the exit transform
 * itself remain visual/CDP evidence (headless exposes no bounds reads and
 * never paints View backgrounds).
 */

import { expect, open, test } from "nsh/test";

import { componentTokenTree } from "../../../src/foundation/component-tokens";
import { tokenPath } from "../../../src/foundation/material-theme";
import { cornerRadius } from "../../../src/foundation/theme";
import dkData from "../../../src/components/docked-toolbar/tokens.json";
import {
  dockedToolbarColors,
  dockedToolbarJustifyContent,
  dockedToolbarOverflowCapacity,
} from "../../../src/components/docked-toolbar/index";
import {
  TOOLBAR_DISABLED_OPACITY,
  TOOLBAR_TOKEN_NAME,
  TOOLBAR_TOKENS,
} from "../../../src/components/docked-toolbar/tokens";

const LIGHT = {
  primaryContainer: "#eaddffff",
  onPrimaryContainer: "#21005dff",
  surfaceContainer: "#f3edf7ff",
  onSurface: "#1d1b20ff",
};

function parseRuntime(app: any, hidden: number, ids: string[]) {
  const hiddenLine =
    app.texts().find((t: string) => t.startsWith("Runtime hidden: ")) ?? "";
  const match = hiddenLine.match(
    /^Runtime hidden: (-?\d+) frame (\d+(?:\.\d+)?)x(\d+(?:\.\d+)?) fabRight (-?\d+(?:\.\d+)?)$/,
  );
  const itemsLine =
    app.texts().find((t: string) => t.startsWith("Runtime items: ")) ?? "";
  const fabWidthLine =
    app.texts().find((t: string) => t.startsWith("Runtime FAB width: ")) ?? "";
  const frames: Record<string, number> = {};
  for (const entry of itemsLine.slice("Runtime items: ".length).split(",")) {
    const [id, right] = entry.split("=");
    if (id && right !== undefined) frames[id] = Number(right);
  }
  return {
    hidden: match ? Number(match[1]) : -1,
    width: match ? Number(match[2]) : -1,
    height: match ? Number(match[3]) : -1,
    fabRight: match ? Number(match[4]) : -1,
    fabWidth: Number(fabWidthLine.slice("Runtime FAB width: ".length)),
    frames,
    ready: match != null && match[1] === String(hidden) && ids.every((id) => frames[id] != null),
  };
}

interface DockedJson {
  item: { iconSize: number; cell: number; shape: string; labelRole: string };
  arrangement: Record<string, string>;
  fabFallback: { width: number };
  exit: { hideDistance: number; durationMs: number };
}

const DOCKED_MEASUREMENTS = (dkData as unknown as { measurements: DockedJson }).measurements;

test("arrangement resolver: start/center/end map to the flexbox main axis", () => {
  expect(dockedToolbarJustifyContent("start")).toBe("flex-start");
  expect(dockedToolbarJustifyContent("center")).toBe("center");
  expect(dockedToolbarJustifyContent("end")).toBe("flex-end");
});

test("docked simple: the measured frame is the 64dp full-width bar and presses select", async () => {
  const app = await open("../../../playground/fixtures/floating-toolbar.tsx");
  // onLayout caption: the host wrapper is 320 wide; the docked container
  // height is the md.comp.toolbar.docked.container.height token.
  await app.waitUntil(() =>
    app.texts().some((t) => t.startsWith("Docked frame 320x64 hidden 0")),
  );
  const frame = app.texts().find((t) => t.startsWith("Docked frame ") && t.includes("selected edit")) ?? "";
  expect(frame).toContain("Docked frame 320x64");
  await app.press("id:dk-simple-d2");
  await app.waitUntil(() =>
    app.texts().some((t) => t.startsWith("Docked frame ") && t.endsWith("selected d2")),
  );
});

test("docked with FAB: the FAB sits inside the 64dp bar and reports presses", async () => {
  const app = await open("../../../playground/fixtures/floating-toolbar.tsx");
  await app.waitUntil(() =>
    app.texts().some((t) => t.startsWith("Docked FAB presses: 0 frame 320x64")),
  );
  expect(app.shows("id:dk-fab-action")).toBe(true);
  expect(app.shows("id:dk-fab-f1")).toBe(true);
  await app.press("id:dk-fab-action");
  await app.waitUntil(() => app.texts().some((t) => t.startsWith("Docked FAB presses: 1 frame 320x64")));
});

test("docked overflow: trailing actions leave the bar and stay reachable through the menu", async () => {
  const app = await open("../../../playground/fixtures/floating-toolbar.tsx");
  // 250dp host: two 48dp actions + the trigger at the 32dp spacing
  // (32 padding + 2*48 + 2*32 + 48 = 240), so four of six actions hide.
  await app.waitUntil(() => app.texts().some((t) => t === "Docked overflow hidden: 4"));
  expect(app.shows("id:dk-overflow-o1")).toBe(true);
  expect(app.shows("id:dk-overflow-o2")).toBe(true);
  expect(app.shows("id:dk-overflow-o3")).toBe(false);
  await app.press("id:dk-overflow-overflow-button");
  await app.waitFor("id:dk-overflow-overflow-menu");
  expect(app.texts()).toContain("Six");
  await app.press("id:dk-overflow-overflow-menu-o6");
  await app.waitUntil(() =>
    app.texts().some((t) => t.startsWith("Docked frame ") && t.endsWith("selected o6")),
  );
  await app.waitFor("id:dk-overflow-overflow-menu", { state: "gone" });
});

test("docked exit-always: scrolling down hides the bar and scrolling back re-enters it", async () => {
  const app = await open("../../../playground/fixtures/floating-toolbar.tsx");
  expect(app.texts()).toContain("Docked visible: true offset 0");
  await app.scroll("id:dk-exit-scroll", 120);
  await app.waitUntil(() => app.texts().some((t) => t.startsWith("Docked visible: false")));
  // Scrolling up past the previous offset flips it back on screen.
  await app.scroll("id:dk-exit-scroll", -120);
  await app.waitUntil(() => app.texts().some((t) => t.startsWith("Docked visible: true")));
});

test("docked arrangements: real first-item x frames follow start < center < end", async () => {
  const app = await open("../../../playground/fixtures/floating-toolbar.tsx");
  await app.waitUntil(() => app.texts().some((t) => /^Arrange x: \d+ \/ \d+ \/ \d+$/.test(t)));
  const caption = app.texts().find((t) => t.startsWith("Arrange x: ")) ?? "";
  const [start, center, end] = caption
    .slice("Arrange x: ".length)
    .split(" / ")
    .map(Number);
  // 300dp host, 16dp leading/trailing, 3*48 + 2*32 = 208 content:
  // start x = 16; center = 16 + (300-32-208)/2 = 46; end = 300-16-208 = 76.
  expect(start).toBe(16);
  expect(center).toBe(46);
  expect(end).toBe(76);
  expect(start).toBeLessThan(center);
  expect(center).toBeLessThan(end);
});

test("docked vibrant: the resolver reads the vibrant color set (probe + real selection)", async () => {
  const app = await open("../../../playground/fixtures/floating-toolbar.tsx");
  // The probes bind dockedToolbarColors, the component's own resolver.
  expect(app.spanStyle("id:probe-dk-vibrant-container >> text:probe-dk-vibrant-container").color).toBe(
    LIGHT.primaryContainer,
  );
  expect(app.spanStyle("id:probe-dk-vibrant-content >> text:probe-dk-vibrant-content").color).toBe(
    LIGHT.onPrimaryContainer,
  );
  expect(
    app.spanStyle(
      "id:probe-dk-vibrant-selected-container >> text:probe-dk-vibrant-selected-container",
    ).color,
  ).toBe(LIGHT.surfaceContainer);
  expect(
    app.spanStyle(
      "id:probe-dk-vibrant-selected-content >> text:probe-dk-vibrant-selected-content",
    ).color,
  ).toBe(LIGHT.onSurface);
  // The standard container probe (surface-container) differs from the
  // vibrant primary-container fill.
  expect(app.spanStyle("id:probe-dk-container >> text:probe-dk-container").color).toBe(
    LIGHT.surfaceContainer,
  );
  // Real selection: the vibrant unselected row reports.
  await app.press("id:dk-vibrant-v2");
  await app.waitUntil(() =>
    app.texts().some((t) => t.startsWith("Docked frame ") && t.endsWith("selected v2")),
  );
});

test("docked FAB reservation: real item + FAB frames stay inside the bar and overflow appears only when needed", async () => {
  const app = await open("../../../playground/fixtures/floating-toolbar.tsx");
  const ids = ["r1", "r2", "r3", "r4"];

  // The capacity arithmetic reserves the FAB slot; the JSX render now
  // groups the actions so the FAB gap is exactly the reserved 8dp:
  // available 320 with 4 actions, 48dp cells, 32dp between-space,
  // 32dp padding and a 56+8 FAB reserve -> only 2 actions fit before the
  // 48dp trigger (32+64+2*48+2*32+48 = 304 <= 320; a third needs 384).
  expect(
    dockedToolbarOverflowCapacity({
      count: 4,
      available: 320,
      itemMain: 48,
      overflowMain: 48,
      betweenSpace: 32,
      padding: 32,
      fabReserve: 56 + 8,
    }),
  ).toBe(2);
  expect(
    dockedToolbarOverflowCapacity({
      count: 4,
      available: 320,
      itemMain: 48,
      overflowMain: 48,
      betweenSpace: 32,
      padding: 32,
      fabReserve: 0,
    }),
  ).toBe(4);

  // (a) SAME 320dp bar, no FAB: all four actions fit, no trigger.
  // The fixture starts with the FAB; remove it at runtime.
  expect(app.shows("id:dk-rt-fab-action")).toBe(true);
  await app.press("id:dk-rt-fab-toggle");
  await app.waitUntil(() => parseRuntime(app, 0, ids).ready);
  let state = parseRuntime(app, 0, ids);
  expect(state.width).toBe(320);
  expect(state.height).toBe(64);
  for (const id of ids) expect(state.frames[id]).toBeLessThanOrEqual(state.width);
  expect(app.shows("id:dk-runtime-overflow")).toBe(false);

  // (b) ADD the FAB at the start at the same width: the live accessor
  // re-reserves the slot, two actions hide, and the trigger appears.
  await app.press("id:dk-rt-fab-toggle");
  await app.waitUntil(() => parseRuntime(app, 2, ["r1", "r2"]).ready);
  state = parseRuntime(app, 2, ["r1", "r2"]);
  expect(state.width).toBe(320);
  expect(state.fabRight).toBeGreaterThan(0);
  expect(state.fabRight).toBeLessThanOrEqual(state.width);
  for (const id of ["r1", "r2"]) {
    expect(state.frames[id]).toBeLessThanOrEqual(state.width);
  }
  expect(app.shows("id:dk-runtime-overflow")).toBe(true);
  const startFrames = { ...state.frames };

  // Every hidden action is reachable through the trailing menu.
  await app.press("id:dk-runtime-overflow-button");
  await app.waitFor("id:dk-runtime-overflow-menu");
  await app.press("id:dk-runtime-overflow-menu-r4");
  await app.waitFor("text:Runtime pressed: r4");
  await app.waitFor("id:dk-runtime-overflow-menu", { state: "gone" });

  // (c) Move the FAB to the end of the same 320dp bar: the reserved slot
  // moved with it, the same two actions hide, and the actual item frames
  // shift (the leading items no longer sit after the FAB).
  await app.press("id:dk-rt-pos-toggle");
  await app.waitUntil(() => parseRuntime(app, 2, ["r1", "r2"]).ready);
  state = parseRuntime(app, 2, ["r1", "r2"]);
  expect(state.width).toBe(320);
  expect(state.fabRight).toBeGreaterThan(0);
  expect(state.fabRight).toBeLessThanOrEqual(state.width);
  for (const id of ["r1", "r2"]) {
    expect(state.frames[id]).toBeLessThanOrEqual(state.width);
  }
  expect(app.shows("id:dk-runtime-overflow")).toBe(true);
  expect(state.frames.r1).not.toBe(startFrames.r1);

  // Runtime resize: 320 -> 260 recomputes from the measured width; the
  // FAB + two actions no longer fit, so one action stays visible and
  // three hide.
  await app.press("id:dk-rt-width-toggle");
  await app.waitUntil(() => parseRuntime(app, 3, ["r1"]).ready);
  state = parseRuntime(app, 3, ["r1"]);
  expect(state.width).toBe(260);
  expect(state.fabRight).toBeLessThanOrEqual(state.width);
  expect(state.frames.r1).toBeLessThanOrEqual(state.width);
  expect(app.shows("id:dk-runtime-overflow")).toBe(true);

  // Resize back, then REMOVE the FAB at 320: all four return and the
  // trigger disappears (the capacity follows both runtime changes).
  await app.press("id:dk-rt-width-toggle");
  await app.waitUntil(() => parseRuntime(app, 2, ["r1", "r2"]).ready);
  await app.press("id:dk-rt-fab-toggle");
  await app.waitUntil(() => parseRuntime(app, 0, ids).ready);
  state = parseRuntime(app, 0, ids);
  expect(state.width).toBe(320);
  for (const id of ids) expect(state.frames[id]).toBeLessThanOrEqual(state.width);
  expect(app.shows("id:dk-runtime-overflow")).toBe(false);
});

test("docked FAB slot measurement: a wider FAB recomputes the budget at the same bar width", async () => {
  const app = await open("../../../playground/fixtures/floating-toolbar.tsx");
  // Put the FAB at the trailing edge so an over-budget FAB visibly crosses
  // the bar's right edge if the capacity is FAB-blind.
  await app.press("id:dk-rt-pos-toggle");
  await app.waitUntil(() => {
    const state = parseRuntime(app, 2, ["r1", "r2"]);
    return state.ready && state.fabWidth === 56;
  });
  let state = parseRuntime(app, 2, ["r1", "r2"]);
  expect(state.width).toBe(320);
  expect(state.fabWidth).toBe(56);
  expect(state.fabRight).toBeLessThanOrEqual(state.width);
  for (const id of ["r1", "r2"]) {
    expect(state.frames[id]).toBeLessThanOrEqual(state.width);
  }
  expect(app.shows("id:dk-runtime-overflow")).toBe(true);

  // Same 320dp bar, the FAB's OWN slot grows to 96dp: the live measured
  // width replaces the 56dp fallback, so the budget shrinks and one more
  // action hides (hidden 2 -> 3) instead of letting the FAB overflow.
  await app.press("id:dk-rt-fab-width-toggle");
  await app.waitUntil(() => {
    const next = parseRuntime(app, 3, ["r1"]);
    return next.ready && next.fabWidth === 96;
  });
  state = parseRuntime(app, 3, ["r1"]);
  expect(state.width).toBe(320);
  expect(state.fabWidth).toBe(96);
  expect(state.fabRight).toBeLessThanOrEqual(state.width);
  expect(state.frames.r1).toBeLessThanOrEqual(state.width);
  expect(state.hidden).toBeGreaterThan(2);
  expect(app.shows("id:dk-runtime-overflow")).toBe(true);

  // Every action hidden by the wider slot is still reachable.
  await app.press("id:dk-runtime-overflow-button");
  await app.waitFor("id:dk-runtime-overflow-menu");
  await app.press("id:dk-runtime-overflow-menu-r4");
  await app.waitFor("text:Runtime pressed: r4");
  await app.waitFor("id:dk-runtime-overflow-menu", { state: "gone" });

  // Back to a 56dp FAB at the SAME bar width: the measured slot shrinks,
  // the larger visible count returns and the trigger stays for the two
  // actions that still do not fit.
  await app.press("id:dk-rt-fab-width-toggle");
  await app.waitUntil(() => {
    const next = parseRuntime(app, 2, ["r1", "r2"]);
    return next.ready && next.fabWidth === 56;
  });
  state = parseRuntime(app, 2, ["r1", "r2"]);
  expect(state.width).toBe(320);
  expect(state.fabWidth).toBe(56);
  expect(state.fabRight).toBeLessThanOrEqual(state.width);
  for (const id of ["r1", "r2"]) {
    expect(state.frames[id]).toBeLessThanOrEqual(state.width);
  }
  expect(app.shows("id:dk-runtime-overflow")).toBe(true);
});

test("data: the docked/non-token measurements stay in the JSON (no hub row duplicates)", () => {
  // Every hub ROW is a component token in ./tokens.ts now; the JSON keeps the
  // androidx/house measurements only.
  expect(DOCKED_MEASUREMENTS.item.iconSize).toBe(24);
  expect(DOCKED_MEASUREMENTS.item.cell).toBe(48);
  expect(DOCKED_MEASUREMENTS.item.shape).toBe("full");
  expect(DOCKED_MEASUREMENTS.item.labelRole).toBe("labelMedium");
  // Arrangements are the flexbox ends; the FAB gap/fallback and the exit
  // motion are house projections (hub/androidx-silent).
  expect(DOCKED_MEASUREMENTS.arrangement.start).toBe("flex-start");
  expect(DOCKED_MEASUREMENTS.arrangement.center).toBe("center");
  expect(DOCKED_MEASUREMENTS.arrangement.end).toBe("flex-end");
  expect(DOCKED_MEASUREMENTS.fabFallback.width).toBe(56);
  expect(DOCKED_MEASUREMENTS.exit.hideDistance).toBe(64);
  expect(DOCKED_MEASUREMENTS.exit.durationMs).toBe(200);
  const raw = dkData as unknown as Record<string, unknown>;
  // The hub geometry lives in the token tree; the JSON carries provenance,
  // measurements, behaviors and retired rows only.
  expect("docked" in raw).toBe(false);
  expect("container" in raw).toBe(false);
  expect("item" in raw).toBe(false);
  expect("deprecated" in raw).toBe(true);
  expect("notExposed" in raw).toBe(true);
});

/** The 33 rows each color configuration publishes (hub table order). */
const COLOR_ROWS = [
  "container.color",
  "container.shape",
  "button.container.color",
  "selected.button.container.color",
  "icon.color",
  "selected.icon.color",
  "labelText.color",
  "selected.labelText.color",
  "disabled.icon.color",
  "disabled.icon.opacity",
  "disabled.labelText.color",
  "disabled.labelText.opacity",
  ...["hovered", "focused", "pressed"].flatMap((state) => [
    `${state}.stateLayer.color`,
    `selected.${state}.stateLayer.color`,
    `${state}.stateLayer.opacity`,
    `${state}.icon.color`,
    `selected.${state}.icon.color`,
    `${state}.labelText.color`,
    `selected.${state}.labelText.color`,
  ]),
];

const DOCKED_ROWS = [
  "container.color",
  "container.height",
  "container.leadingSpace",
  "container.trailingSpace",
  "container.maxSpacing",
  "container.minSpacing",
  "container.shape",
];

const FLOATING_ROWS = [
  "standard.container.color",
  "vibrant.container.color",
  "vibrant.button.unselected.icon.color",
  "vibrant.button.unselected.text.color",
  "vibrant.button.selected.icon.color",
  "vibrant.button.selected.text.color",
  "vibrant.button.selected.container.color",
  "container.height",
  "horizontal.container.height",
  "vertical.container.width",
  "container.leadingSpace",
  "container.trailingSpace",
  "container.externalPadding",
  "horizontal.container.externalSpace",
  "vertical.container.externalSpace",
  "container.betweenSpace",
  "container.shape",
  "container.elevation",
];

const FAB_ROWS = [
  "betweenSpace",
  "standard.container.color",
  "standard.icon.color",
  "vibrant.container.color",
  "vibrant.icon.color",
  "container.height",
  "container.width",
  "icon.size",
  "container.shape",
  "container.elevation",
  "medium.container.height",
  "medium.container.width",
  "medium.icon.size",
  "medium.container.shape",
  "medium.container.elevation",
];

const ITEM_ROWS = [
  "labelText.font",
  "labelText.size",
  "labelText.lineHeight",
  "labelText.tracking",
  "labelText.weight",
  "labelText.type",
];

/** Every leaf path of a definition object, without the namespace prefix. */
function relativeLeafPaths(defaults: Record<string, unknown>): string[] {
  const paths: string[] = [];
  const walk = (group: Record<string, unknown>, prefix: string[]) => {
    for (const key of Object.keys(group)) {
      const value = group[key];
      if (value !== null && typeof value === "object" && !("derive" in value)) {
        walk(value as Record<string, unknown>, [...prefix, key]);
      } else {
        paths.push(prefix.concat(key).join("."));
      }
    }
  };
  walk(defaults, []);
  return paths;
}

test("data pins: every hub row of the five md.comp.toolbar sets is an addressable token", () => {
  // The DEFINITION is pure data — walkable without a mounted app. The values
  // resolve inside a mounted app (probed through the fixture above).
  const raw = TOOLBAR_TOKENS as unknown as Record<string, Record<string, unknown>>;
  expect(relativeLeafPaths(raw.standard).sort()).toEqual([...COLOR_ROWS].sort());
  expect(relativeLeafPaths(raw.vibrant).sort()).toEqual([...COLOR_ROWS].sort());
  expect(relativeLeafPaths(raw.docked).sort()).toEqual([...DOCKED_ROWS].sort());
  const floatingRaw = raw.floating as Record<string, unknown>;
  const { fab: fabRaw, ...floatingWithoutFab } = floatingRaw;
  expect(relativeLeafPaths(floatingWithoutFab).sort()).toEqual([...FLOATING_ROWS].sort());
  expect(relativeLeafPaths(fabRaw as Record<string, unknown>).sort()).toEqual([...FAB_ROWS].sort());
  expect(relativeLeafPaths(raw.item).sort()).toEqual([...ITEM_ROWS].sort());

  // The paths are the override keys and all sit under the hub namespace.
  const t = componentTokenTree(TOOLBAR_TOKENS, null, TOOLBAR_TOKEN_NAME);
  expect(tokenPath(t.standard.container.color)).toBe("comp.toolbar.standard.container.color");
  expect(tokenPath(t.standard.selected.button.container.color)).toBe(
    "comp.toolbar.standard.selected.button.container.color",
  );
  expect(tokenPath(t.standard.hovered.stateLayer.opacity)).toBe(
    "comp.toolbar.standard.hovered.stateLayer.opacity",
  );
  expect(tokenPath(t.standard.selected.pressed.stateLayer.color)).toBe(
    "comp.toolbar.standard.selected.pressed.stateLayer.color",
  );
  expect(tokenPath(t.vibrant.selected.icon.color)).toBe(
    "comp.toolbar.vibrant.selected.icon.color",
  );
  expect(tokenPath(t.docked.container.height)).toBe("comp.toolbar.docked.container.height");
  expect(tokenPath(t.docked.container.maxSpacing)).toBe(
    "comp.toolbar.docked.container.maxSpacing",
  );
  expect(tokenPath(t.floating.horizontal.container.height)).toBe(
    "comp.toolbar.floating.horizontal.container.height",
  );
  expect(tokenPath(t.floating.vertical.container.width)).toBe(
    "comp.toolbar.floating.vertical.container.width",
  );
  expect(tokenPath(t.floating.fab.betweenSpace)).toBe("comp.toolbar.floating.fab.betweenSpace");
  expect(tokenPath(t.item.labelText.type)).toBe("comp.toolbar.item.labelText.type");

  // The docked rows the renderer reads are field-exact.
  expect(t.docked.container.height()).toBe(64);
  expect(t.docked.container.leadingSpace()).toBe(16);
  expect(t.docked.container.trailingSpace()).toBe(16);
  expect(t.docked.container.maxSpacing()).toBe(32);
  expect(t.docked.container.minSpacing()).toBe(4);
  expect(t.docked.container.shape()).toBe("none");
  // The floating FAB gap + fallback width the docked capacity reserves.
  expect(t.floating.fab.betweenSpace()).toBe(8);
  expect(t.floating.fab.container.width()).toBe(56);
  // corner.full is container-relative: half the 64dp bar height.
  expect(cornerRadius(t.standard.container.shape(), t.docked.container.height())).toBe(32);
  expect(cornerRadius(t.vibrant.container.shape(), t.docked.container.height())).toBe(32);

  // The disabled rows split color + opacity (the resolver composes them).
  expect(t.standard.disabled.icon.opacity()).toBe(TOOLBAR_DISABLED_OPACITY);
  expect(t.vibrant.disabled.labelText.opacity()).toBe(TOOLBAR_DISABLED_OPACITY);
});

test("token definitions: every leaf is a reference/derive/literal, no legacy row names", () => {
  const kind = (value: unknown): string =>
    typeof value === "function"
      ? "reference"
      : value !== null && typeof value === "object" && "derive" in value
        ? "derive"
        : "literal";
  const raw = TOOLBAR_TOKENS as unknown as Record<string, Record<string, unknown>>;
  // Color rows are role references; the typography aggregate is a derive;
  // geometry/shape/elevation rows are references or literals.
  expect(kind((raw.standard.container as any).color)).toBe("reference");
  expect(kind((raw.standard.selected as any).icon.color)).toBe("reference");
  expect(kind((raw.standard.hovered as any).stateLayer.opacity)).toBe("reference");
  expect(kind((raw.standard.disabled as any).icon.opacity)).toBe("literal");
  expect(kind((raw.item.labelText as any).type)).toBe("derive");
  expect(kind((raw.item.labelText as any).size)).toBe("reference");
  expect(kind((raw.floating.container as any).elevation)).toBe("reference");
  expect(
    kind(((raw.floating as Record<string, any>).fab.medium.container as any).elevation),
  ).toBe("reference");
  // The namespace never uses the retired row segments (`content`).
  expect(relativeLeafPaths(raw.standard)).not.toContain("content");
  expect(relativeLeafPaths(raw.vibrant)).not.toContain("content");
});

test("theme override: the per-state content rows repaint the REAL expanded label on hover/focus, and the pressed row resolves", async () => {
  const app = await open("../../../playground/fixtures/docked-toolbar-override.tsx", {
    platform: "macos",
  });
  const label = () => app.spanStyle("id:fto-home >> text:Home").color;
  // The resting/selected label is NOT the overridden state color.
  expect(label()).not.toBe("#ff0000ff");
  // Hover repaints the real Text through standard.selected.hovered.labelText
  // (its hub value equals the resting role — only the override proves the row
  // is consumed).
  await app.hover("id:fto-home");
  await app.waitUntil(() => label() === "#ff0000ff");
  // Move the pointer off, then keyboard-focus the row: the focused content row
  // repaints the same real Text (tab reaches the docked item first).
  await app.hover("id:override-docked-height");
  let focused = false;
  for (let step = 0; step < 4 && !focused; step++) {
    await app.keyboard.press("tab");
    focused = label() === "#00ff00ff";
  }
  expect(focused).toBe(true);
  // The pressed content row has no stable headless span moment (press down+up
  // is atomic); its resolved value is probed through the same resolver.
  expect(app.texts()).toContain("#0000ffff");
});

test("theme override: the derived label aggregate, a docked geometry row and a state row reach their consumers", async () => {
  const app = await open("../../../playground/fixtures/docked-toolbar-override.tsx");
  // The derived label aggregate sees the overridden column …
  expect(app.texts()).toContain("15");
  // … the real expanded label span carries it while the untouched columns stay
  // at their sys rows (label-medium 12/16, w500).
  const span = app.spanStyle("id:fto >> text:Home");
  expect(span.fontSize).toBe(15);
  expect(span.fontWeight).toBe(500);
  // The overridden docked height row reaches the REAL measured frame.
  await app.waitUntil(() => app.texts().some((text) => text === "320x72"));
  // The overridden hover opacity composes at THAT row's alpha:
  // on-surface-variant #49454f @0.2 = #49454f33.
  expect(app.texts()).toContain("#49454f33");
});
