/**
 * Targeted validation for the new DockedToolbar (Wave 6R): the hub-sourced
 * 64dp/full-width container, arrangements through real item frames, the
 * attached FAB, the trailing overflow menu, exit-always visibility
 * transitions driven by a real Scroll, and the standard/vibrant color
 * resolvers. Every geometry assertion reads an onLayout caption produced
 * by the fixture's real layout; no prose or prop pins.
 *
 * Platform note: Compose ships no docked toolbar (androidx FloatingToolbar
 * is the only toolbar there), so the geometry rows are pinned from
 * floating-toolbar.json's `docked` block and the applied color tables from
 * the md.comp.docked-toolbar.* token DEFINITIONS in
 * ./docked-toolbar/tokens.ts (hub specs.md/guidelines.md); the renderer
 * behavior is verified headlessly. Container pixels and the exit transform
 * itself remain visual/CDP evidence (headless exposes no bounds reads and
 * never paints View backgrounds).
 */

import { expect, open, test } from "nsh/test";

import ftData from "./tokens.json";
import floatingData from "../floating-toolbar/tokens.json";
import {
  dockedToolbarColors,
  dockedToolbarJustifyContent,
  dockedToolbarOverflowCapacity,
} from "./index";
import {
  DOCKED_TOOLBAR_DISABLED_OPACITY,
  DOCKED_TOOLBAR_TOKENS,
} from "./tokens";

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
  container: {
    height: number;
    leadingSpace: number;
    trailingSpace: number;
    maxSpacing: number;
    minSpacing: number;
    shape: string;
  };
  item: { iconSize: number; cell: number; shape: string };
  arrangement: Record<string, string>;
  fab: { gap: number; size: number };
  exit: { hideDistance: number; durationMs: number };
}

const DOCKED = (ftData as unknown as { docked: DockedJson }).docked;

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

test("data: the docked rows pin the hub geometry (colors are component tokens)", () => {
  // md.comp.toolbar.docked: 64dp high, 16/16 leading/trailing, 32 max /
  // 4 min spacing, corner-none, surface-container.
  expect(DOCKED.container.height).toBe(64);
  expect(DOCKED.container.leadingSpace).toBe(16);
  expect(DOCKED.container.trailingSpace).toBe(16);
  expect(DOCKED.container.maxSpacing).toBe(32);
  expect(DOCKED.container.minSpacing).toBe(4);
  expect(DOCKED.container.shape).toBe("none");
  expect("color" in DOCKED.container).toBe(false);
  // Shared standard button treatment: 24dp icon in a 48dp touch target.
  expect(DOCKED.item.iconSize).toBe(24);
  expect(DOCKED.item.cell).toBe(48);
  // Arrangements are the flexbox ends; the FAB gap and exit motion are
  // the JSON's recorded house projections (hub/androidx-silent).
  expect(DOCKED.arrangement.start).toBe("flex-start");
  expect(DOCKED.arrangement.center).toBe("center");
  expect(DOCKED.arrangement.end).toBe("flex-end");
  expect(DOCKED.fab.gap).toBe(8);
  expect(DOCKED.fab.size).toBe(56);
  expect(DOCKED.exit.hideDistance).toBe(64);
  expect(DOCKED.exit.durationMs).toBe(200);
  // The applied color tables are component tokens now (pinned by the
  // token-definition test below) — the JSON carries no color column.
  expect("color" in DOCKED).toBe(false);

  const overflow = (floatingData as unknown as { overflow: { menu: string; source: string } }).overflow;
  expect(overflow.menu).toContain("overflow menu");
  expect(overflow.source).toContain("put them in an overflow menu in the trailing slot");
  expect((ftData as unknown as { docked: { $comment: string } }).docked.$comment).toContain(
    "Compose ships NO docked/plain Toolbar",
  );
});

test("token definitions: the standard/vibrant color tables are md.comp.docked-toolbar.* tokens", () => {
  // The definition is pure data — walkable without a mounted app (the
  // component-tokens.test.tsx pattern). Role and alpha values resolve only
  // inside a mounted app, so they are probed through the fixture above
  // (probe-dk-*); here the definition is pinned shape-wise.
  const paths: string[] = [];
  const leafKinds: Record<string, string> = {};
  const kind = (value: unknown): string =>
    typeof value === "function"
      ? "reference"
      : value !== null && typeof value === "object" && "derive" in value
        ? "derive"
        : "literal";
  const walk = (group: Record<string, unknown>, prefix: string[]) => {
    for (const key of Object.keys(group)) {
      const value = group[key];
      if (value !== null && typeof value === "object" && !("derive" in value)) {
        walk(value as Record<string, unknown>, [...prefix, key]);
      } else {
        const path = prefix.concat(key).join(".");
        paths.push(path);
        leafKinds[path] = kind(value);
      }
    }
  };
  walk(DOCKED_TOOLBAR_TOKENS.def as Record<string, unknown>, ["comp", "docked-toolbar"]);
  expect(DOCKED_TOOLBAR_TOKENS.name).toBe("docked-toolbar");
  // Two color configurations, each with the bar/item fill + content + state
  // layer, the selected pill row and the disabled content/opacity pair.
  const rows = ["container", "content", "stateLayer", "selected.container",
    "selected.content", "selected.stateLayer", "disabled.content", "disabled.opacity"];
  expect(paths.sort()).toEqual(
    ["standard", "vibrant"]
      .flatMap((variant) =>
        rows.map((row) => `comp.docked-toolbar.${variant}.${row}`),
      )
      .sort(),
  );
  for (const variant of ["standard", "vibrant"]) {
    for (const row of ["container", "content", "stateLayer", "selected.container",
      "selected.content", "selected.stateLayer"]) {
      expect(leafKinds[`comp.docked-toolbar.${variant}.${row}`]).toBe("reference");
    }
    // disabled.icon/label-text.color = on-surface @0.38 in BOTH sets; the
    // element-icon fade keeps the plain literal.
    expect(leafKinds[`comp.docked-toolbar.${variant}.disabled.content`]).toBe("derive");
    expect(leafKinds[`comp.docked-toolbar.${variant}.disabled.opacity`]).toBe("literal");
  }
  const def = DOCKED_TOOLBAR_TOKENS.def as unknown as Record<
    "standard" | "vibrant",
    { disabled: { content: unknown; opacity: number } }
  >;
  expect(def.standard.disabled.opacity).toBe(0.38);
  expect(def.vibrant.disabled.opacity).toBe(0.38);
  expect(def.standard.disabled.opacity).toBe(DOCKED_TOOLBAR_DISABLED_OPACITY);
  // No disabled container row exists in either set (the item keeps its
  // per-state fill) — the resolver reports the enabled row's fill.
  for (const variant of ["standard", "vibrant"] as const) {
    expect("container" in (def[variant].disabled as unknown as Record<string, unknown>)).toBe(false);
  }
});
